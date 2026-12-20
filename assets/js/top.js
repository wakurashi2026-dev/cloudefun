/* ヘッダーのナビ：いま読んでいる場所に合わせて、下線が右へ（左へ）動く */
(function () {
  var track = document.querySelector('[data-scrollnav]');
  if (!track) return;
  var head = document.querySelector('.site-head');
  var links = Array.prototype.slice.call(track.querySelectorAll('a[href^="#"]'));
  var bar = track.querySelector('.sn-bar');
  var items = links.map(function (a) { return { a: a, el: document.querySelector(a.getAttribute('href')) }; }).filter(function (i) { return i.el; });
  if (!items.length || !bar) return;
  var current = -2, ticking = false;
  function setHeadH() { document.documentElement.style.setProperty('--head-h', (head.offsetHeight + 4) + 'px'); }
  function place(i) {
    if (i < 0) { bar.style.opacity = '0'; return; }
    var a = items[i].a;
    bar.style.width = a.offsetWidth + 'px';
    bar.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    bar.style.opacity = '1';
    var left = a.offsetLeft - (track.clientWidth - a.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }
  function update() {
    ticking = false;
    var line = head.offsetHeight + window.innerHeight * 0.3;
    var idx = -1;
    for (var n = 0; n < items.length; n++) { if (items[n].el.getBoundingClientRect().top <= line) idx = n; }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = items.length - 1;
    if (idx !== current) {
      current = idx;
      items.forEach(function (it, n) { if (n === idx) it.a.setAttribute('aria-current', 'true'); else it.a.removeAttribute('aria-current'); });
      place(idx);
    }
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { setHeadH(); current = -2; update(); });
  setHeadH();
  update();
})();

/* 二十四節気：いまの季節の写真に、節気の名前を小さく添える（日付で自動） */
(function () {
  var S = [[1,6,'小寒',3],[1,20,'大寒',3],[2,4,'立春',0],[2,19,'雨水',0],[3,6,'啓蟄',0],[3,21,'春分',0],[4,5,'清明',0],[4,20,'穀雨',0],[5,6,'立夏',1],[5,21,'小満',1],[6,6,'芒種',1],[6,21,'夏至',1],[7,7,'小暑',1],[7,23,'大暑',1],[8,8,'立秋',2],[8,23,'処暑',2],[9,8,'白露',2],[9,23,'秋分',2],[10,8,'寒露',2],[10,23,'霜降',2],[11,7,'立冬',3],[11,22,'小雪',3],[12,7,'大雪',3],[12,22,'冬至',3]];
  var d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), cur = S[S.length - 1];
  for (var i = 0; i < S.length; i++) { if (md >= S[i][0] * 100 + S[i][1]) cur = S[i]; }
  var NX = S[(S.indexOf(cur) + 1) % S.length];  /* 次の節気（小雪の次は大雪） */
  var nx = document.querySelector('[data-sb-next]'), nn = document.querySelector('[data-sb-next-name]');
  if (nx && nn) { nn.textContent = NX[2] + '（' + NX[0] + '月' + NX[1] + '日）'; nx.hidden = false; }
  var tiles = document.querySelectorAll('[data-seasons] .sb-tile'), t = tiles[cur[3]];
  if (!t) return;
  var s = document.createElement('span'); s.className = 'sb-sekki'; s.textContent = cur[2];
  t.appendChild(s);
  t.classList.add('is-now'); t.closest('[data-seasons]').classList.add('has-now');
  t.setAttribute('aria-label', t.getAttribute('aria-label') + '　いまの二十四節気：' + cur[2]);
})();

(function () {
})();

/* トップ写真：自動で入れ替え＋点を押しても切り替え */
(function () {
  var box = document.querySelector('[data-tp]');
  if (!box) return;
  var imgs = box.querySelectorAll('.tp-img'), dots = box.querySelectorAll('.tp-dot');
  if (imgs.length < 2) return;
  var cur = 0, timer = null, WAIT = 6000;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(i) {
    cur = (i + imgs.length) % imgs.length;
    for (var k = 0; k < imgs.length; k++) {
      imgs[k].classList.toggle('is-off', k !== cur);
      if (dots[k]) dots[k].setAttribute('aria-pressed', k === cur ? 'true' : 'false');
    }
  }
  function start() { if (still) return; stop(); timer = setInterval(function () { show(cur + 1); }, WAIT); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  for (var d = 0; d < dots.length; d++) {
    (function (i) { dots[i].addEventListener('click', function () { show(i); start(); }); })(d);
  }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  imgs[1].loading = 'eager';
  start();
})();

/* ヘッダーの実際の高さを、STORY の高さに使う */
(function () {
  var head = document.querySelector('.site-head');
  function setH() { if (head) document.documentElement.style.setProperty('--m-head-h', head.offsetHeight + 'px'); }
  setH(); addEventListener('resize', setH);
})();

/* STORY：1画面のスライド。章は順番を決めずに（同じ章が続かないように）切り替わり、
   次の写真は上下左右のどれかから、するりと現れる。目次の線がのびきったら次へ。
   止めるボタン・写真に触れている間・ほかを見ている間は止まる。動きを減らす設定では自動で切り替えない。 */
(function () {
  var stage = document.querySelector('[data-st]');
  if (!stage) return;
  var root = stage.closest('.st');
  var slides = [].slice.call(stage.querySelectorAll('.st-slide'));
  var btns = [].slice.call(root.querySelectorAll('.st-idx button'));
  var pause = root.querySelector('.st-pause');
  var n = slides.length, cur = -1, busy = false, bag = [];
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FROM = ['inset(100% 0 0 0)', 'inset(0 0 100% 0)', 'inset(0 0 0 100%)', 'inset(0 100% 0 0)'];
  function pick() {
    if (!bag.length) { bag = slides.map(function (_, i) { return i; }).filter(function (i) { return i !== cur; }); }
    return bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
  }
  function mark(i) {
    btns.forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    var line = btns[i] && btns[i].querySelector('.st-line i');
    if (line) { line.style.animation = 'none'; void line.offsetWidth; line.style.animation = ''; }
  }
  function show(i, instant) {
    if (i === cur || busy) return;
    var prev = slides[cur], next = slides[i];
    bag = bag.filter(function (k) { return k !== i; });
    mark(i);
    if (instant || still || !prev) {
      if (prev) prev.classList.remove('is-on');
      next.classList.add('is-on'); cur = i; return;
    }
    busy = true;
    var INK = document.documentElement.classList.contains('fx-ink');
    next.style.transition = 'none';
    if (INK) {
      next.style.setProperty('--ix', (25 + Math.random() * 50) + '%'); next.style.setProperty('--iy', (30 + Math.random() * 40) + '%');
      next.style.setProperty('--bleed', '0%'); next.classList.add('fx-inking');
    } else next.style.clipPath = FROM[Math.floor(Math.random() * FROM.length)];
    next.style.setProperty('--z', '1.08');
    next.classList.add('is-in', 'is-on');
    void next.offsetWidth;
    if (INK) { next.style.transition = '--bleed 1.6s cubic-bezier(.45, 0, .2, 1)'; next.style.setProperty('--bleed', '160%'); }
    else { next.style.transition = 'clip-path 1.15s cubic-bezier(.65, 0, .35, 1)'; next.style.clipPath = 'inset(0 0 0 0)'; }
    next.style.setProperty('--z', '1');
    setTimeout(function () {
      if (prev) prev.classList.remove('is-on');
      next.classList.remove('is-in', 'fx-inking'); next.style.clipPath = ''; next.style.transition = ''; next.style.removeProperty('--bleed');
      cur = i; busy = false;
    }, INK ? 1650 : 1200);
  }
  btns.forEach(function (b, k) { b.addEventListener('click', function () { show(k); }); });
  // 線がのびきったら次へ（止まっている間は線も止まる）
  btns.forEach(function (b) { b.querySelector('.st-line i').addEventListener('animationend', function () { if (!root.classList.contains('is-hold')) show(pick()); }); });
  var held = { btn: false, hover: false, focus: false, away: false, off: true };
  function sync() { root.classList.toggle('is-hold', held.btn || held.hover || held.focus || held.away || held.off); }
  if (!still) {
    root.classList.add('is-auto');
    pause.addEventListener('click', function () { held.btn = !held.btn; pause.setAttribute('aria-pressed', held.btn ? 'true' : 'false'); pause.setAttribute('aria-label', held.btn ? '自動で切り替える' : '自動で切り替えるのを止める'); sync(); });
    stage.addEventListener('mouseenter', function () { held.hover = true; sync(); });
    stage.addEventListener('mouseleave', function () { held.hover = false; sync(); });
    root.addEventListener('focusin', function () { held.focus = true; sync(); });
    root.addEventListener('focusout', function () { held.focus = false; sync(); });
    document.addEventListener('visibilitychange', function () { held.away = document.hidden; sync(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { held.off = !es[0].isIntersecting; sync(); }, { threshold: 0.4 }).observe(stage);
    else held.off = false;
  } else { pause.hidden = true; }
  sync();
  show(Math.floor(Math.random() * n), true);   // はじめの章も、毎回ちがう
})();

/* いまの季づき：入口の帯に、いまの二十四節気と季節の写真、次の節気の日（日付で自動） */
(function () {
  var box = document.querySelector('[data-kz]'); if (!box) return;
  var S = [[1,6,'小寒',3],[1,20,'大寒',3],[2,4,'立春',0],[2,19,'雨水',0],[3,6,'啓蟄',0],[3,21,'春分',0],[4,5,'清明',0],[4,20,'穀雨',0],[5,6,'立夏',1],[5,21,'小満',1],[6,6,'芒種',1],[6,21,'夏至',1],[7,7,'小暑',1],[7,23,'大暑',1],[8,8,'立秋',2],[8,23,'処暑',2],[9,8,'白露',2],[9,23,'秋分',2],[10,8,'寒露',2],[10,23,'霜降',2],[11,7,'立冬',3],[11,22,'小雪',3],[12,7,'大雪',3],[12,22,'冬至',3]];
  var IMG = ['sb-spring', 'sb-summer', 'sb-autumn', 'sb-winter'];
  var d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), cur = S[S.length - 1];
  for (var i = 0; i < S.length; i++) { if (md >= S[i][0] * 100 + S[i][1]) cur = S[i]; }
  var nx = S[(S.indexOf(cur) + 1) % S.length];
  var SEASON = ['春', '夏', '秋', '冬'];
  var txt = box.querySelector('[data-kz-t]'), img = box.querySelector('[data-kz-img]');
  if (txt) txt.textContent = '今は' + SEASON[cur[3]] + '、' + cur[2] + '\u3000' + nx[0] + '月' + nx[1] + '日から' + nx[2];
  if (img) img.src = 'assets/img/' + IMG[cur[3]] + '-640.webp';
})();

/* 右の SHOP の札：トップでは GALLERY まで進んでから出す（入口では出さない） */
(function () {
  var fab = document.querySelector('.story-fab[data-fab-after]');
  var target = fab && document.getElementById(fab.getAttribute('data-fab-after'));
  if (!fab || !target) return;
  var shown = null;
  function update() {
    var on = target.getBoundingClientRect().top < window.innerHeight * 0.8;
    if (on === shown) return;
    shown = on;
    fab.classList.toggle('is-off', !on);
    if (on) { fab.removeAttribute('tabindex'); fab.removeAttribute('aria-hidden'); }
    else { fab.setAttribute('tabindex', '-1'); fab.setAttribute('aria-hidden', 'true'); }
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

/* 動きのサンプル：入口の割り付け／写真が開く／見出しの線／季節の気配（動きを減らす設定では動かさない） */
(function () {
  var d = document.documentElement, rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.classList.add('fx-js', 'fx-ink');
  try { sessionStorage.setItem('fx-intro', '1'); } catch (e) {}
  var vt = document.querySelector('.cx-vt');
  if (vt && d.classList.contains('fx-intro')) {
    var t = vt.textContent; vt.textContent = '';
    Array.prototype.forEach.call(t, function (ch, i) { var s = document.createElement('span'); s.className = 'fx-ch'; s.style.setProperty('--i', i); s.textContent = ch; vt.appendChild(s); });
    vt.setAttribute('aria-label', t); vt.classList.add('fx-split');
  }
  var els = document.querySelectorAll('.prod-img, .sec-head');
  if (rm || !('IntersectionObserver' in window)) { Array.prototype.forEach.call(els, function (e) { e.classList.add('is-open'); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-open'); io.unobserve(e.target); } }); }, { threshold: 0.25 });
    Array.prototype.forEach.call(els, function (e) { io.observe(e); });
  }
  // 季節の気配：冬は雪、春は花びら（数は少なく、ゆっくり）
  var box = document.querySelector('.cx'); if (!box || rm) return;
  var m = new Date().getMonth() + 1, kind = (m === 12 || m <= 2) ? 'snow' : (m <= 5 ? 'petal' : null);
  if (!kind) return;
  var cv = document.createElement('canvas'); cv.className = 'fx-air'; cv.setAttribute('aria-hidden', 'true'); box.appendChild(cv);
  var cx = cv.getContext('2d'), W, H, dpr = Math.min(2, window.devicePixelRatio || 1), P = [], on = true;
  function size() { W = box.clientWidth; H = box.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  size(); window.addEventListener('resize', size);
  for (var i = 0; i < 16; i++) P.push({ x: Math.random() * W, y: Math.random() * H, r: 1.2 + Math.random() * 2, v: 0.18 + Math.random() * 0.3, a: Math.random() * 6.3, w: 0.3 + Math.random() * 0.5 });
  new IntersectionObserver(function (es) { on = es[0].isIntersecting; }).observe(box);
  (function tick() {
    if (on) {
      cx.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.y += p.v; p.a += 0.01; p.x += Math.sin(p.a) * p.w * 0.4;
        if (p.y > H + 6) { p.y = -6; p.x = Math.random() * W; }
        cx.beginPath();
        if (kind === 'snow') { cx.fillStyle = 'rgba(176, 186, 200, 0.55)'; cx.arc(p.x, p.y, p.r, 0, 6.3); }
        else { cx.fillStyle = 'rgba(214, 160, 170, 0.5)'; cx.ellipse(p.x, p.y, p.r * 1.6, p.r, p.a, 0, 6.3); }
        cx.fill();
      });
    }
    requestAnimationFrame(tick);
  })();
})();

/* PC：ギャラリーの写真を押したら、そのしつらえの「商品のご紹介」へ（スマホは一覧全体がリンク） */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('.prod:not(.prod--tan)'), function (pr) {
    var img = pr.querySelector('.prod-img'), hit = pr.querySelector('.prod-hit');
    if (!img || !hit) return;
    img.addEventListener('click', function (e) {
      if (window.matchMedia('(max-width: 759px)').matches) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey) { window.open(hit.href, '_blank'); return; }
      location.href = hit.href;
    });
  });
})();
