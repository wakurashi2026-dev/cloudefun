/* 商品のご紹介：写真のしつらえ／めおとセットから、1つずつ外した形と価格を見せる。
   データは各ページの [data-gift] の中の JSON。外した品は写真の上を黒い網掛けにし、2個の品には「×2」を付ける。 */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  /* 点数：「一式」は中身の8点で数える */
  function pts(x) { return x[0].indexOf('一式') >= 0 ? 8 : 1; }
  function yen(n) { return n.toLocaleString('ja-JP'); }
  function init(root) {
    var D, pimg = document.querySelector('.pk-media > img');
    try { D = JSON.parse(root.querySelector('script').textContent); } catch (e) { return; }
    root.innerHTML = '<p class="gp-label gf-cap">SET</p><h3 class="gf-h">セットを選ぶ</h3><div class="gf-grid"><figure class="gf-fig"><img src="' + (pimg ? pimg.getAttribute('src') : '') + '" alt="しつらえの写真" width="1440" height="960"><svg class="gf-svg" viewBox="0 0 960 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><pattern id="gf-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="rgba(248,248,247,.62)"/><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(27,49,89,.55)" stroke-width="1.2"/></pattern></defs><g class="gf-mesh"></g></svg></figure><div class="gf-ui"></div></div>';
    root.insertAdjacentHTML('afterend', '<div class="gf-cap2"><p class="gp-label gf-cap">ITEMS</p><h3 class="gf-h">うつわを見る</h3></div>');
    var ui = root.querySelector('.gf-ui'), svg = root.querySelector('.gf-svg'), layer = svg.querySelector('.gf-mesh');
    var vi = 0, step = 0, all = false;
    /* 「価格から比べる」から来たとき：?v=セットの番号&s=段の番号 の段を押した状態で開く */
    var q = location.search.match(/[?&]v=(\d+)&s=(\d+)/);
    if (q && D.v[+q[1]] && D.v[+q[1]].names[+q[2]] !== undefined) {
      vi = +q[1]; step = +q[2];
      var kp = D.v[vi].keep; if (kp && kp.indexOf(step) < 0) all = true;
    }
    function ells(list) {
      var out = [];
      list.forEach(function (i) {
        document.querySelectorAll('.pk-r[data-i="' + i + '"]').forEach(function (e) {
          out.push([+e.getAttribute('cx'), +e.getAttribute('cy'), +e.getAttribute('rx'), +e.getAttribute('ry')]);
        });
      });
      return out;
    }
    function price(v, st) {
      return v.items.reduce(function (t, x) { return t + ((x[2] > 0 && x[2] <= st) ? 0 : x[1]); }, 0);
    }
    function paint(v) {
      var cnt = {}; v.items.forEach(function (x) { if (!(x[2] > 0 && x[2] <= step)) cnt[x[3]] = (cnt[x[3]] || 0) + 1; });
      var m = '', b = '';
      D.g.forEach(function (list, gi) {
        var es = ells(list), c = cnt[gi] || 0;
        if (c === 0) es.forEach(function (e) { m += '<ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="' + e[2] + '" ry="' + e[3] + '" fill="url(#gf-h)" stroke="#1B3159" stroke-width="1.5" stroke-dasharray="5 4"/>'; });
        else if (c > 1 && es.length) {
          es.sort(function (a, z) { return z[2] * z[3] - a[2] * a[3]; });
          var e = es[0], bx = e[0] + e[2] * 0.55, by = e[1] - e[3] * 0.75;
          b += '<circle cx="' + bx + '" cy="' + by + '" r="24" fill="#8A5536" stroke="#fff" stroke-width="3"/><text x="' + bx + '" y="' + (by + 8) + '" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">×' + c + '</text>';
        }
      });
      (v.ex || []).forEach(function (i) { ells([i]).forEach(function (e) { m += '<ellipse cx="' + e[0] + '" cy="' + e[1] + '" rx="' + e[2] + '" ry="' + e[3] + '" fill="url(#gf-h)" stroke="#1B3159" stroke-width="1.5" stroke-dasharray="5 4"/>'; }); });
      layer.innerHTML = m + b;
    }
    function draw() {
      var v = D.v[vi], h = '';
      h += '<div class="gf-cards">';
      D.v.forEach(function (x, i) {
        h += '<button type="button" class="gf-card" data-v="' + i + '" aria-pressed="' + (i === vi) + '"><small>' + esc(x.label) + '</small><b>' + yen(price(x, 0)) + '円<i>（税込）</i></b></button>';
      });
      h += '</div>';
      h += '<p class="gf-l">ここから引く';
      if (v.keep) h += '<button type="button" class="gf-tg" data-tg>' + (all ? '3段に絞る' : 'すべての段を見る') + '</button>';
      h += '</p><div class="gf-steps' + (v.names.length > 4 && !v.keep ? ' gf-steps--many' : '') + '">';
      v.names.forEach(function (n, i) {
        if (!all && v.keep && v.keep.indexOf(i) < 0) return;
        h += '<button type="button" class="gf-step" data-s="' + i + '" aria-pressed="' + (i === step) + '"><span>' + esc(n) + '</span><small>' + v.items.reduce(function (t, x) { return t + ((x[2] > 0 && x[2] <= i) ? 0 : pts(x)); }, 0) + '点　' + yen(price(v, i)) + '円</small></button>';
      });
      h += '</div>';
      /* 買うリンク：段ごとに v.urls[段の番号] で差し替える。なければ D.shop（いまはショップのトップ） */
      var href = (v.urls && v.urls[step]) || D.shop || 'https://jihyoue.base.shop/';
      h += '<div class="gf-buyrow"><p class="gf-tot" aria-live="polite"><b>' + yen(price(v, step)) + '円</b><small>（税込）</small></p><a class="gf-buy" href="' + esc(href) + '" target="_blank" rel="noopener">選んだこれを買う<span aria-hidden="true"> ↗</span></a></div>';
      h += '<details class="gf-det"><summary>中身を見る</summary><ul class="gf-list">';
      v.items.forEach(function (x) {
        var off = x[2] > 0 && x[2] <= step;
        h += '<li' + (off ? ' class="off"' : '') + '><span>' + esc(x[0]) + '</span><span class="p">' + yen(x[1]) + '円</span></li>';
      });
      h += '</ul></details>';
      h += '<p class="gf-note">引いた品は、写真の上で網掛けになります。' + (D.v.length > 1 ? 'めおとセットは、2個ずつの品に「×2」が付きます。' : '') + (D.warn ? esc(D.warn) : '') + '</p>';
      var prev = ui.querySelector('.gf-steps'), sl = prev ? prev.scrollLeft : 0;
      ui.innerHTML = h;
      var sb = ui.querySelector('.gf-steps');
      if (sb) {
        sb.scrollLeft = sl;
        var on = sb.querySelector('[aria-pressed="true"]');
        if (on && sb.scrollWidth > sb.clientWidth) {
          var l = on.offsetLeft - sb.offsetLeft, r = l + on.offsetWidth;
          if (l < sb.scrollLeft) sb.scrollLeft = l - 8;
          else if (r > sb.scrollLeft + sb.clientWidth) sb.scrollLeft = r - sb.clientWidth + 8;
        }
      }
      paint(v);
    }
    ui.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-v')) { vi = +t.getAttribute('data-v'); step = 0; }
      else if (t.hasAttribute('data-s')) { step = +t.getAttribute('data-s'); }
      else if (t.hasAttribute('data-tg')) { all = !all; var k = D.v[vi].keep; if (!all && k && k.indexOf(step) < 0) step = 0; }
      else return;
      draw();
    });
    draw();
  }
  document.querySelectorAll('[data-gift]').forEach(init);
})();
