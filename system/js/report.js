/* ڕاپۆرتی کارمەندەکان، تەنیا بۆ خاوەن: لە ڕۆژ، هەفتە، مانگ، 3 مانگ، 6 مانگ و ساڵدا چەند گرتن و وێنە و فرۆش هەبووە، و هەر کارمەندێک چەندی هەبووە، لە زۆرترینەوە بۆ کەمترین */
'use strict';
(() => {
const D = KS.D, UI = KS.ui, V = KS.views, K = V.lionKit, get = id => KS.db.get(id);
const NOW = () => ({ day: _t('ئەمڕۆ'), week: _t('ئەم هەفتەیە'), month: _t('ئەم مانگە'), quarter: _t('ئەم 3 مانگە'), half: _t('ئەم 6 مانگە'), year: _t('ئەمساڵ') });

/* گرتنی هاوبەش لە کۆی ستۆدیۆدا یەک جار دەژمێردرێت، بەڵام بۆ هەردوو کارمەندەکە */
const data = (a, z) => {
  const P = new Map(), shoots = new Set(), row = id => P.get(id) || P.set(id, { id, shoot: 0, pic: 0, sale: 0, R: [] }).get(id), t = D.today();
  for (let d = a; d <= z && d <= t; d = D.add(d, 1)) KS.eventsOn(d).forEach(e => { if (!K.begun(e, d) || shoots.has(e.r.id)) return; shoots.add(e.r.id); e.who.filter(K.staff).forEach(w => row(w).shoot++); });
  K.sold(a, z).forEach((R, w) => { const p = row(w); p.R = R; p.sale = R.length; p.pic = K.prints(R); });
  const S = K.allSales(a, z), named = new Set([...P.values()].flatMap(p => p.R));
  return { L: [...P.values()].map(p => ({ ...p, n: KS.title(get(p.id)), bag: KS.bag(p.R, KS.saleTotal) })), loose: S.filter(s => !named.has(s)).length, total: { shoot: shoots.size, pic: K.prints(S), sale: S.length, bag: KS.bag(S, KS.saleTotal) } };
};

const COLS = () => [['shoot', _t('گرتن')], ['pic', _t('وێنە')], ['sale', _t('فرۆش')], ['money', _t('بڕی فرۆش')]];
V.teamReport = (per = 'day', d = D.today(), by = 'shoot') => {
  if (!KS.can('sum')) return;
  const box = h('div.trep');
  const draw = () => {
    const [a, z] = K.range(per, d), t = D.today(), x = data(a, z), val = p => by === 'money' ? +p.bag : p[by];
    const L = x.L.sort((p, q) => val(q) - val(p) || q.shoot - p.shoot || q.pic - p.pic || p.n.localeCompare(q.n)), max = Math.max(1, ...L.map(val));
    const label = a <= t && z >= t ? NOW()[per] : K.PL()[per], when = per === 'day' ? D.fmt(a, 1) : D.fmt(a) + ' - ' + D.fmt(z);
    const go = x => { d = x; draw(); };
    const table = () => h('table.lntb.trt', h('thead', h('tr', h('th'), h('th', _t('کارمەند')), COLS().map(([k, l]) => h('th', h('button', { type: 'button', 'aria-pressed': String(by === k), onclick: () => { by = k; draw(); } }, l + (by === k ? ' ▼' : '')))))),
      h('tbody', L.map((p, i) => h('tr', { class: i === 0 && val(p) > 0 ? 'top' : '' }, h('td', val(p) > 0 && ['🥇', '🥈', '🥉'][i] || KS.num(i + 1)), h('td', { dir: 'auto' }, h('b', p.n), h('span.trbar', h('i', { style: { width: Math.round(val(p) / max * 100) + '%' } }))), h('td', KS.num(p.shoot)), h('td', KS.num(p.pic)), h('td', KS.num(p.sale)), h('td', p.sale ? KS.money(p.bag) : '—')))));
    const print = () => UI.print(_t('ڕاپۆرتی کارمەندەکان'), [h('h2', _t('ڕاپۆرتی کارمەندەکان') + ' · ' + when), h('p', COLS().map(([k, l]) => l + ': ' + (k === 'money' ? KS.money(x.total.bag) : KS.num(x.total[k]))).join('   |   ')), table()], '@page{size:A4 portrait;margin:12mm}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:5px;text-align:start}th button{border:0;background:none;font:inherit;font-weight:700}.trbar{display:none}');
    box.replaceChildren(
      h('div.chtabs', K.pers().map(p => h('button', { type: 'button', 'aria-pressed': String(p === per), onclick: () => { per = p; d = t; draw(); } }, K.PL()[p]))),
      h('div.lnd', UI.ib('prev', _t('پێشوو'), () => go(D.add(a, -1))), h('span', h('b', label), ' · ', when), UI.ib('next', _t('دواتر'), () => go(D.add(z, 1)), z < t ? '' : 'nil')),
      h('div.trtot', COLS().map(([k, l]) => h('div', { class: 't-' + k }, h('strong', k === 'money' ? KS.money(x.total.bag) : KS.num(x.total[k])), h('span', l)))),
      L.length ? h('div.lntw', table()) : UI.empty(_t('هێشتا هیچ تۆمارێک نییە.')),
      x.loose > 0 && h('p.mute', _t`${KS.num(x.loose)} فرۆش فۆتۆگرافی بۆ دیاری نەکراوە، تەنیا لە کۆی گشتیدایە.`),
      h('p.mute', _t('گرتنی هاوبەش بۆ هەردوو کارمەندەکە دەژمێردرێت، بەڵام لە کۆی گشتیدا یەک جار. وێنە و فرۆش بۆ ڕۆژی گرتنەکە حسابن.')),
      h('div.trbt', UI.btn(_t('چاپکردن'), print, '', 'print')));
  };
  draw(); return UI.modal(_t('ڕاپۆرتی کارمەندەکان'), box, null, { cls: 'lg' });
};
const btn = () => h('button.btn.trbtn', { type: 'button', onclick: () => V.teamReport() }, '📊 ' + _t('ڕاپۆرتی کارمەندەکان'));
const home = V.lionHome; V.lionHome = () => { const a = home(); if (!KS.can('sum')) return a; return a ? h('div.champwrap', btn(), a) : h('div.champwrap', btn()); };
})();
