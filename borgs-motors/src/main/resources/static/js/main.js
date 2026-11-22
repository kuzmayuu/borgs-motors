/* Borgs Motors – shared page behaviour: scroll progress bar, header shadow,
   back-to-top button, reveal-on-scroll and animated counters. */
(function () {
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  var header = document.querySelector('header');
  var prog = document.getElementById('prog');
  var top = document.getElementById('top');

  function onScroll() {
    var y = window.pageYOffset;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (prog) prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    if (header) header.classList.toggle('sc', y > 10);
    if (top) top.classList.toggle('show', y > 500);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  if (top) top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  function count(el) {
    var n = parseInt(el.getAttribute('data-n'), 10) || 0;
    if (RM) { el.textContent = n; return; }
    var t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1200, 1);
      el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (e) { e.classList.add('in'); e.querySelectorAll('[data-n]').forEach(count); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (x) {
        if (!x.isIntersecting) return;
        x.target.classList.add('in');
        x.target.querySelectorAll('[data-n]').forEach(count);
        io.unobserve(x.target);
      });
    }, { threshold: 0.12 });
    items.forEach(function (e, i) { e.style.transitionDelay = (i % 6) * 60 + 'ms'; io.observe(e); });
  }
  onScroll();
})();
