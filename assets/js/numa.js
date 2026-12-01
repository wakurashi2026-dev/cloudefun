/* 和季づき「沼」案：いま何品目かの帯と、二十四節気（今の季節・次の節気） */
(function () {
  function q(sel) { return document.querySelector(sel); }

  /* ---- 何品目か：六つの食卓を見ているあいだだけ、ヘッダーの下に出す ---- */
  var courses = Array.prototype.slice.call(document.querySelectorAll('.n-course'));
  var bar = q('[data-now]'), bNo = q('[data-now-no]'), bName = q('[data-now-name]'), bCount = q('[data-now-count]');
  var head = q('.n-head'), now = -1, ticking = false;
  function update() {
    ticking = false;
    if (!bar || !courses.length) return;
    var line = (head ? head.offsetHeight : 0) + 48, idx = -1;
    for (var i = 0; i < courses.length; i++) { if (courses[i].getBoundingClientRect().top <= line) idx = i; }
    var last = courses[courses.length - 1].getBoundingClientRect();
    var inside = idx >= 0 && last.bottom > line;
    bar.classList.toggle('is-on', inside);
    if (inside && idx !== now) {
      now = idx;
      var c = courses[idx];
      bNo.textContent = c.getAttribute('data-no');
      bName.textContent = c.getAttribute('data-name');
      bCount.textContent = c.getAttribute('data-count');
    }
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  /* ---- 二十四節気：今の季節の写真だけ明るく、次の節気の日を添える（日付で自動） ---- */
  var S = [[1,6,'小寒',3],[1,20,'大寒',3],[2,4,'立春',0],[2,19,'雨水',0],[3,6,'啓蟄',0],[3,21,'春分',0],[4,5,'清明',0],[4,20,'穀雨',0],[5,6,'立夏',1],[5,21,'小満',1],[6,6,'芒種',1],[6,21,'夏至',1],[7,7,'小暑',1],[7,23,'大暑',1],[8,8,'立秋',2],[8,23,'処暑',2],[9,8,'白露',2],[9,23,'秋分',2],[10,8,'寒露',2],[10,23,'霜降',2],[11,7,'立冬',3],[11,22,'小雪',3],[12,7,'大雪',3],[12,22,'冬至',3]];
  var d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), cur = S[S.length - 1];
  for (var k = 0; k < S.length; k++) { if (md >= S[k][0] * 100 + S[k][1]) cur = S[k]; }
  var nx = S[(S.indexOf(cur) + 1) % S.length];
  var list = q('[data-seasons]');
  if (list) {
    list.classList.add('has-now');
    Array.prototype.forEach.call(list.querySelectorAll('li'), function (li) {
      if (+li.getAttribute('data-s') === cur[3]) {
        li.classList.add('is-now');
        li.querySelector('span').textContent += '・' + cur[2];
      }
    });
  }
  var line2 = q('[data-next-line]'), nd = q('[data-next]');
  if (line2 && nd) { nd.textContent = nx[2] + '（' + nx[0] + '月' + nx[1] + '日）'; line2.hidden = false; }
})();

/* ヘッダーの実際の高さを、STORY の高さに使う */
(function () {
  var head = document.querySelector('.m-head');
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
    next.style.transition = 'none';
    next.style.clipPath = FROM[Math.floor(Math.random() * FROM.length)];
    next.style.setProperty('--z', '1.08');
    next.classList.add('is-in', 'is-on');
    void next.offsetWidth;
    next.style.transition = 'clip-path 1.15s cubic-bezier(.65, 0, .35, 1)';
    next.style.clipPath = 'inset(0 0 0 0)';
    next.style.setProperty('--z', '1');
    setTimeout(function () {
      if (prev) prev.classList.remove('is-on');
      next.classList.remove('is-in'); next.style.clipPath = ''; next.style.transition = '';
      cur = i; busy = false;
    }, 1200);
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
