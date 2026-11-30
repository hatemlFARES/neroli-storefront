/* Néroli — soft motion: reveals, mobile-only hero video, packaging sequence. */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const designMode = Boolean(window.Shopify && window.Shopify.designMode);

  /* ---- Gentle reveals ---- */
  function initReveals(scope) {
    const els = scope.querySelectorAll('[data-n-reveal]:not(.is-in)');
    if (!els.length) return;

    if (reduce || designMode || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }

    // Anything already on screen shows immediately, so nothing flickers.
    const vh = window.innerHeight;
    els.forEach((el) => {
      if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('is-in');
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    els.forEach((el) => {
      if (!el.classList.contains('is-in')) io.observe(el);
    });
  }

  /* ---- Video that only downloads where it is shown ---- */
  function initVideos(scope) {
    scope.querySelectorAll('video[data-n-video]').forEach((video) => {
      if (reduce) return; // poster stays as a still image
      const mq = window.matchMedia(video.dataset.nVideo || 'all');
      const load = () => {
        if (!mq.matches || video.dataset.loaded) return;
        video.dataset.loaded = 'true';
        video.src = video.dataset.src;
        const play = video.play();
        if (play && play.catch) play.catch(() => {});
      };
      load();
      if (mq.addEventListener) mq.addEventListener('change', load);
    });
  }

  /* ---- Packaging: scroll-linked opening ----
     Horizon scrolls `.page-wrapper` (not the window) on screens ≥ 990px, so scroll is
     listened for in the capture phase on the document, which catches scrolling of any
     container. Progress comes from the track's position in the viewport, so it works
     with either scroller and reverses naturally when scrolling back up. */
  function initPackaging(scope) {
    scope.querySelectorAll('[data-n-pack]').forEach((section) => {
      if (section.dataset.nPackReady) return;
      const track = section.querySelector('.n-pack__track');
      const frames = Array.from(section.querySelectorAll('[data-n-frame]'));
      const steps = Array.from(section.querySelectorAll('[data-n-step]'));
      if (!track || frames.length < 2 || reduce) return; // static fallback stays

      section.dataset.nPackReady = 'true';
      section.classList.add('is-animated');

      // Make sure every frame is decoded before it is needed, so nothing flashes blank.
      frames.forEach((frame) => {
        const img = frame.querySelector('img');
        if (img) {
          img.loading = 'eager';
          img.decoding = 'async';
        }
      });

      const last = frames.length - 1;
      const HOLD = 0.22; // share of each step where a frame sits fully visible
      let queued = false;
      let lastPos = -1;

      const visibility = (pos, i) => {
        const d = Math.abs(pos - i);
        if (d <= HOLD) return 1;
        if (d >= 1 - HOLD) return 0;
        return 1 - (d - HOLD) / (1 - 2 * HOLD);
      };

      const update = () => {
        queued = false;
        const rect = track.getBoundingClientRect();
        const viewport = window.innerHeight || document.documentElement.clientHeight;
        const travel = Math.max(1, rect.height - viewport);
        // Finish the opening slightly before the sticky stage releases.
        const progress = Math.min(1, Math.max(0, -rect.top / (travel * 0.9)));
        const pos = progress * last;
        if (Math.abs(pos - lastPos) < 0.001) return;
        lastPos = pos;

        frames.forEach((frame, i) => {
          const v = visibility(pos, i);
          frame.style.opacity = v.toFixed(3);
          frame.style.transform = `scale(${(0.985 + 0.015 * v).toFixed(4)})`;
          frame.style.visibility = v === 0 ? 'hidden' : 'visible';
        });
        const active = Math.round(pos);
        steps.forEach((step, i) => step.classList.toggle('is-active', i === active));
      };

      const queue = () => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(update);
      };

      document.addEventListener('scroll', queue, { passive: true, capture: true });
      window.addEventListener('resize', queue);
      update();
    });
  }

  /* ---- Striped join form → existing account sign-up popup ----
     The button carries data-open="create", which the neroli-join section listens for.
     Here the email typed in the striped section is carried into that popup. */
  function initJoin(scope) {
    scope.querySelectorAll('[data-n-join]').forEach((form) => {
      const input = form.querySelector('[data-n-join-email]');
      const carry = () => {
        const target = document.getElementById('NeroliJoin-email');
        if (target && input && input.value) target.value = input.value.trim();
      };
      form.querySelector('[data-open]')?.addEventListener('click', carry);
      form.addEventListener('submit', (event) => {
        // When the popup exists, it handles sign-up; otherwise use Shopify's sign-up page.
        if (document.querySelector('neroli-join dialog')) event.preventDefault();
        carry();
      });
    });
  }

  /* ---- Timed "Join Néroli" popup ----
     The account popup lives in the neroli-join section. Its own timer stops for good once
     a visitor closes it; this one shows it again after a week instead, at most once per
     visit window. Signed-in customers never get the dialog, so nothing runs for them. */
  function initJoinPopup() {
    const join = document.querySelector('neroli-join');
    const dialog = join && join.querySelector('dialog');
    if (!dialog || designMode || join.dataset.popup !== 'true') return;

    const KEY = 'n-join-popup-shown';
    const WEEK = 7 * 24 * 60 * 60 * 1000;
    const read = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const write = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

    if (read('neroli-join-joined')) return; // already signed up on this device
    const last = Number(read(KEY) || 0);
    if (last && Date.now() - last < WEEK) return;

    const delay = Math.max(0, Number(join.dataset.delay) || 0) * 1000;
    window.setTimeout(() => {
      if (dialog.open) return;
      write(KEY, String(Date.now()));
      // Open through the section's own opener so its tabs and focus handling are used.
      const opener = document.createElement('button');
      opener.type = 'button';
      opener.hidden = true;
      opener.dataset.open = 'create';
      document.body.appendChild(opener);
      opener.click();
      opener.remove();
    }, delay);
  }

  function init(scope = document) {
    initReveals(scope);
    initVideos(scope);
    initPackaging(scope);
    initJoin(scope);
  }

  init();
  initJoinPopup();
  root.classList.add('n-ready');

  // Re-run when a section is added or changed in the theme editor.
  document.addEventListener('shopify:section:load', (event) => init(event.target));
})();
