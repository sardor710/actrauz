// The small button in the bar on phones: there whenever no large one is in view.
(function () {
  var quick = document.querySelector('.quick'), big = [].slice.call(document.querySelectorAll('.btn')), seen = [];
  var watch = new IntersectionObserver(function (all) {
    all.forEach(function (e) { seen[big.indexOf(e.target)] = e.isIntersecting; });
    quick.classList.toggle('show', !seen.some(Boolean));
  });
  big.forEach(function (b) { watch.observe(b); });
})();
