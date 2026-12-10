document.querySelectorAll('[data-filter]').forEach((b) => {
  const cur = document.documentElement.dataset.show || 'all';
  b.setAttribute('aria-pressed', String(b.dataset.filter === cur));
  b.addEventListener('click', () => {
    const v = b.dataset.filter;
    if (v === 'all') delete document.documentElement.dataset.show; else document.documentElement.dataset.show = v;
    try { localStorage.setItem('show', v === 'all' ? '' : v); } catch (e) {}
    document.querySelectorAll('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.filter === v)));
  });
});
