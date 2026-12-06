(() => {
  const nav = document.getElementById('nav');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, {passive:true}); onScroll();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reveal sections and cards once as they scroll into view (staggered within a grid).
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    const rio = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return; rio.unobserve(e.target);
      const sibs = [...e.target.parentElement.children].filter(n => n.classList.contains('reveal'));
      e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 5) * 70 + 'ms';
      e.target.classList.add('in');
    }), {threshold:.12, rootMargin:'0px 0px -40px 0px'});
    document.querySelectorAll('.reveal').forEach(el => rio.observe(el));
  }

  // Count-up for proof numbers, once, when they come into view.
  const nums = document.querySelectorAll('[data-count]');
  const fmt = (n, el) => (el.dataset.prefix || '') + (el.hasAttribute('data-sep') ? n.toLocaleString('en-US') : n) + (el.dataset.suffix || '');
  if (!reduce && 'IntersectionObserver' in window) {
    nums.forEach(el => el.textContent = fmt(0, el));
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, t0 = performance.now();
      const tick = t => { const p = Math.min(1, (t - t0) / 1100), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
        el.textContent = fmt(v, el); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), {threshold:.25});
    nums.forEach(el => io.observe(el));
  }

  // Cascade demo: cycles through example requests.
  const scenarios = [
    {q:'Summarise this support ticket in two lines', path:{cache:'miss', cheap:'answered', gate:'pass'}, cost:.00009, base:.0061},
    {q:'Extract vendor, total and due date from this invoice', path:{cache:'miss', cheap:'answered', gate:'pass'}, cost:.00014, base:.0094},
    {q:'Summarise this support ticket in 2 lines', path:{cache:'hit · $0'}, cost:0, base:.0061},
    {q:'Draft a contract clause covering data residency in the EU', path:{cache:'miss', cheap:'answered', gate:'fail: hedging', premium:'answered'}, cost:.0127, base:.0118},
    {q:'Classify this lead: company size, industry, country', path:{cache:'miss', cheap:'answered', gate:'pass'}, cost:.00006, base:.0042},
  ];
  const stages = [...document.querySelectorAll('.stage')];
  const $ = id => document.getElementById(id);
  let spent = 0, baseline = 0, i = 0;
  const money = v => '$' + v.toFixed(4);
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function reset() { stages.forEach(s => { s.className = 'stage'; s.querySelector('.res').textContent = 'waiting'; }); }
  function setStage(k, cls, text) { const s = stages.find(x => x.dataset.k === k); s.className = 'stage ' + cls; s.querySelector('.res').textContent = text; }

  async function run() {
    while (true) {
      const sc = scenarios[i++ % scenarios.length];
      reset(); $('prompt').textContent = sc.q; $('cost').textContent = money(0); $('base').textContent = money(sc.base);
      await sleep(700);
      for (const k of ['cache','cheap','gate','premium']) {
        const res = sc.path[k];
        if (!res) { setStage(k, 'skipped', 'skipped'); continue; }
        setStage(k, 'active', '…'); await sleep(650);
        const bad = res === 'miss' || res.startsWith('fail');
        setStage(k, bad ? 'fail' : 'pass', res);
        if (k === 'cheap' || k === 'premium') $('cost').textContent = money(k === 'premium' ? sc.cost : Math.min(sc.cost, .0002));
        await sleep(350);
      }
      $('cost').textContent = money(sc.cost);
      spent += sc.cost; baseline += sc.base;
      $('saved').textContent = Math.round((1 - spent / baseline) * 100) + '%';
      await sleep(2200);
    }
  }
  if (reduce) {
    const sc = scenarios[0]; $('prompt').textContent = sc.q;
    setStage('cache','fail','miss'); setStage('cheap','pass','answered'); setStage('gate','pass','pass'); setStage('premium','skipped','skipped');
    $('cost').textContent = money(sc.cost); $('base').textContent = money(sc.base); $('saved').textContent = '98%';
  } else { run(); }
})();
