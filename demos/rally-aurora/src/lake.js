// Lago helado: espejo con reflexión planar (la escena se dibuja otra vez desde la cámara reflejada).
import * as THREE from 'three';
import { U, patch } from './shared.js';
import { TRACKS, CAR_GROUND } from './terrain.js';
export class Lake {
  constructor(scene) {
    this.rt = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); U.tRefl.value = this.rt.texture;
    const g = new THREE.CircleGeometry(262, 96); g.rotateX(-Math.PI / 2);
    this.mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.1 }), { key: 'lake',
      fPars: 'uniform sampler2D tRefl; uniform mat4 uReflMat; float gSn=0.,gCr=0.,gF=0.,gAO=1.; vec3 gW;' + TRACKS + CAR_GROUND,
      fColor: /* glsl */`{ vec2 p=vWP.xz; float a=texture(tNoise,p*.011).r, b=texture(tNoise,p*.052+.3).g, c=texture(tNoise,p*.31).r;
        gSn=smoothstep(.54,.68,a*.55+b*.35+c*.18)*uFx[0]; vec2 w=(vec2(b,a)-.5)*9.;
        float k1=smoothstep(.80,.97,texture(tNoise,(p+w)*.012).b), k2=smoothstep(.84,.98,texture(tNoise,(p.yx+w*.7)*.041+.4).b); gCr=max(k1,k2*.7)*(1.-gSn)*uFx[0];
        vec3 ice=mix(vec3(.016,.050,.066),vec3(.040,.115,.135),b); ice+=gCr*vec3(.30,.38,.42); vec3 t=trackAt(p)*trackFade(p); ice=mix(ice,vec3(.42,.50,.56),t.r*.55*uFx[1]);
        vec3 col=mix(ice,vec3(.80,.85,.92),gSn*.85); diffuseColor.rgb=mix(vec3(.80),col,uFx[0]); gSn=max(gSn*.92,t.r*.55); gAO=mix(1.,carAO(vWP),uFx[3]); }`,
      fRough: 'roughnessFactor=mix(1.,mix(.055+.10*gCr,.85,gSn),uFx[2]);',
      fNormal: `{ vec2 d=texture(tSnow,vWP.xz*.07).xy*2.-1., e=texture(tSnow,vWP.xz*.6).xy*2.-1.; vec2 q=(d*.020+e*mix(.008,.16,gSn))*uFx[1]; gW=normalize(vec3(q.x,1.,q.y)); normal=normalize((viewMatrix*vec4(gW,0.)).xyz); gSSS=uFx[7]*gSn; }`,
      fPre: /* glsl */`{ vec3 V=normalize(cameraPosition-vWP); float nv=saturate(dot(V,gW)); gF=(.09+.91*pow(1.-nv,3.6))*(1.-gSn)*uFx[2];
        vec4 r=uReflMat*vec4(vWP+vec3(gW.x,0.,gW.z)*2.2,1.); vec2 ruv=r.xy/r.w; float lod=roughnessFactor*7.+gCr*1.5; vec3 rf=textureLod(tRefl,ruv,lod).rgb;
        reflectedLight.indirectDiffuse*=gAO; reflectedLight.directDiffuse*=mix(1.,gAO,.5);
        reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular*gAO,rf*gF*vec3(.90,.97,1.),uFx[6]); reflectedLight.directDiffuse*=1.-gF*.8*uFx[6]; reflectedLight.indirectDiffuse*=1.-gF*.8*uFx[6]; reflectedLight.directDiffuse+=carGlow(vWP,gW)*(diffuseColor.rgb*.7+.10); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.position.y = 0; this.mesh.receiveShadow = true; scene.add(this.mesh);
    this.cam = new THREE.PerspectiveCamera(); this.box = new THREE.Box3(new THREE.Vector3(-235, -0.1, -235), new THREE.Vector3(235, 0.1, 235)); this.pl = new THREE.Plane(); this.hidden = []; this.active = false;
  }
  render(r, scene, cam, fr) {
    this.active = U.uFx.value[6] > 0 && fr.intersectsBox(this.box) && Math.hypot(cam.position.x, cam.position.z) < 520; if (!this.active) return;
    const c = this.cam; c.position.set(cam.position.x, -cam.position.y, cam.position.z);
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion); f.y *= -1; u.y *= -1;
    c.up.copy(u).negate().negate(); c.lookAt(c.position.clone().add(f)); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.projectionMatrix.copy(cam.projectionMatrix);
    U.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // plano cercano oblicuo: recorta todo lo que está bajo el hielo
    this.pl.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -0.02, 0)).applyMatrix4(c.matrixWorldInverse);
    const cp = new THREE.Vector4(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), P = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.mesh.visible = false; for (const h of this.hidden) { h.userData.v = h.visible; h.visible = false; }
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(null); this.mesh.visible = true; for (const h of this.hidden) h.visible = h.userData.v;
  }
}
