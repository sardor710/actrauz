// A scroll scene ([data-scene]) only gets its progress: --s, 0-1.
//
// A scroll story. The page works without this file: each [data-chapter] has
// its text and its picture. Here the pictures move into one pinned phone, and
// the scroll position goes to CSS: data-active on the story, --s (0-1, whole
// story) and --p (0-1, this chapter). A figure may hold a drawing (.prop)
// instead of a picture: the phone steps aside for it. A <template id="map">
// takes the place of the phone in the whole story. Loaded before nav.js fills in the texts.
(function () {
  var map = document.getElementById('map');
  // The calm page: for visitors who want no motion, tiny windows (or a very large zoom), and browsers too old for the layout.
  if (matchMedia('(prefers-reduced-motion:reduce),(max-height:20.5rem),(max-width:30rem) and (orientation:landscape)').matches || !(window.CSS && CSS.supports('height', '100svh') && CSS.supports('translate', '0'))) {
    if (map) map.parentNode.insertBefore(map.content.cloneNode(true), map);
    return;
  }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }
  [].forEach.call(document.querySelectorAll('[data-scene]'), function (scene) {
    scene.classList.add('live');
    function move() {
      var r = scene.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) scene.style.setProperty('--s', clamp(-r.top / (r.height - innerHeight)).toFixed(4));
    }
    addEventListener('scroll', function () { requestAnimationFrame(move); }, { passive: true });
    addEventListener('resize', move);
    move();
  });
  var story = document.querySelector('[data-story]');
  if (!story) return;
  var chapters = [].slice.call(story.querySelectorAll('[data-chapter]'));
  function make(cls, parent) { var e = document.createElement('div'); e.className = cls; if (parent) parent.appendChild(e); return e; }

  var stage = make('stage');
  stage.setAttribute('aria-hidden', 'true');
  var photos = make('photos', stage), line = document.getElementById('line');
  if (line) stage.appendChild(line.content.cloneNode(true));
  var phone, glass;
  if (map) stage.appendChild(map.content.cloneNode(true));
  else { phone = make('phone', stage); glass = make('glass', phone); }

  var layers = {}, screens = chapters.map(function (c) {
    var name = c.getAttribute('data-photo');
    if (!layers[name]) { layers[name] = document.createElement('img'); layers[name].alt = ''; photos.appendChild(layers[name]); }
    if (map) return null;
    var prop = c.querySelector('figure .prop');
    if (prop) { prop = prop.cloneNode(true); prop.removeAttribute('role'); prop.removeAttribute('data-t-label'); return { box: stage.appendChild(prop) }; }
    var over = c.querySelector('figure .over'), box = make('screen', glass), img = c.querySelector('figure img').cloneNode(false), lost = document.createElement('p');
    lost.className = 'lost';
    lost.setAttribute('data-t', img.getAttribute('data-t-alt'));
    img.removeAttribute('data-t-alt'); img.removeAttribute('loading'); img.alt = '';
    img.addEventListener('error', function () { box.classList.add('failed'); });
    img.addEventListener('load', function () { box.classList.remove('failed'); box.classList.add('ready'); update(); });
    if (over) { box.appendChild(over.cloneNode(true)); box.classList.add('has-over'); }
    box.appendChild(img); box.appendChild(lost);
    return { box: box, img: img };
  });
  story.insertBefore(stage, story.firstChild);
  story.classList.add('live');

  function near(i) {
    var c = chapters[i], l = c && layers[c.getAttribute('data-photo')];
    if (l && !l.getAttribute('src')) l.src = 'assets/photos/' + c.getAttribute('data-photo') + (innerWidth > 700 ? '-1800' : '-800') + '.webp';
  }
  var active = -1, waiting = false, width = innerWidth, place = null;
  function update() {
    waiting = false;
    var h = innerHeight, box = story.getBoundingClientRect(), say = chapters[0].querySelector('.say');
    // A chapter begins when its text has arrived: at the panel under the phone, or near the middle beside it.
    var under = getComputedStyle(say).position === 'sticky', start = under ? h - say.offsetHeight + 1 : h * 0.55, now = 0;
    var tops = chapters.map(function (c, i) { var r = c.getBoundingClientRect(); if (r.top <= start) now = i; return r; });
    // The phone was turned: the page has new heights, so go back to the same place in the same chapter.
    if (width !== innerWidth) {
      width = innerWidth;
      if (place) { scrollTo(0, scrollY + tops[place.i].top + tops[place.i].height * place.p - start); ask(); return; }
    }
    if (box.top > h * 1.5 || box.bottom < -h) { place = null; return; }
    story.style.setProperty('--s', clamp((h * 0.7 - box.top) / (box.height - h * 0.3)).toFixed(4));
    if (now !== active) {
      active = now;
      story.setAttribute('data-active', now);
      chapters.forEach(function (c, i) { c.classList.toggle('on', i === now); });
      if (phone) phone.classList.toggle('away', !screens[now].img);
      screens.forEach(function (s, i) { if (!s) return; s.box.classList.toggle('on', i === now); s.box.classList.toggle('gone', i < now); });
      for (var n in layers) layers[n].classList.toggle('on', n === chapters[now].getAttribute('data-photo'));
      near(now); near(now + 1); near(now - 1);
    }
    var p = clamp((start - tops[now].top) / tops[now].height), shown = screens[now], img = shown && shown.img;
    place = box.top < h / 2 && box.bottom > h / 2 ? { i: now, p: Math.max(0.02, Math.min(0.98, p)) } : null;
    chapters[now].style.setProperty('--p', p.toFixed(4));
    if (shown && !img) shown.box.style.setProperty('--p', p.toFixed(4));
    if (!img) return;
    // A screen taller than the phone's window slides as the visitor scrolls.
    var rest = Math.max(0, img.offsetHeight - glass.offsetHeight);
    img.style.transform = 'translate3d(0,' + (-rest * clamp(p * 1.5 - 0.25)).toFixed(1) + 'px,0)';
  }
  function ask() { if (!waiting) { waiting = true; requestAnimationFrame(update); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.addEventListener('actra:lang', ask);
  // The keyboard can reach a button of a chapter that is not in view yet.
  story.addEventListener('focusin', function (e) {
    var c = e.target.closest('[data-chapter]');
    if (!c || chapters.indexOf(c) === active || !e.target.matches(':focus-visible')) return;
    var r = c.getBoundingClientRect();
    scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2);
  });
  update();
})();
