#!/usr/bin/env python3
"""「価格から比べる」（gallery/index.html の <!--price--> 〜 <!--/price-->）を作り直す。
各 gallery/<しつらえ>/index.html の [data-gift] の JSON（段と価格）から作る。
しつらえの価格や段を直したら、このスクリプトを回す：python3 tools/make-price.py"""
import json, re, html, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SH = [('dashi', '其の一'), ('takujo', '其の二'), ('nabe', '其の三'),
      ('mushiki', '其の四'), ('sushi', '其の五'), ('mukozuke', '其の六')]
BANDS = [('〜15,000円', 0, 15000), ('15,000〜25,000円', 15000, 25000),
         ('25,000〜40,000円', 25000, 40000), ('40,000円〜', 40000, 10**9)]
KEEP = {'大', '小', '特小', '一式'}
e = html.escape


def short(name):
    n = re.sub(r'（.*?）', '', name)
    n = re.sub(r'\s*[①②]', '', n).split()
    return ' '.join([n[0]] + [t for t in n[1:] if t in KEEP])


def items_text(names):
    order, cnt = [], {}
    for x in names:
        if x not in cnt:
            cnt[x] = 0
            order.append(x)
        cnt[x] += 1
    mg = [x for x in order if x.startswith('まがたま千代口 ')]
    out = []
    for x in order:
        if x in mg and len(mg) == 3:
            if x == mg[0]:
                out.append('まがたま千代口（大・小・特小）')
            continue
        out.append(x + ('×%d' % cnt[x] if cnt[x] > 1 else ''))
    return '・'.join(out)


def tiers():
    rows = []
    for s, no in SH:
        h = (ROOT / 'gallery' / s / 'index.html').read_text(encoding='utf-8')
        d = json.loads(re.search(r'data-gift[^>]*>.*?<script type="application/json">(.*?)</script>', h, re.S).group(1))
        t = re.search(r'<h1[^>]*class="gp-title"[^>]*>(.*?)</h1>', h, re.S)
        nm = re.sub(r'<[^>]+>', '', t.group(1)).strip() if t else ''
        for vi, v in enumerate(d['v']):
            for k, _ in enumerate(v['names']):
                its = [x for x in v['items'] if x[2] == 0 or x[2] > k]
                # めおとセットで2個ずつの品が残っていない段は、ひとりのセットと同じなので出さない
                if v['id'] == 'meoto' and not any('①' in x[0] for x in its):
                    continue
                rows.append(dict(s=s, no=no, nm=nm, who=v['id'], vi=vi, k=k, n=sum(8 if '一式' in x[0] else 1 for x in its),  # 「一式」は中身の8点で数える
                                
                                 p=sum(x[1] for x in its), items=[short(x[0]) for x in its]))
    return rows


def block(rows, who):
    out = []
    for lab, lo, hi in BANDS:
        best = {}
        for r in rows:
            if r['who'] == who and lo <= r['p'] < hi and (r['s'] not in best or r['p'] > best[r['s']]['p']):
                best[r['s']] = r
        out.append('<h2 class="pr-band">%s</h2>' % e(lab))
        if not best:
            out.append('<p class="pr-none">この価格帯の、めおとセットはございません。</p>')
            continue
        out.append('<ul class="pr-list">')
        for r in sorted(best.values(), key=lambda r: -r['p']):
            href = '%s/index.html?v=%d&amp;s=%d#product' % (r['s'], r['vi'], r['k'])
            if r['k'] == 0:
                main = e(r['nm']) + ('　めおとセット' if who == 'meoto' else '')
                ref = 'このしつらえを見る'
            else:
                main = e(items_text(r['items']))
                ref = '%s　%s' % (e(r['no']), e(r['nm']))
            out.append('<li><div class="pr-row"><p class="pr-main">%s<span class="pr-n">%d点</span></p>'
                       '<p class="pr-p">%s円<small>（税込）</small></p></div>'
                       '<p class="pr-ref"><a href="%s">%s<span aria-hidden="true"> →</span></a></p></li>'
                       % (main, r['n'], format(r['p'], ','), href, ref))
        out.append('</ul>')
    return '\n'.join(out)


def main():
    rows = tiers()
    body = ('<!--price-->\n'
            '<div class="pr-who" role="group" aria-label="贈る方">'
            '<button type="button" data-who="full" aria-pressed="true">おひとりへ</button>'
            '<button type="button" data-who="meoto" aria-pressed="false">おふたりへ（めおとセット）</button></div>\n'
            '<div class="pr-set" data-who-set="full">\n' + block(rows, 'full') + '\n</div>\n'
            '<div class="pr-set" data-who-set="meoto" hidden>\n' + block(rows, 'meoto') + '\n</div>\n'
            '<!--/price-->')
    p = ROOT / 'gallery' / 'index.html'
    h = p.read_text(encoding='utf-8')
    h, n = re.subn(r'<!--price-->.*?<!--/price-->', lambda m: body, h, flags=re.S)
    if n != 1:
        raise SystemExit('gallery/index.html に <!--price--> がありません')
    p.write_text(h, encoding='utf-8')
    print('gallery/index.html を作り直しました（%d 行）' % len(rows))


if __name__ == '__main__':
    main()
