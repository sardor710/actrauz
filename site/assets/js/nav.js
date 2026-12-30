// The menu, and the first use of the texts. Runs after the i18n files.
(function () {
  var root = document.documentElement, head = document.querySelector('.head'), menu = document.getElementById('menu'), button = document.getElementById('menu-button');
  Actra.start();
  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      history.replaceState(null, '', '#' + a.getAttribute('data-lang'));
      Actra.setLang(a.getAttribute('data-lang'));
    });
  });
  function open(on) {
    menu.classList.toggle('open', on);
    root.classList.toggle('menu-open', on);
    button.setAttribute('aria-expanded', String(on));
    root.style.overflow = on ? 'hidden' : '';
    Array.prototype.forEach.call(document.querySelectorAll('main,.foot'), function (e) { e.inert = on; });
  }
  button.addEventListener('click', function () { open(!menu.classList.contains('open')); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) { open(false); button.focus(); }
  });
  matchMedia('(max-width:60rem)').addEventListener('change', function () { open(false); });
  // Coming back with the Back button must not find the menu open.
  window.addEventListener('pageshow', function () { open(false); });
  function solid() { head.classList.toggle('solid', scrollY > 40); }
  addEventListener('scroll', solid, { passive: true });
  solid();
})();
