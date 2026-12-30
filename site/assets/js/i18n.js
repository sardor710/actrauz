// The page's language. The inline script in <head> has already chosen it and
// put it on <html lang>; the texts come from assets/i18n/*.js.
(function () {
  var codes = ['uz', 'ru', 'kk', 'en'], root = document.documentElement, dict = { uz: {}, ru: {}, kk: {}, en: {} };
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function lang() { return root.lang; }
  function t(key) { return dict[lang()][key] || dict.ru[key] || ''; }
  function apply() {
    var l = lang();
    document.title = t('title');
    document.querySelector('meta[name=description]').content = t('desc');
    each('[data-t]', function (e) { e.textContent = t(e.getAttribute('data-t')); });
    each('[data-t-alt]', function (e) { e.alt = t(e.getAttribute('data-t-alt')); });
    each('[data-t-label]', function (e) { e.setAttribute('aria-label', t(e.getAttribute('data-t-label'))); });
    each('[data-screen]', function (e) {
      var src = 'assets/screens/' + l + '/' + e.getAttribute('data-screen') + '.webp';
      if (e.getAttribute('src') !== src) e.setAttribute('src', src);
    });
    each('[data-bot]', function (e) { e.href = 'https://t.me/actraapp?start=' + e.getAttribute('data-bot') + '_' + l; });
    // The language travels in the address, so it survives blocked storage.
    each('a[data-page],a[data-doc]', function (e) { e.href = e.getAttribute('href').split('#')[0] + '#' + l; });
    each('[data-lang]', function (e) { e.setAttribute('aria-current', String(e.getAttribute('data-lang') === l)); });
    root.classList.remove('wait');
    document.dispatchEvent(new CustomEvent('actra:lang'));
  }
  function setLang(code) {
    if (codes.indexOf(code) < 0) return;
    root.lang = code;
    try { localStorage.setItem('actra-lang', code); } catch (e) { /* storage blocked */ }
    apply();
  }
  window.Actra = {
    add: function (d) { codes.forEach(function (c) { for (var k in d[c]) dict[c][k] = d[c][k]; }); },
    lang: lang, t: t, setLang: setLang,
    start: function () { setLang(lang()); address(); },
  };
  // A language in the address must be the one on the page, or a reload would bring the old one back.
  function address() { var h = location.hash.slice(1); if (codes.indexOf(h) >= 0 && h !== lang()) history.replaceState(null, '', '#' + lang()); }
  // Back can also bring the page itself back, as it was.
  window.addEventListener('pageshow', function (e) {
    var saved;
    if (!e.persisted) return;
    try { saved = localStorage.getItem('actra-lang'); } catch (err) { /* storage blocked */ }
    if (saved && saved !== lang()) { setLang(saved); address(); }
  });
  window.addEventListener('hashchange', function () { setLang(location.hash.slice(1)); });
})();
