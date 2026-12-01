/* Valoriser Vendre — la visite au défilement
   GSAP + ScrollTrigger + SplitText, défilement doux avec Lenis.
   Tout le contenu reste lisible sans script ; les animations s'ajoutent par-dessus. */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const railH = () => $('#rail').offsetHeight;
  const isDesktop = () => window.innerWidth > 900;

  /* ---------- Estimation : fonctionne même sans GSAP ---------- */
  setupEstimate();
  setupMenu();

  if (!hasGsap || reduce) {
    root.classList.add(reduce ? 'no-motion' : 'is-static', 'no-scene', 'is-ready');
    setupServicesStatic();
    setupQuotes(false);
    const rail = $('#rail'); const introEl = $('.intro');
    const solid = () => rail.classList.toggle('is-solid', introEl.getBoundingClientRect().top <= rail.offsetHeight);
    window.addEventListener('scroll', solid, { passive: true });
    solid();
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(window.SplitText);
  root.classList.add('has-scene', 'has-scenes');

  /* ---------- Défilement doux ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollToY = (y, opts = {}) => (lenis ? lenis.scrollTo(y, { duration: 1.4, ...opts }) : window.scrollTo({ top: y, behavior: 'smooth' }));

  // Liens d'ancre
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const el = id === '#accueil' ? document.body : $(id);
      if (!el) return;
      e.preventDefault();
      closeMenu();
      const y = id === '#accueil' ? 0 : el.getBoundingClientRect().top + window.scrollY - (el.matches('.scene, .services, .work, .quote, .contact') ? 0 : railH());
      scrollToY(y);
    });
  });

  /* ---------- Ouverture : le monogramme s'ouvre comme une porte ---------- */
  const intro = gsap.timeline({ paused: true, onComplete: () => { root.classList.add('is-ready'); lenis && lenis.start(); } });
  const startIntro = () => {
    if (window.scrollY > 40) { root.classList.add('is-ready'); return; }
    lenis && lenis.stop();
    const doors = $('.doors');
    intro
      .fromTo('.doors__v', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0)
      .fromTo('.doors__a', { y: -30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, 0.06)
      .to(doors, { '--l': '-101%', '--r': '101%', duration: 0.95, ease: 'expo.inOut' }, 0.38)
      .to('.doors__v', { x: () => -window.innerWidth * 0.8, duration: 0.95, ease: 'expo.inOut' }, 0.38)
      .to('.doors__a', { x: () => window.innerWidth * 0.8, duration: 0.95, ease: 'expo.inOut' }, 0.38)
      .from('.hero__frame--film', { scale: 1.2, duration: 1.8, ease: 'expo.out' }, 0.45)
      .from('.rail__inner > *', { y: 18, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power3.out' }, 0.6)
      .from('.hero__lead', { y: 24, opacity: 0, duration: 0.6, ease: 'power3.out' }, 0.75);
    intro.play();
    const hurry = () => intro.timeScale(3.5);
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((ev) => window.addEventListener(ev, hurry, { once: true, passive: true }));
  };

  /* ---------- Premier écran : rail et parallaxe ---------- */
  ScrollTrigger.create({
    trigger: '.intro', start: () => `top top+=${railH()}`,
    onEnter: () => $('#rail').classList.add('is-solid'),
    onLeaveBack: () => $('#rail').classList.remove('is-solid'),
  });
  gsap.to('.hero__video', { yPercent: 16, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '50% top', scrub: true } });
  gsap.fromTo('.hero__detail-img', { yPercent: -14, scale: 1.12 }, { yPercent: 10, scale: 1, ease: 'none', scrollTrigger: { trigger: '.hero__frame--detail', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.to('.hero__lead', { opacity: 0, y: -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '25% top', scrub: true } });

  /* ---------- Titres : lignes qui montent ---------- */
  const splitHeads = () => {
    $$('[data-split]').forEach((el) => {
      let lines = [el];
      if (window.SplitText) {
        const st = new window.SplitText(el, { type: 'lines', linesClass: 'line-inner', mask: 'lines' });
        lines = st.lines;
      }
      gsap.from(lines, {
        yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.09,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });
    });
  };

  /* ---------- Entrées : texte puis image, en cascade ---------- */
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });

  // Photos : rideau qui se lève et léger zoom arrière
  $$('.method__pic, .about__img, .pricing__pic, .faq__tall, .faq__square').forEach((fig) => {
    const img = $('img', fig);
    gsap.fromTo(fig, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: fig, start: 'top 85%', once: true } });
    gsap.fromTo(img, { scale: 1.25 }, { scale: 1.06, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: fig, start: 'top 85%', once: true } });
  });
  // Parallaxe douce, chaque photo à sa vitesse
  if (isDesktop()) $$('[data-parallax]').forEach((fig) => {
    const amt = parseFloat(fig.dataset.parallax) || 4;
    gsap.fromTo(fig, { yPercent: amt }, { yPercent: -amt, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- Scène signature : la pièce vide se meuble au défilement ---------- */
  setupScene();

  function setupScene() {
    const section = $('.scene');
    const canvas = $('.scene__canvas', section);
    const frame = $('.scene__frame', section);
    const ctx = canvas.getContext('2d');
    const COUNT = 142;
    const imgs = new Array(COUNT);
    let loaded = 0; let started = false; let current = 0;
    const src = (i) => `seq/${String(i).padStart(3, '0')}.webp`;

    const load = (i) => new Promise((res) => {
      if (imgs[i]) return res();
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => { imgs[i] = im; loaded++; if (i === current) draw(current); res(); };
      im.onerror = res;
      im.src = src(i);
    });
    const loadAll = async () => {
      if (started) return; started = true;
      await Promise.all([load(0), load(COUNT - 1)]);
      draw(current);
      // ordre grossier puis fin, pour que le défilement rapide ait toujours une image proche
      const order = [];
      for (let step = 16; step >= 1; step = Math.floor(step / 2)) for (let i = 0; i < COUNT; i += step) if (!order.includes(i)) order.push(i);
      for (let k = 0; k < order.length; k += 6) await Promise.all(order.slice(k, k + 6).map(load));
    };
    new IntersectionObserver((entries, obs) => { if (entries[0].isIntersecting) { loadAll(); obs.disconnect(); } }, { rootMargin: '150% 0px' }).observe(section);

    const nearest = (i) => {
      if (imgs[i]) return imgs[i];
      for (let d = 1; d < COUNT; d++) { if (imgs[i - d]) return imgs[i - d]; if (imgs[i + d]) return imgs[i + d]; }
      return null;
    };
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      draw(current);
    };
    function draw(i) {
      const im = nearest(i);
      if (!im || !canvas.width) return;
      const cw = canvas.width; const ch = canvas.height;
      const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      const w = im.naturalWidth * s; const h = im.naturalHeight * s;
      ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
    }
    window.addEventListener('resize', size);
    requestAnimationFrame(size);

    section.classList.add('is-live');
    const state = { f: 0, cy: 14, cx: 2.2 };
    const applyClip = () => { frame.style.setProperty('--clip-y', `${state.cy}%`); frame.style.setProperty('--clip-x', `${state.cx}%`); };
    applyClip();
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    });
    tl.to(state, { cy: 0, cx: 0, duration: 0.14, ease: 'power2.inOut', onUpdate: applyClip }, 0)
      .to('.scene__scrim', { backgroundColor: 'rgba(28,12,6,0.28)', duration: 0.1 }, 0.02)
      .to('.scene__t1', { opacity: 1, duration: 0.06 }, 0.06)
      .from('.scene__t1', { y: 40, duration: 0.1, ease: 'power3.out' }, 0.06)
      .to('.scene__state', { opacity: 1, duration: 0.05 }, 0.1)
      .to(state, {
        f: COUNT - 1, duration: 0.72,
        onUpdate: () => {
          const i = Math.round(state.f);
          if (i !== current) { current = i; draw(i); }
          section.classList.toggle('is-after', i > COUNT * 0.55);
        },
      }, 0.12)
      .to('.scene__t1', { opacity: 0, y: -30, duration: 0.06 }, 0.55)
      .to('.scene__scrim', { backgroundColor: 'rgba(28,12,6,0.12)', duration: 0.1 }, 0.55)
      .to('.scene__card', { opacity: 1, duration: 0.05 }, 0.84)
      .from('.scene__card', { yPercent: 40, duration: 0.1, ease: 'power3.out' }, 0.84)
      .from('.scene__t2', { y: 30, opacity: 0, duration: 0.08, ease: 'power3.out' }, 0.86)
      .from('.scene__cap', { y: 20, opacity: 0, duration: 0.08 }, 0.89)
      .to({}, { duration: 0.06 }, 0.94);
  }

  /* ---------- Prestations : une pièce par prestation ---------- */
  setupServices();
  function setupServices() {
    const section = $('.services');
    const items = $$('.services__item', section);
    const bgs = $$('.services__bg', section);
    const pairs = $$('.services__pair', section);
    const panels = $$('.services__panel', section);
    let active = -1;
    const set = (i) => {
      if (i === active) return; active = i;
      [items, bgs, pairs, panels].forEach((list) => list.forEach((el, k) => el.classList.toggle('is-on', k === i)));
      items.forEach((el, k) => el.setAttribute('aria-pressed', String(k === i)));
    };
    set(0);
    const st = ScrollTrigger.create({
      trigger: section, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => set(Math.min(3, Math.floor(self.progress * 4))),
    });
    items.forEach((btn, i) => btn.addEventListener('click', () => {
      const y = st.start + (st.end - st.start) * ((i + 0.5) / 4);
      scrollToY(y);
    }));
    // entrée de la pile
    gsap.from('.services__stack > *', { y: 30, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: section, start: 'top 60%', once: true } });
  }

  /* ---------- Réalisations : un couloir que l'on longe ---------- */
  setupWork();
  function setupWork() {
    const section = $('.work');
    const track = $('.work__track', section);
    const slides = $$('.work__slide', track);
    const imgs = slides.map((s) => $('img', s));
    let st = null; let tween = null;
    const parallax = () => {
      const vw = window.innerWidth;
      slides.forEach((s, k) => {
        const r = s.getBoundingClientRect();
        const off = (r.left + r.width / 2 - vw / 2) / vw; // -1..1
        imgs[k].style.transform = `translateX(${off * -6}%)`;
      });
    };
    const build = () => {
      if (st) { st.kill(); st = null; }
      if (tween) { tween.kill(); tween = null; }
      gsap.set(track, { x: 0 });
      section.style.height = '';
      if (!isDesktop()) { section.classList.remove('work--h'); track.addEventListener('scroll', parallax, { passive: true }); parallax(); return; }
      section.classList.add('work--h');
      const dist = () => { const last = slides[slides.length - 1]; return last.offsetLeft + last.offsetWidth + window.innerWidth * 0.135 - window.innerWidth; };
      section.style.height = `${dist() + window.innerHeight * 1.15}px`;
      tween = gsap.to(track, { x: () => -dist(), ease: 'none', paused: true });
      st = ScrollTrigger.create({
        trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.5, animation: tween,
        onUpdate: parallax, invalidateOnRefresh: true,
      });
      parallax();
    };
    build();
    let w = window.innerWidth;
    window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - w) > 40) { w = window.innerWidth; build(); ScrollTrigger.refresh(); } });
    gsap.from(slides, { opacity: 0, x: 120, duration: 1.2, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: section, start: 'top 70%', once: true } });
  }

  /* ---------- Avis ---------- */
  setupQuotes(true);
  gsap.fromTo('.quote__media', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.quote', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.contact__media', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.contact__card', { y: 80, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.contact', start: 'top 60%', once: true } });
  gsap.fromTo('.about__img img', { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.about__img', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.about__note', { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.about__photo', start: 'top 70%', once: true } });
  gsap.from('.map__dots circle', { scale: 0, transformOrigin: '50% 50%', duration: 0.6, stagger: 0.1, ease: 'back.out(3)', scrollTrigger: { trigger: '.about__tile', start: 'top 80%', once: true } });
  gsap.from('.about__facts > li', { y: 24, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.about__facts', start: 'top 92%', once: true } });
  gsap.from('.foot__menu a', { y: 40, opacity: 0, duration: 1, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: '.foot', start: 'top 70%', once: true } });
  gsap.fromTo('.foot__media img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  /* ---------- Zone : les communes défilent avec le geste ---------- */
  setupMarquee();
  function setupMarquee() {
    const rows = $$('.zone__row');
    const state = rows.map((row, k) => {
      const track = $('.zone__track', row);
      row.appendChild(track.cloneNode(true));
      return { row, dir: k % 2 ? 1 : -1, x: k % 2 ? -track.offsetWidth : 0, w: track.offsetWidth };
    });
    let visible = false;
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe($('.zone'));
    let boost = 0;
    gsap.ticker.add((time, dt) => {
      if (!visible) return;
      const v = lenis ? Math.abs(lenis.velocity) : 0;
      boost += (Math.min(v, 60) - boost) * 0.08;
      state.forEach((s) => {
        s.x += s.dir * (0.045 + boost * 0.012) * dt;
        if (s.x <= -s.w) s.x += s.w;
        if (s.x >= 0) s.x -= s.w;
        s.row.style.transform = `translate3d(${s.x}px,0,0)`;
      });
    });
    window.addEventListener('resize', () => state.forEach((s) => { s.w = $('.zone__track', s.row).offsetWidth; }));
  }

  /* ---------- Plan de visite ---------- */
  setupPlan();
  function setupPlan() {
    const plan = $('.plan');
    const rooms = $$('.plan__room', plan);
    const label = $('.plan__room-name', plan);
    const link = $('.plan__label', plan);
    const names = ["L'entrée", 'Le séjour', 'Les prestations', 'La méthode', 'La galerie', 'Chez Fanny', 'Les tarifs', 'Vos questions', 'Le contact'];
    const targets = ['#accueil', '#avant-apres', '#prestations', '#methode', '#realisations', '#fanny', '#tarifs', '#questions', '#contact'];
    let here = -1;
    const set = (i) => {
      if (i === here) return; here = i;
      rooms.forEach((r) => { const k = +r.dataset.r; r.classList.toggle('is-here', k === i); r.classList.toggle('is-past', k < i); });
      gsap.to(label, { opacity: 0, y: -6, duration: 0.18, onComplete: () => { label.textContent = names[i]; gsap.fromTo(label, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3 }); } });
      link.setAttribute('href', targets[i]);
    };
    set(0);
    $$('[data-room]').forEach((el) => {
      ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => { if (self.isActive) set(+el.dataset.room); } });
    });
    ScrollTrigger.create({ start: () => window.innerHeight * 0.6, end: 'max', onToggle: (self) => plan.classList.toggle('is-visible', self.isActive) });
    rooms.forEach((r) => r.addEventListener('click', () => { const el = $(targets[+r.dataset.r]); if (el) scrollToY(targets[+r.dataset.r] === '#accueil' ? 0 : el.getBoundingClientRect().top + window.scrollY); }));
    link.addEventListener('click', () => {});
  }

  /* ---------- Démarrage ---------- */
  const go = () => {
    splitHeads();
    ScrollTrigger.refresh();
    startIntro();
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
  window.addEventListener('load', () => ScrollTrigger.refresh());

  /* ======================================================= */
  function setupQuotes(auto) {
    const slides = $$('.quote__slide');
    const btns = $$('.quote__pick button');
    let i = 0; let timer = null; let inView = false; let hold = false;
    const show = (k) => {
      i = (k + slides.length) % slides.length;
      slides.forEach((s, n) => s.classList.toggle('is-on', n === i));
      btns.forEach((b, n) => { b.classList.toggle('is-on', n === i); b.setAttribute('aria-pressed', String(n === i)); });
    };
    btns.forEach((b, n) => b.addEventListener('click', () => { show(n); restart(); }));
    const restart = () => { clearInterval(timer); if (auto) timer = setInterval(() => { if (inView && !hold && !document.hidden) show(i + 1); }, 6500); };
    const sec = $('.quote');
    sec.addEventListener('pointerenter', () => { hold = true; });
    sec.addEventListener('pointerleave', () => { hold = false; });
    sec.addEventListener('focusin', () => { hold = true; });
    sec.addEventListener('focusout', () => { hold = false; });
    new IntersectionObserver((e) => { inView = e[0].isIntersecting; }).observe(sec);
    show(0); restart();
  }

  function setupServicesStatic() {
    const items = $$('.services__item');
    const groups = [items, $$('.services__bg'), $$('.services__pair'), $$('.services__panel')];
    items.forEach((btn, i) => btn.addEventListener('click', () => groups.forEach((list) => list.forEach((el, k) => el.classList.toggle('is-on', k === i)))));
  }

  function setupMenu() {
    const btn = $('.rail__menu'); const menu = $('#menu');
    if (!btn || !menu) return;
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      btn.textContent = open ? 'Menu' : 'Fermer';
      menu.hidden = open;
      $('#rail').classList.toggle('is-solid', !open || window.scrollY > window.innerHeight * 1.9);
    });
    $$('a', menu).forEach((a) => a.addEventListener('click', closeMenu));
  }
  function closeMenu() {
    const btn = $('.rail__menu'); const menu = $('#menu');
    if (!btn || menu.hidden) return;
    btn.setAttribute('aria-expanded', 'false'); btn.textContent = 'Menu'; menu.hidden = true;
  }

  function setupEstimate() {
    const form = $('#estimation'); if (!form) return;
    const val = $('#ch-val'); const total = $('#total'); const cta = $('#est-cta');
    const BASE = 2000; const ROOM = 490;
    let chambres = 2; let shown = BASE + ROOM * 2;
    const fmt = (n) => `${Math.round(n).toLocaleString('fr-FR').replace(/\s/g, ' ')} €`;
    const fmtTotal = (n) => "Dès " + fmt(n);
    const update = () => {
      const extras = $$('input[type=checkbox]:checked', form).map((c) => c.value);
      const n = chambres + extras.length;
      const price = BASE + ROOM * n;
      val.textContent = String(chambres);
      if (window.gsap && !reduce) {
        const o = { v: shown };
        window.gsap.to(o, { v: price, duration: 0.6, ease: 'power2.out', onUpdate: () => { total.textContent = fmtTotal(o.v); } });
        window.gsap.fromTo(total, { y: -6 }, { y: 0, duration: 0.4, ease: 'power2.out' });
      } else total.textContent = fmtTotal(price);
      shown = price;
      const pieces = [`Séjour`, chambres ? `${chambres} chambre${chambres > 1 ? 's' : ''}` : null, ...extras].filter(Boolean).join(', ');
      const body = `Bonjour Fanny,\n\nJe souhaite un devis de home staging.\nPièces à mettre en scène : ${pieces}.\nEstimation indicative du site : à partir de ${fmt(price).replace(/ | /g, ' ')}.\n\nVille du bien : \nSurface : \nBien vide ou habité : \n\nMerci !`;
      cta.href = `mailto:contact@valoriservendre.com?subject=${encodeURIComponent('Demande de devis home staging')}&body=${encodeURIComponent(body)}`;
    };
    $$('.stepper__btn', form).forEach((b) => b.addEventListener('click', () => {
      chambres = Math.max(0, Math.min(6, chambres + Number(b.dataset.step)));
      update();
    }));
    $$('input[type=checkbox]', form).forEach((c) => c.addEventListener('change', update));
    form.addEventListener('submit', (e) => e.preventDefault());
    update();
  }
})();
