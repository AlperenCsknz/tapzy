(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $$ = s => [...document.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const set = (el, k, v) => el.style.setProperty(k, v);

  const reveals = $$('.reveal').map(el => ({ el, i: Math.min([...el.parentElement.children].indexOf(el), 4), p: -1 }));
  const speeds = $$('[data-speed]').map(el => ({ el, k: +el.dataset.speed }));
  const progress = document.querySelector('.progress');
  const glow = document.querySelector('.glow');

  // Menüde görünen bölümün bağlantısı yanar
  const links = $$('.links a');
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('section[id]').forEach(s => spy.observe(s));

  if (calm) {
    reveals.forEach(r => r.el.classList.add('lit'));
  } else {
    let mx = innerWidth / 2, my = innerHeight / 2, gx = mx, gy = my, seen = false, queued = false;

    const frame = () => {
      queued = false;
      const vh = innerHeight, y = scrollY, max = root.scrollHeight - vh;
      set(root, '--sy', clamp(y / vh, 0, 4).toFixed(3));
      set(root, '--hs', clamp(y / (vh * 0.8)).toFixed(3));
      set(root, '--px', (mx / innerWidth - 0.5).toFixed(3));
      set(root, '--py', (my / vh - 0.5).toFixed(3));
      if (progress) progress.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;

      // Her öğe ekranın altından girerken 0'dan 1'e dolar; grid içinde sırayla gecikir
      const end = y >= max - 4;
      for (const r of reveals) {
        const top = r.el.getBoundingClientRect().top;
        const p = end ? 1 : Math.round(clamp((vh * (0.96 - r.i * 0.03) - top) / (vh * 0.3)) * 500) / 500;
        if (p === r.p) continue;
        r.p = p;
        set(r.el, '--p', p);
        r.el.classList.toggle('lit', p > 0.6);
      }
      for (const s of speeds) {
        const b = s.el.getBoundingClientRect();
        set(s.el, '--sp', ((b.top + b.height / 2 - vh / 2) * s.k).toFixed(1));
      }

      // İmleç ışığı imleci yumuşakça takip eder
      gx += (mx - gx) * 0.14; gy += (my - gy) * 0.14;
      if (glow) glow.style.transform = `translate3d(${gx.toFixed(1)}px,${gy.toFixed(1)}px,0)`;
      if (Math.abs(mx - gx) > 0.5 || Math.abs(my - gy) > 0.5) request();
    };
    const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY;
      if (!seen && glow) { seen = true; gx = mx; gy = my; glow.classList.add('on'); }
      request();
    }, { passive: true });
    request();

    // Smooth scroll: fare tekerleği ve menü bağlantıları yumuşakça ilerler (dokunmatikte yerel kaydırma kalır)
    if (fine) {
      root.style.scrollBehavior = 'auto';
      let target = scrollY, cur = scrollY, raf = 0, last = 0;
      const limit = () => root.scrollHeight - innerHeight;
      const glide = now => {
        cur += (target - cur) * (1 - Math.exp(-Math.min(now - last, 100) / 120));
        last = now;
        if (Math.abs(target - cur) < 0.5) { cur = target; raf = 0; } else raf = requestAnimationFrame(glide);
        scrollTo(0, cur);
      };
      const go = y => { target = clamp(y, 0, limit()); if (!raf) { cur = scrollY; last = performance.now(); raf = requestAnimationFrame(glide); } };
      addEventListener('wheel', e => {
        if (e.ctrlKey) return;
        e.preventDefault();
        go(target + e.deltaY * (e.deltaMode === 1 ? 32 : 1));
      }, { passive: false });
      addEventListener('scroll', () => { if (!raf) target = cur = scrollY; }, { passive: true });
      document.addEventListener('click', e => {
        const a = e.target.closest && e.target.closest('a[href^="#"]');
        const el = a && document.querySelector(a.getAttribute('href'));
        if (!el) return;
        e.preventDefault();
        history.pushState(null, '', a.getAttribute('href'));
        go(el.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(el).scrollMarginTop));
      });
    }

    if (fine) {
      // Kartlar imlece doğru eğilir, düğmeler imleci hafifçe çeker
      document.addEventListener('pointermove', e => {
        const t = e.target.closest && e.target.closest('.tilt');
        if (t) {
          const b = t.getBoundingClientRect();
          set(t, '--ry', ((e.clientX - b.left) / b.width - 0.5) * 10 + 'deg');
          set(t, '--rx', -((e.clientY - b.top) / b.height - 0.5) * 10 + 'deg');
        }
        const n = e.target.closest && e.target.closest('.btn');
        if (n) {
          const b = n.getBoundingClientRect();
          set(n, '--bx', clamp((e.clientX - b.left - b.width / 2) * 0.2, -8, 8) + 'px');
          set(n, '--by', clamp((e.clientY - b.top - b.height / 2) * 0.3, -6, 6) + 'px');
        }
      }, { passive: true });
      document.addEventListener('pointerout', e => {
        for (const sel of ['.tilt', '.btn']) {
          const el = e.target.closest && e.target.closest(sel);
          if (!el || el.contains(e.relatedTarget)) continue;
          ['--rx', '--ry', '--bx', '--by'].forEach(k => el.style.removeProperty(k));
        }
      });
    }
  }

  // Cam yüzeylerde imleci izleyen ışık
  document.addEventListener('pointermove', e => {
    const g = e.target.closest && e.target.closest('.glass');
    if (!g) return;
    const b = g.getBoundingClientRect();
    set(g, '--mx', e.clientX - b.left + 'px');
    set(g, '--my', e.clientY - b.top + 'px');
  }, { passive: true });

  // Pilot başvurusu: e-posta adresi boşken form gizli kalır, "çok yakında" yazısı görünür.
  // shortcut: mailto ile çalışır, sunucu yok; başvuru sayısı artınca gerçek bir forma geçilir.
  const CONTACT_EMAIL = '';
  const form = document.getElementById('pilot-form');
  if (CONTACT_EMAIL && form) {
    form.hidden = false;
    document.getElementById('pilot-soon').hidden = true;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const d = new FormData(form);
      const body = `İşletme: ${d.get('biz')}\nTelefon: ${d.get('tel')}`;
      location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Tapzy pilot başvurusu')}&body=${encodeURIComponent(body)}`;
    });
  }
})();
