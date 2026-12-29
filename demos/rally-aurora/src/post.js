// Cadena de cine: oclusión -> niebla + haz volumétrico -> desenfoque de movimiento -> resplandor -> etalonaje.
import * as THREE from 'three';
import { U, GLSL } from './shared.js';
import { HUBS } from './physics.js';
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const DEPTH = /* glsl */`uniform highp sampler2D tDepth; uniform mat4 uInvP,uCamW; uniform vec2 uNF; uniform vec3 uCam;
float linZ(float d){ return uNF.x*uNF.y/(uNF.y-(uNF.y-uNF.x)*d); }
vec3 viewPos(vec2 uv,float d){ vec4 p=uInvP*vec4(uv*2.-1.,d*2.-1.,1.); return p.xyz/p.w; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`;
export class Post {
  constructor(r) {
    this.r = r; const H = THREE.HalfFloatType, L = THREE.LinearFilter; this.q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera();
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false, minFilter: L, magFilter: L, ...o });
    this.scene = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: 4, minFilter: L, magFilter: L }); this.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type, undefined, undefined, undefined, THREE.NearestFilter, THREE.NearestFilter, undefined, THREE.DepthStencilFormat); this.scene.stencilBuffer = true;
    this.ao = rt({ type: THREE.UnsignedByteType }); this.ao2 = rt({ type: THREE.UnsignedByteType }); this.vol = rt(); this.vol2 = rt(); this.comp = rt(); this.vel = rt({ minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.blur = rt(); this.bl = Array.from({ length: 6 }, () => rt()); this.bu = Array.from({ length: 5 }, () => rt());
    const v = (x) => ({ value: x }), D = this.D = { tDepth: v(this.scene.depthTexture), uInvP: v(new THREE.Matrix4()), uCamW: v(new THREE.Matrix4()), uNF: v(new THREE.Vector2(0.2, 4000)), uCam: v(new THREE.Vector3()), uPx: v(new THREE.Vector2()) };
    const mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: { ...U, ...D, ...u }, vertexShader: VS, fragmentShader: GLSL + DEPTH + 'varying vec2 vUv; uniform vec2 uPx;\n' + fs, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    this.mAO = mk(/* glsl */`void main(){ float d=texture(tDepth,vUv).r; if(d>=1.){ gl_FragColor=vec4(1.); return; } vec3 p=viewPos(vUv,d); 
      vec2 e=uPx; vec3 r1=viewPos(vUv+vec2(e.x,0.),texture(tDepth,vUv+vec2(e.x,0.)).r)-p, r2=p-viewPos(vUv-vec2(e.x,0.),texture(tDepth,vUv-vec2(e.x,0.)).r), u1=viewPos(vUv+vec2(0.,e.y),texture(tDepth,vUv+vec2(0.,e.y)).r)-p, u2=p-viewPos(vUv-vec2(0.,e.y),texture(tDepth,vUv-vec2(0.,e.y)).r);
      vec3 n=normalize(cross(abs(r1.z)<abs(r2.z)?r1:r2,abs(u1.z)<abs(u2.z)?u1:u2)); float R=1.1, sr=R/max(-p.z,.5)*.62, ph=ign(gl_FragCoord.xy)*6.283, o=0.;
      for(int i=0;i<10;i++){ float a=(float(i)+.5)/10., t=float(i)*2.4+ph; vec2 q=vUv+vec2(cos(t),sin(t)*1.7)*a*min(sr,.16); vec3 s=viewPos(q,texture(tDepth,q).r)-p; float vv=dot(s,s), vn=dot(s,n)-.02-.004*(-p.z); float f=max(R*R-vv,0.); o+=f*f*f*max(vn/(.012+vv),0.); }
      float ao=max(0.,1.-o*5./(R*R*R*R*R*R)/10.*1.15); gl_FragColor=vec4(mix(ao,1.,smoothstep(50.,110.,-p.z))); }`, {});
    this.mAOb = mk(`uniform sampler2D tA; void main(){ float z=linZ(texture(tDepth,vUv).r), s=0., w=0.; for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++){ vec2 q=vUv+(vec2(x,y)+.5)*uPx; float k=max(0.,1.-abs(linZ(texture(tDepth,q).r)-z)/(.15+z*.03)); s+=texture(tA,q).r*k; w+=k; } gl_FragColor=vec4(w>0.?s/w:texture(tA,vUv).r); }`, { tA: v(this.ao.texture) });
    this.uV = { tSpot: v(null), uSpotM: v(new THREE.Matrix4()), uSpotP: v(new THREE.Vector3()), uSpotI: v(0), tCookie: v(null), tSun: v(null), uSunM: v([new THREE.Matrix4(), new THREE.Matrix4()]), uSunC: v(new THREE.Vector4()), uShaft: v(1) };
    this.mVol = mk(/* glsl */`uniform highp sampler2DShadow tSpot,tSun; uniform sampler2D tCookie; uniform mat4 uSpotM; uniform mat4 uSunM[2]; uniform vec4 uSunC; uniform vec3 uSpotP; uniform float uSpotI,uShaft;
      void main(){ float d=texture(tDepth,vUv).r; vec3 v=viewPos(vUv,d); float L=min(length(v),d>=1.?70.:70.); vec3 dir=normalize((uCamW*vec4(normalize(v),0.)).xyz); float fz=dot(normalize(v),vec3(0.,0.,-1.)); vec3 b=vec3(0.); float j=ign(gl_FragCoord.xy+fract(uTime*7.)*37.); const int N=22; float pr=0.; float ph=pow(max(dot(dir,uSunDir),0.),6.)*.9+.10;
        for(int i=0;i<N;i++){ float a=(float(i)+j)/float(N), t=L*a*a*.6+L*a*.4, st=t-pr; pr=t; vec3 p=uCam+dir*t; float mist=.55+.9*texture(tNoise,p.xz*.035+vec2(uTime*.02,p.y*.12)).r;
          if(uSpotI>1.){ vec4 s=uSpotM*vec4(p,1.); if(s.w>0.){ vec3 q=s.xyz/s.w; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.){ vec3 l=p-uSpotP; float r2=dot(l,l); float sh=texture(tSpot,vec3(q.xy,q.z-.0015)); b+=vec3(1.,.93,.82)*texture(tCookie,q.xy).rgb*sh*uSpotI/(r2+5.)*mist*st*.0110*smoothstep(75.,30.,sqrt(r2)); } } }
          float vz=t*fz; if(vz<uSunC.y&&uShaft>0.){ vec4 s=(vz<uSunC.x?uSunM[0]:uSunM[1])*vec4(p,1.); float sh=texture(tSun,vec3(s.xy,s.z-.0008)); b+=uSunCol*sh*ph*mist*st*.0030*uShaft; } }
        gl_FragColor=vec4(b*uFx[9],1.); }`, this.uV);
    this.mVolB = mk(`uniform sampler2D tA; void main(){ vec3 s=vec3(0.); float z=linZ(texture(tDepth,vUv).r), w=0.; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 q=vUv+vec2(x,y)*uPx*1.2; float k=exp(-float(x*x+y*y)*.22)*max(.02,1.-abs(linZ(texture(tDepth,q).r)-z)/(1.+z*.25)); s+=texture(tA,q).rgb*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { tA: v(this.vol.texture) });
    this.uC = { tCol: v(this.scene.texture), tAO: v(this.ao2.texture), tVol: v(this.vol2.texture), uFog: v(0.0015) };
    this.mComp = mk(/* glsl */`uniform sampler2D tCol,tAO,tVol,tSky; uniform float uFog; void main(){ vec3 c=clamp(texture(tCol,vUv).rgb,vec3(0.),vec3(120.)); float d=texture(tDepth,vUv).r; vec3 v=viewPos(vUv,d); vec3 dir=normalize((uCamW*vec4(v,0.)).xyz);
        if(d<1.){ float ao=mix(1.,texture(tAO,vUv).r,uFx[3]); c*=mix(vec3(1.),pow(vec3(ao),vec3(1.12,1.04,.94)),.9); float dist=length(v), y=uCam.y+dir.y*dist*.5; float f=1.-exp(-dist*uFog*mix(1.7,.34,smoothstep(0.,90.,y))); vec3 fc=texture(tSky,dirToEq(normalize(vec3(dir.x,min(max(dir.y,0.)+.045,.10),dir.z)))).rgb; c=mix(c,fc,clamp(f,0.,1.)*uFx[4]); }
        c+=texture(tVol,vUv).rgb; gl_FragColor=vec4(c,1.); }`, this.uC);
    this.uM = { uPrev: v(new THREE.Matrix4()), uCarPrev: v(new THREE.Matrix4()), uHub: v([0, 1, 2, 3].map(() => new THREE.Vector4())), uSh: v(1), uVP: v(new THREE.Matrix4()) };
    this.mVel = mk(/* glsl */`uniform mat4 uPrev,uCarPrev,uCarInv,uVP; uniform vec4 uHub[4]; uniform float uSh; void main(){ float d=texture(tDepth,vUv).r; vec4 w=uCamW*vec4(viewPos(vUv,d),1.); float car=0.; vec4 pw=w; vec3 l=(uCarInv*w).xyz;
        if(d<1.&&abs(l.x)<1.02&&l.y>.045&&l.y<1.72&&abs(l.z)<2.22){ car=1.; for(int i=0;i<4;i++){ vec3 h=l-uHub[i].xyz; if(dot(h.yz,h.yz)<.116&&abs(h.x)<.15){ float a=-uHub[i].w, c=cos(a), s=sin(a); h.yz=vec2(c*h.y-s*h.z,s*h.y+c*h.z); l=uHub[i].xyz+h; break; } } pw=uCarPrev*vec4(l,1.); }
        vec4 p=uPrev*pw; vec2 pv=p.xy/p.w*.5+.5; vec2 ve=p.w>0.?(vUv-pv)*uSh:vec2(0.); float m=length(ve); ve*=min(1.,.075/max(m,1e-5)); gl_FragColor=vec4(ve,car,linZ(d)); }`, this.uM);
    this.mBlur = mk(/* glsl */`uniform sampler2D tCol,tVel; void main(){ vec4 v0=texture(tVel,vUv); vec3 c0=texture(tCol,vUv).rgb; vec2 ve=v0.xy*uFx[10]; 
        if(length(ve/uPx)<.6){ gl_FragColor=vec4(c0,1.); return; } float j=ign(gl_FragCoord.xy+fract(uTime*3.)*61.)-.5; vec3 s=c0; float w=1.;
        for(int i=0;i<13;i++){ float t=(float(i)+.5+j)/13.-.5; vec2 q=vUv+ve*t; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) continue; vec4 vq=texture(tVel,q); float k=vq.z==v0.z?1.:0.; k*=vq.w<v0.w*.75&&length(vq.xy)<length(v0.xy)*.35?.15:1.; s+=min(texture(tCol,q).rgb,vec3(40.))*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`, { tCol: v(this.comp.texture), tVel: v(this.vel.texture) });
    this.mDn = mk(`uniform sampler2D tA; uniform float uTh; void main(){ vec2 e=uPx; vec3 c=texture(tA,vUv).rgb*.25; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); c+=texture(tA,vUv+o*e*.9).rgb*.125+texture(tA,vUv+vec2(o.x,o.y*0.)*e*1.8*(i<2?1.:1.)).rgb*.0625; } if(uTh>0.){ float l=max(c.r,max(c.g,c.b)); c=min(c,vec3(30.)); c*=smoothstep(uTh*.45,uTh*1.8,l); } gl_FragColor=vec4(c,1.); }`, { tA: v(null), uTh: v(0) });
    this.mUp = mk(`uniform sampler2D tA,tB; void main(){ vec2 e=uPx; vec3 c=texture(tA,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.); c+=texture(tA,vUv+o*e).rgb; } c+=2.*(texture(tA,vUv+vec2(e.x,0.)).rgb+texture(tA,vUv-vec2(e.x,0.)).rgb+texture(tA,vUv+vec2(0.,e.y)).rgb+texture(tA,vUv-vec2(0.,e.y)).rgb); gl_FragColor=vec4(texture(tB,vUv).rgb+c/16.*.85,1.); }`, { tA: v(null), tB: v(null) });
    this.uG = { tCol: v(this.blur.texture), tBloom: v(this.bu[0].texture), uEx: v(1), uSpeed: v(0), uFade: v(0), uAsp: v(1) };
    this.mGrade = mk(/* glsl */`uniform sampler2D tCol,tBloom; uniform float uEx,uSpeed,uFade,uAsp;
      vec3 aces(vec3 x){ mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
      vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); }
      void main(){ vec2 q=vUv-.5; float r2=dot(q*vec2(uAsp,1.),q*vec2(uAsp,1.)), g=uFx[11]; vec2 ca=q*r2*(.004+.010*uSpeed)*g; vec3 c=vec3(texture(tCol,vUv+ca).r,texture(tCol,vUv).g,texture(tCol,vUv-ca).b); vec3 b=texture(tBloom,vUv).rgb;
        vec3 flat_=srgb(clamp(c*uEx*.80,0.,1.));
        c+=b*vec3(.055,.050,.060); c+=b*b*.0008*vec3(1.,.45,.3); c*=uEx*1.32; c=aces(c);
        float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(c,c*vec3(.80,.98,1.16)+vec3(.000,.006,.016),(1.-smoothstep(0.,.42,l))*.75); c=mix(c,c*vec3(1.07,1.,.89),smoothstep(.35,.95,l)*.8); c=mix(vec3(l),c,1.14); c=mix(c,smoothstep(0.,1.,c),.24);
        c=srgb(clamp(c,0.,1.)); c*=1.-smoothstep(.16,.95,r2)*.50; float gr=hash12(gl_FragCoord.xy+fract(uTime)*917.)-.5; c+=gr*.030*(1.-l*.7);
        c=mix(flat_,c,g); c*=1.-uFade; gl_FragColor=vec4(c+(hash12(gl_FragCoord.xy*1.3)-.5)/255.,1.); }`, this.uG);
    this.prevVP = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.prevCar = new THREE.Matrix4(); this.prevAng = [0, 0, 0, 0]; this.first = true;
  }
  size(w, h, scale, samples) { const W = Math.round(w * scale), Hh = Math.round(h * scale); if (this.scene.samples !== samples) { this.scene.samples = samples; this.scene.dispose(); } this.W = W; this.H = Hh; const f = (t, k) => t.setSize(Math.max(2, W >> k), Math.max(2, Hh >> k)); f(this.scene, 0); for (const t of [this.comp, this.vel, this.blur]) f(t, 0); for (const t of [this.ao, this.ao2, this.vol, this.vol2]) f(t, 1); this.bl.forEach((t, i) => f(t, i + 1)); this.bu.forEach((t, i) => f(t, i + 1)); }
  pass(m, to, src) { this.q.material = m; if (src) this.D.uPx.value.set(1 / src.width, 1 / src.height); this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  run(cam, cv, car, sky, dt, o) {
    const D = this.D, f = U.uFx.value; D.uInvP.value.copy(cam.projectionMatrixInverse); D.uCamW.value.copy(cam.matrixWorld); D.uCam.value.copy(cam.position); D.uNF.value.set(cam.near, cam.far);
    if (f[3] > 0) { this.pass(this.mAO, this.ao, this.scene); this.pass(this.mAOb, this.ao2, this.ao); }
    const V = this.uV, sp = cv.spot.shadow, su = sky.sun.shadow, dtx = (s) => s.map && (s.map.depthTexture || s.map.texture);
    if (f[9] > 0 && dtx(sp) && dtx(su)) { V.tSpot.value = dtx(sp); V.uSpotM.value.copy(sp.matrix); cv.spot.getWorldPosition(V.uSpotP.value); V.uSpotI.value = cv.spot.intensity; V.tCookie.value = cv.spot.map; V.tSun.value = dtx(su); V.uSunM.value[0].copy(su.getMatrix(0)); V.uSunM.value[1].copy(su.getMatrix(1)); V.uSunC.value.set(su._cascadeData[0].y, su._cascadeData[1].y, 0, 0); V.uShaft.value = f[5] * f[4]; this.pass(this.mVol, this.vol, this.scene); this.pass(this.mVolB, this.vol2, this.vol); this.volOn = true; }
    else if (this.volOn !== false) { this.r.setRenderTarget(this.vol2); this.r.clear(); this.volOn = false; }
    this.uC.uFog.value = o.fog; this.pass(this.mComp, this.comp);
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const M = this.uM; if (this.first || o.cut) { this.prevVP.copy(this.vp); this.prevCar.copy(cv.root.matrixWorld); this.first = false; }
    M.uPrev.value.copy(this.prevVP); M.uCarPrev.value.copy(this.prevCar); M.uSh.value = Math.min(1.6, 0.0125 / Math.max(dt, 0.004));
    car.wheels.forEach((k, i) => { let a = k.ang - this.prevAng[i]; this.prevAng[i] = k.ang; if (Math.abs(a) > 20) a = 0; M.uHub.value[i].set(k.x, cv.wh[i].h.position.y, HUBS[i][1], Math.max(-0.75, Math.min(0.75, a))); });
    let col = this.comp; if (f[10] > 0) { this.pass(this.mVel, this.vel); this.pass(this.mBlur, this.blur, this.comp); col = this.blur; }
    this.prevVP.copy(this.vp); this.prevCar.copy(cv.root.matrixWorld);
    this.mDn.uniforms.uTh.value = 1.1 / o.ex; let s = col; for (const t of this.bl) { this.mDn.uniforms.tA.value = s.texture; this.pass(this.mDn, t, s); this.mDn.uniforms.uTh.value = 0; s = t; }
    for (let i = 4; i >= 0; i--) { this.mUp.uniforms.tA.value = s.texture; this.mUp.uniforms.tB.value = this.bl[i].texture; this.pass(this.mUp, this.bu[i], s); s = this.bu[i]; }
    const G = this.uG; G.tCol.value = col.texture; G.uEx.value = o.ex; G.uSpeed.value = o.speed; G.uFade.value = o.fade; G.uAsp.value = this.W / this.H; this.pass(this.mGrade, null, col);
  }
}
