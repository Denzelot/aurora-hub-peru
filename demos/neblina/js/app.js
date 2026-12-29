// ============================================================
// Coreografía de scroll: Lenis (scroll suave) + GSAP ScrollTrigger
// ============================================================
gsap.registerPlugin(ScrollTrigger);

// --- scroll suave ---
const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const destino = document.querySelector(a.getAttribute('href'));
  if (destino) { e.preventDefault(); lenis.scrollTo(destino, { offset: 0, duration: 1.6 }); }
}));

// --- nav: se vuelve cristal al bajar ---
const nav = document.querySelector('.nav');
ScrollTrigger.create({ start: 80, onUpdate: s => nav.classList.toggle('nav--solida', s.scroll() > 80) });

// --- 1. hero: entrada de líneas y elementos ---
gsap.timeline({ delay: 0.3 })
  .to('.hero__titulo .linea > span', { y: 0, duration: 1.4, ease: 'power4.out', stagger: 0.12 })
  .to('.hero .reveal', { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, '-=0.9');
gsap.to('.hero__video', { scale: 1.18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero__contenido', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '40% top', end: 'bottom top', scrub: true } });

// --- 2. manifiesto: palabras que se iluminan con el scroll ---
const manifiesto = document.querySelector('.manifiesto__texto');
manifiesto.innerHTML = manifiesto.textContent.trim().split(/\s+/).map(p => `<span class="palabra">${p}</span>`).join('');
const palabras = manifiesto.querySelectorAll('.palabra');
ScrollTrigger.create({
  trigger: '.manifiesto', start: 'top 70%', end: 'bottom 55%', scrub: true,
  onUpdate: s => { const n = Math.floor(s.progress * palabras.length); palabras.forEach((p, i) => p.classList.toggle('activa', i <= n)); },
});

// --- 3. partículas → edificio ---
ScrollTrigger.create({
  trigger: '.morph', start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: s => window.MORPH && window.MORPH.setProgress(s.progress),
});
const pasos = gsap.utils.toArray('.morph__paso');
pasos.forEach((paso, i) => {
  const ini = i / pasos.length, fin = (i + 1) / pasos.length;
  ScrollTrigger.create({
    trigger: '.morph', start: `${ini * 100}% top`, end: `${fin * 100}% top`,
    onToggle: s => gsap.to(paso, { opacity: s.isActive ? 1 : 0, y: s.isActive ? 0 : 20, duration: 0.6, ease: 'power3.out' }),
  });
});

// --- 4. maqueta 3D: rotación + callouts por rango ---
const callouts = gsap.utils.toArray('.callout');
ScrollTrigger.create({
  trigger: '.maqueta', start: 'top top', end: 'bottom bottom', scrub: true,
  onUpdate: s => {
    window.MAQUETA && window.MAQUETA.setProgress(s.progress);
    callouts.forEach(c => {
      const [a, b] = c.dataset.rango.split(',').map(Number);
      const visible = s.progress >= a && s.progress <= b;
      if (c._visible !== visible) { c._visible = visible; gsap.to(c, { opacity: visible ? 1 : 0, y: visible ? 0 : 12, duration: 0.5 }); }
    });
  },
});
gsap.to('.maqueta__cabecera', { opacity: 0.0, y: -40, ease: 'none', scrollTrigger: { trigger: '.maqueta', start: '25% top', end: '45% top', scrub: true } });

// --- 5. video "frotado" por el scroll ---
const vScrub = document.querySelector('.scrub__video');
let objetivoT = 0;
vScrub.addEventListener('loadedmetadata', () => {
  ScrollTrigger.create({
    trigger: '.scrub', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: s => { objetivoT = s.progress * (vScrub.duration - 0.05); },
  });
  (function sincronizar() { // seek suavizado para que no "salte"
    requestAnimationFrame(sincronizar);
    if (Math.abs(vScrub.currentTime - objetivoT) > 0.04) vScrub.currentTime += (objetivoT - vScrub.currentTime) * 0.25;
  })();
});
gsap.from('.scrub__texto', { opacity: 0, y: 40, scrollTrigger: { trigger: '.scrub', start: '20% top', end: '45% top', scrub: true } });

// --- 6. ambientes: tarjetas que entran y reproducen al verse ---
gsap.to('.tarjeta-video', { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.15, scrollTrigger: { trigger: '.ambientes__grid', start: 'top 80%' } });
document.querySelectorAll('.tarjeta-video video').forEach(v => {
  ScrollTrigger.create({ trigger: v, start: 'top 90%', end: 'bottom 10%', onToggle: s => (s.isActive ? v.play().catch(() => {}) : v.pause()) });
});

// --- 7. contadores ---
document.querySelectorAll('.contador').forEach(el => {
  const n = Number(el.dataset.n);
  ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => gsap.fromTo(el, { innerText: 0 }, { innerText: n, duration: 1.6, ease: 'power2.out', snap: { innerText: 1 } }) });
});
gsap.from('.tipologias .cristal', { opacity: 0, y: 40, duration: 1, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: '.tipologias__grid', start: 'top 80%' } });

// --- 8 y 9. apariciones genéricas ---
gsap.from('.ubicacion__texto', { opacity: 0, y: 40, duration: 1.2, scrollTrigger: { trigger: '.ubicacion', start: 'top 60%' } });
gsap.from('.cta__caja', { opacity: 0, y: 40, duration: 1.2, scrollTrigger: { trigger: '.cta', start: 'top 70%' } });

// pausar videos de fondo fuera de pantalla (rendimiento)
document.querySelectorAll('.hero__video, .ubicacion__video').forEach(v => {
  ScrollTrigger.create({ trigger: v, start: 'top bottom', end: 'bottom top', onToggle: s => (s.isActive ? v.play().catch(() => {}) : v.pause()) });
});

// --- 8b. atractivos: tarjetas que entran en cascada ---
gsap.to('.atractivo', { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1, scrollTrigger: { trigger: '.atractivos__carril', start: 'top 85%' } });
