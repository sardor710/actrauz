// Chapter 3: tap a time.
(function () {
  var times = document.getElementById('times'), picked = document.getElementById('picked');
  function show() {
    // A slot lasts 90 minutes, as on the app screen beside it.
    var from = times.querySelector('[aria-pressed=true]').textContent, end = (parseInt(from, 10) * 60 + 90) % 1440;
    var to = String(Math.floor(end / 60)).padStart(2, '0') + ':' + String(end % 60).padStart(2, '0');
    picked.textContent = Actra.t('picked').replace('{time}', from + '–' + to);
  }
  times.addEventListener('click', function (e) {
    if (e.target.tagName !== 'BUTTON') return;
    [].forEach.call(times.querySelectorAll('button:enabled'), function (b) { b.setAttribute('aria-pressed', String(b === e.target)); });
    show();
  });
  document.addEventListener('actra:lang', show);
})();
