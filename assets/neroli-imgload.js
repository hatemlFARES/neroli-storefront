/* Néroli — show the filling monogram over product photos until each one has loaded. */
(function () {
  var SELECTOR = '.n-card__media, .card-gallery, .product-media-container';
  var MIN_MS = 400;

  function attach(box) {
    if (box.__neroliImgload) return;
    box.__neroliImgload = true;
    if (box.closest('.dialog-zoomed-gallery')) return;
    var img = box.querySelector('img');
    if (!img || (img.complete && img.naturalWidth)) return;

    var logo = document.createElement('span');
    logo.className = 'n-imgload__logo';
    logo.setAttribute('aria-hidden', 'true');
    logo.innerHTML = '<i></i><i></i>';
    box.classList.add('n-imgload');
    box.appendChild(logo);

    var start = performance.now();
    var finished = false;
    function done() {
      if (finished) return;
      finished = true;
      var wait = Math.max(0, MIN_MS - (performance.now() - start));
      setTimeout(function () {
        box.classList.add('n-imgload--done');
        setTimeout(function () {
          logo.remove();
          box.classList.remove('n-imgload--done');
        }, 550);
      }, wait);
    }
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  }

  function scan(root) {
    if (root.matches && root.matches(SELECTOR)) attach(root);
    if (root.querySelectorAll) root.querySelectorAll(SELECTOR).forEach(attach);
  }

  function start() {
    if (window.Shopify && window.Shopify.designMode) return;
    scan(document);
    new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && !n.classList.contains('n-imgload__logo')) scan(n); });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
