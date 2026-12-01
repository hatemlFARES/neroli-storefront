/* Néroli — Our Fabrics page: lazy, in-view-only videos and smooth chapter links. */
(() => {
  if (window.__nFabrics) return;
  window.__nFabrics = true;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initVideos(scope) {
    const videos = scope.querySelectorAll('video[data-n-fab-video]:not([data-ready])');
    if (!videos.length) return;

    const load = (v) => {
      if (v.dataset.loaded) return;
      v.dataset.loaded = 'true';
      v.src = v.dataset.src;
    };
    const play = (v) => {
      if (reduce) return; // the poster stays as a still image
      load(v);
      const p = v.play();
      if (p && p.catch) p.catch(() => {});
    };

    if (!('IntersectionObserver' in window)) {
      videos.forEach((v) => { v.dataset.ready = 'true'; play(v); });
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (entry.isIntersecting) play(v);
          else if (!v.paused) v.pause();
        });
      },
      { rootMargin: '200px 0px 200px 0px', threshold: 0.01 }
    );
    videos.forEach((v) => { v.dataset.ready = 'true'; io.observe(v); });
  }

  // Horizon scrolls an inner wrapper on desktop, so jump links scroll the target into view directly.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-n-fab-jump]');
    if (!link) return;
    const id = (link.getAttribute('href') || '').replace(/^#/, '');
    const target = id && document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  });

  const start = () => initVideos(document);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  document.addEventListener('shopify:section:load', (e) => initVideos(e.target));
})();
