(() => {
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Kaydırınca beliren kartlar ve yanan adım ikonları
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in', 'lit');
    io.unobserve(e.target);
  }), { threshold: 0.2 });
  document.querySelectorAll('.reveal').forEach(el => {
    el.style.transitionDelay = [...el.parentElement.children].indexOf(el) * 60 + 'ms';
    el.addEventListener('transitionend', () => (el.style.transitionDelay = ''), { once: true });
    io.observe(el);
  });

  // Cam yüzeylerde imleci izleyen ışık
  document.addEventListener('pointermove', e => {
    const g = e.target.closest && e.target.closest('.glass');
    if (!g) return;
    const b = g.getBoundingClientRect();
    g.style.setProperty('--mx', e.clientX - b.left + 'px');
    g.style.setProperty('--my', e.clientY - b.top + 'px');
  }, { passive: true });

  // Arka plan ışıkları: imleç ve kaydırmayla hafif paralaks
  if (!calm) {
    let raf = 0;
    addEventListener('pointermove', e => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
        root.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
      });
    }, { passive: true });
    addEventListener('scroll', () => {
      root.style.setProperty('--sy', Math.min(scrollY / innerHeight, 4).toFixed(3));
    }, { passive: true });
  }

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
