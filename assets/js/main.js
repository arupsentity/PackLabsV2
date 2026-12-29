/* Pack Labs: progressive enhancement only; every page reads and works without JS. */
(function () {
  var doc = document.documentElement, body = document.body;
  doc.classList.add('js');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile nav
  var toggle = $('.nav-toggle');
  function setNav(open) { body.classList.toggle('nav-open', open); toggle.setAttribute('aria-expanded', String(open)); }
  if (toggle) {
    toggle.addEventListener('click', function () { setNav(!body.classList.contains('nav-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('nav-open')) { setNav(false); toggle.focus(); } });
    $$('#primary-nav a').forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
  }
  var header = $('.site-header');
  var onScroll = function () { if (header) header.classList.toggle('is-stuck', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Hero film
  var film = $('.film__video'), pause = $('.film__pause');
  if (film) {
    var held = calm;
    var show = function () { film.classList.add('is-ready'); };
    if (film.readyState > 2) show(); else film.addEventListener('playing', show, { once: true });
    var sync = function () { pause.setAttribute('aria-pressed', String(film.paused)); pause.setAttribute('aria-label', film.paused ? 'Play video' : 'Pause video'); };
    film.addEventListener('play', sync); film.addEventListener('pause', sync);
    var run = function () { var p = film.play(); if (p) p.catch(sync); };
    if (held) { film.removeAttribute('autoplay'); film.pause(); }
    pause.addEventListener('click', function () { held = !film.paused; if (held) film.pause(); else run(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { if (e[0].isIntersecting) { if (!held) run(); } else film.pause(); }).observe(film);
    sync();
  }

  // Case study filters
  var chips = $$('[data-filter]');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) { var on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
      var apply = function () { $$('#case-grid .card').forEach(function (card) { card.hidden = f !== 'all' && (card.getAttribute('data-tags') || '').indexOf(f) === -1; }); if (window.ScrollTrigger) ScrollTrigger.refresh(); };
      if (document.startViewTransition && !calm) document.startViewTransition(apply); else apply();
    });
  });

  // Centre-stage case study gallery: drag, swipe, scroll sideways, arrows, or let it run
  var cg = $('.cg');
  if (cg) (function () {
    var track = $('.cg__track', cg), items = $$('.cg__item', cg), bars = $$('.cg__bars i', cg), n = items.length;
    var pos = 0, target = 0, cur = -1, w = 0, raf = 0, busy = false, seen = false, last = Date.now();
    cg.classList.add('is-live');
    var wrap = function (d) { d = ((d % n) + n) % n; return d > n / 2 ? d - n : d; };
    var measure = function () { w = items[0].offsetWidth; draw(); };
    function draw() {
      items.forEach(function (el, i) {
        var d = wrap(i - pos), a = Math.min(Math.abs(d), 1), far = Math.max(0, Math.abs(d) - 2);
        el.style.transform = 'translate3d(' + (d * w * .9).toFixed(1) + 'px,0,' + (-a * 260) + 'px) rotateY(' + (-Math.max(-1, Math.min(1, d)) * 16).toFixed(2) + 'deg)';
        el.style.opacity = Math.max(0, 1 - a * .62 - far).toFixed(3);
        el.style.zIndex = String(10 - Math.round(Math.abs(d) * 2));
        el.style.visibility = Math.abs(d) > 2.9 ? 'hidden' : 'visible';
      });
      var c = ((Math.round(pos) % n) + n) % n;
      if (c !== cur) {
        cur = c;
        items.forEach(function (el, i) { el.classList.toggle('is-on', i === c); });
        bars.forEach(function (b, i) { b.classList.toggle('is-on', i === c); });
        cg.style.setProperty('--bg', items[c].dataset.color);
        cg.classList.toggle('is-light', items[c].dataset.ink === 'l');
      }
    }
    function tick() {
      var d = target - pos;
      if (Math.abs(d) < .0008) { pos = target; raf = 0; draw(); return; }
      pos += calm ? d : d * .1; draw(); raf = requestAnimationFrame(tick);
    }
    function to(t) { target = t; last = Date.now(); if (!raf) raf = requestAnimationFrame(tick); }
    var goTo = function (i) { to(Math.round(target) + wrap(i - Math.round(target))); };
    $$('.cg__btn', cg).forEach(function (b) { b.addEventListener('click', function () { to(Math.round(target) + Number(b.dataset.dir)); }); });
    var x0 = null, p0 = 0, moved = 0, lx = 0, lt = 0, v = 0;
    track.addEventListener('pointerdown', function (e) { if (e.button) return; x0 = lx = e.clientX; lt = e.timeStamp; p0 = target; moved = v = 0; });
    window.addEventListener('pointermove', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; moved = Math.max(moved, Math.abs(dx));
      if (moved > 6) { track.classList.add('is-drag'); if (e.timeStamp > lt) v = (e.clientX - lx) / (e.timeStamp - lt); lx = e.clientX; lt = e.timeStamp; to(p0 - dx / (w * .9)); }
    });
    var drop = function () { if (x0 === null) return; x0 = null; track.classList.remove('is-drag'); if (moved > 6) { var t = target - v * .45; t = Math.max(p0 - 1, Math.min(p0 + 1, t)); to(Math.round(Math.abs(target - p0) > .16 && Math.round(t) === p0 ? p0 + Math.sign(target - p0) : t)); } };
    window.addEventListener('pointerup', drop); window.addEventListener('pointercancel', drop);
    items.forEach(function (el, i) {
      var a = $('a', el);
      a.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); moved = 0; } else if (i !== cur && e.detail) { e.preventDefault(); goTo(i); } });
      a.addEventListener('focus', function () { if (a.matches(':focus-visible')) goTo(i); });
      a.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });
    var acc = 0, lock = 0;
    track.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); if (Date.now() < lock) return;
      acc += e.deltaX; if (Math.abs(acc) > 60) { to(Math.round(target) + Math.sign(acc)); acc = 0; lock = Date.now() + 420; }
    }, { passive: false });
    cg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); to(Math.round(target) + (e.key === 'ArrowLeft' ? -1 : 1)); } });
    var stage = $('.cg__stage', cg);
    // fetch and decode every card before the gallery arrives, so none rotates in blank
    var warm = function () { $$('img', track).forEach(function (im) { im.loading = 'eager'; if (im.decode) im.decode().catch(function () {}); }); };
    if ('IntersectionObserver' in window) { var near = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { near.disconnect(); warm(); } }, { rootMargin: '1600px 0px' }); near.observe(cg); } else warm();
    stage.addEventListener('mouseenter', function () { busy = true; }); stage.addEventListener('mouseleave', function () { busy = false; last = Date.now(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; last = Date.now(); }, { threshold: .35 }).observe(stage);
    if (!calm) setInterval(function () { if (seen && !busy && x0 === null && !document.hidden && !cg.contains(document.activeElement) && Date.now() - last > 4200) to(Math.round(target) + 1); }, 400);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(track); else window.addEventListener('resize', measure);
    measure();
  })();

  // Arriving from "Find Your Fit": carry the chosen stage into the enquiry form
  var stageSel = $('#enquiry-main select[name="stage"]'), want = new URLSearchParams(location.search).get('stage');
  if (stageSel && want) Array.prototype.forEach.call(stageSel.options, function (o) { if (o.value && o.value.toLowerCase().replace(/\s+/g, '-') === want) stageSel.value = o.value; });

  // Enquiry forms
  $$('form.form').forEach(function (form) {
    form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid') === 'true' && e.target.value.trim()) e.target.setAttribute('aria-invalid', 'false'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('.form__msg', form), data = new FormData(form);
      if (data.get('website')) return; // honeypot
      var first = null;
      $$('[required]', form).forEach(function (el) {
        var bad = !el.value.trim() || (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
        el.setAttribute('aria-invalid', String(bad));
        if (bad && !first) first = el;
      });
      if (first) { msg.className = 'form__msg err'; msg.textContent = 'Please fill in your name, a valid email and your project details.'; first.focus(); return; }
      var endpoint = form.getAttribute('data-endpoint');
      if (endpoint) {
        msg.className = 'form__msg'; msg.textContent = 'Sending…';
        fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
          .then(function (r) { if (!r.ok) throw new Error(); form.reset(); msg.className = 'form__msg ok'; msg.textContent = 'Thank you! We will get back to you shortly.'; })
          .catch(function () { msg.className = 'form__msg err'; msg.textContent = 'Something went wrong. Please email us directly.'; });
      } else {
        var lines = ['Name: ' + data.get('name'), 'Email: ' + data.get('email'), 'Company: ' + (data.get('company') || '-')];
        if (data.get('phone')) lines.push('Phone: ' + data.get('phone'));
        var done = {};
        $$('[data-label]', form).forEach(function (el) { if (done[el.name]) return; done[el.name] = 1; var v = data.getAll(el.name).filter(Boolean); if (v.length) lines.push(el.getAttribute('data-label') + ': ' + v.join(', ')); });
        lines.push('', 'Project details:', data.get('details'));
        window.location.href = 'mailto:' + form.getAttribute('data-email') + '?subject=' + encodeURIComponent('Project enquiry from ' + data.get('name')) + '&body=' + encodeURIComponent(lines.join('\r\n'));
        msg.className = 'form__msg ok'; msg.textContent = 'Opening your email app to send the enquiry…';
      }
    });
  });

  // ---------- scroll choreography ----------
  if (calm || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 1 });
  var below = function (el) { return el.getBoundingClientRect().top > window.innerHeight * .9; };
  var mm = gsap.matchMedia();

  // Headlines rise line by line
  if (window.SplitText) document.fonts.ready.then(function () {
    gsap.registerPlugin(SplitText);
    $$('.h2, .h-about__t, .attn__t, .cta-strip h2, .work2__t').filter(below).forEach(function (el) {
      SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, aria: 'none', onSplit: function (s) {
        return gsap.from(s.lines, { yPercent: 105, rotate: 2, duration: 1.1, stagger: .09, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      } });
    });
  });

  // Tiles open like carton flaps
  $$('.card, .offer__item, .fit, .gallery figure, .mosaic img, .quad li, .stat, .story, .insight, .takeaway, .contact__form').filter(below).forEach(function (el) {
    var sib = $$(':scope > *', el.parentNode).indexOf(el), row = window.innerWidth > 760 ? sib % 3 : 0;
    gsap.from(el, { rotationX: -38, y: 70, opacity: 0, transformPerspective: 1100, transformOrigin: '50% 0%', delay: row * .08, duration: 1.15, clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 94%', once: true } });
  });

  // The process unfolds panel by panel
  $$('.steps').forEach(function (s) {
    if (!below(s)) return;
    var flat = window.innerWidth > 1180;
    gsap.from($$('.step', s), flat ? { rotationY: function (i) { return i % 2 ? -88 : 88; }, transformOrigin: '0% 50%', opacity: 0, duration: 1.1, stagger: .14, ease: 'power3.inOut', clearProps: 'transform,opacity', scrollTrigger: { trigger: s, start: 'top 78%', once: true } }
      : { rotationX: -70, transformOrigin: '50% 0%', opacity: 0, duration: .8, stagger: .1, clearProps: 'transform,opacity', scrollTrigger: { trigger: s, start: 'top 84%', once: true } });
  });

  // Imagery drifts with the scroll
  var drift = function (sel, from, to, trig) { $$(sel).forEach(function (el) { gsap.fromTo(el, from, Object.assign({ ease: 'none', scrollTrigger: { trigger: trig ? el.closest(trig) : el.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } }, to)); }); };
  drift('.hero--service .hero__media img', { yPercent: 0 }, { yPercent: -10 });
  drift('.ourwork__bg img', { scale: 1.25 }, { scale: 1 });
  drift('.h-about__img img', { y: 70, rotate: 5 }, { y: -50, rotate: -3 }, '.h-about');

  if ($('.film__stage')) gsap.to('.film__stage', { scale: .93, ease: 'none', scrollTrigger: { trigger: '.film', start: 'bottom 85%', end: 'bottom top', scrub: true } });
  if ($('.ourwork')) gsap.from('.ourwork__t', { yPercent: 60, scale: .8, ease: 'none', scrollTrigger: { trigger: '.ourwork', start: 'top 80%', end: 'center center', scrub: true } });

  mm.add('(min-width: 761px)', function () {
    if ($('.shelf')) {
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.shelf', start: 'top top', end: '+=90%', pin: '.shelf__pin', scrub: .6 } })
        .to('.shelf__bg img', { scale: 1, duration: 1 }, 0)
        .from('.s2__pouch', { yPercent: -330, rotate: -28, ease: 'back.out(1.1)', duration: .62 }, 0)
        .from('.shelf__t .s2__w2, .shelf__t .s2__w4', { x: '-62vw', duration: .55, ease: 'power3.out' }, .04)
        .from('.shelf__t .s2__w3, .shelf__t .s2__w5', { x: '62vw', duration: .55, ease: 'power3.out' }, .04)
        .from('.shelf__foot', { y: 60, opacity: 0, duration: .25, ease: 'power2.out' }, .6);
      gsap.set('.shelf__bg img', { scale: 1.35 });
    }
    if ($('.flat')) gsap.fromTo('.flat__bg img', { scale: 1.32 }, { scale: 1.02, ease: 'none', scrollTrigger: { trigger: '.flat', start: 'top bottom', end: 'center center', scrub: true } });
    if ($('.attn')) gsap.from('.attn__pouch', { yPercent: 46, rotate: 7, transformOrigin: '80% 100%', ease: 'none', scrollTrigger: { trigger: '.attn', start: 'top 70%', end: 'bottom bottom', scrub: .5 } });
  });
  mm.add('(max-width: 760px)', function () {
    if ($('.shelf')) gsap.from('.s2__pouch', { y: 90, rotate: -16, scale: .8, ease: 'none', scrollTrigger: { trigger: '.s2__pouch', start: 'top 105%', end: 'top 50%', scrub: .5 } });
    if ($('.attn')) gsap.from('.attn__pouch', { yPercent: 22, ease: 'none', scrollTrigger: { trigger: '.attn__pouch', start: 'top bottom', end: 'bottom bottom', scrub: .5 } });
  });
  $$('.attn li').filter(below).forEach(function (el) { gsap.from(el, { y: 50, opacity: 0, scrollTrigger: { trigger: el, start: 'top 90%', once: true } }); });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
