// Implante, pilar y corona como piezas sueltas; las usan la portada y el visor.
if (window.B3) B3.piezas = () => {
const { ss, piel, malla, TAU, titanio, oro, oscuro, esmalte, coronaG } = B3;
/* Implante */
const L = 4.3, VUELTAS = 10;
const radioFijo = (u, t) => {
  let r = .74 * (1 - .3 * ss(t, .4, 1));
  if (t > .93) r *= Math.sqrt(Math.max(0, 1 - ((t - .93) / .07) ** 2));
  const f = (((t * VUELTAS - u) % 1) + 1) % 1, tri = 1 - Math.abs(2 * f - 1);
  return r + .15 * ss(t, .11, .17) * (1 - ss(t, .88, .96)) * ss(tri, .3, .72);
};
const fijo = new THREE.Group();
fijo.add(malla(piel(96, 460, (u, t) => { const r = radioFijo(u, t), a = u * TAU; return [r * Math.cos(a), -L * t, r * Math.sin(a)]; }), titanio));
{
  const tapa = malla(new THREE.RingGeometry(.3, .74, 48), titanio); tapa.rotation.x = -Math.PI / 2; fijo.add(tapa);
  const hex = malla(new THREE.CylinderGeometry(.34, .3, .06, 6), oscuro); hex.position.y = -.035; fijo.add(hex);
}

/* Pilar */
const pilar = new THREE.Group();
{
  const pts = [[0, -.5], [.24, -.5], [.27, 0], [.7, 0], [.74, .1], [.84, .5], [.86, .62], [.8, .68], [.7, .7], [.62, 1.1], [.52, 1.62], [.46, 1.7], [.2, 1.7], [.18, 1.5], [0, 1.5]]
    .map(p => new THREE.Vector2(...p));
  pilar.add(malla(new THREE.LatheGeometry(pts, 72), oro));
}

const corona = malla(coronaG(2.36, 2.2, 1.95, 0), esmalte);

return { L, radioFijo, fijo, pilar, corona };
};
