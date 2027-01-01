/* ڕاپۆرتی کارمەندەکان، تەنیا بۆ خاوەن: لە ڕۆژ، هەفتە، مانگ، 3 مانگ، 6 مانگ و ساڵدا چەند گرتن و وێنە و فرۆش هەبووە، و هەر کارمەندێک چەندی هەبووە، لە زۆرترینەوە بۆ کەمترین */
'use strict';
(() => {
const D = KS.D, UI = KS.ui, V = KS.views, K = V.lionKit, get = id => KS.db.get(id);
const NOW = () => ({ day: _t('ئەمڕۆ'), week: _t('ئەم هەفتەیە'), month: _t('ئەم مانگە'), quarter: _t('ئەم 3 مانگە'), half: _t('ئەم 6 مانگە'), year: _t('ئەمساڵ') });

/* گرتنی هاوبەش لە کۆی ستۆدیۆدا یەک جار دەژمێردرێت، بەڵام بۆ هەردوو کارمەندەکە */
const phsOf = s => { const h = K.job(s), L = h ? KS.phs(h) : []; return (L.length ? L : KS.phs(s)).filter(K.staff); };
const data = (a, z) => {
  const P = new Map(), shoots = new Set(), row = id => P.get(id) || P.set(id, { id, shoot: 0, pic: 0, sale: 0, got: [] }).get(id), t = D.today();
  for (let d = a; d <= z && d <= t; d = D.add(d, 1)) KS.eventsOn(d).forEach(e => { if (!K.begun(e, d) || shoots.has(e.r.id)) return; shoots.add(e.r.id); e.who.filter(K.staff).forEach(w => row(w).shoot++); });
  K.sold(a, z).forEach((R, w) => { const p = row(w); p.sale = R.length; p.pic = K.prints(R); });
  const S = K.allSales(a, z), named = new Set([...K.sold(a, z).values()].flat());
  /* پارەکە بۆ ڕۆژی پارەدانەکە، و دەدرێتە فۆتۆگرافی ئەو فرۆشە، ئەگەر فرۆشەکە کۆنتریش بێت */
  const m = money(a, z), lost = []; m.inn.forEach(p => { const x = get(p.sale), W = x && !x.del ? phsOf(x) : []; W.forEach(w => row(w).got.push(p)); if (!W.length) lost.push(p); });
  return { m, lost, L: [...P.values()].map(p => ({ ...p, n: KS.title(get(p.id)), bag: m.bag(p.got) })), loose: S.filter(s => !named.has(s)).length, total: { shoot: shoots.size, pic: K.prints(S), sale: S.length } };
};

/* پارەی ڕاستەقینەی وەرگیراو و دراو بەپێی بەرواری پارەدان، نەک بەرواری فرۆش. کریدیت پارە نییە */
const money = (a, z) => { const P = KS.db.all('payment').filter(p => p.method !== 'credit' && p.date >= a && p.date <= z).sort((x, y) => (y.date + (y.time || '')).localeCompare(x.date + (x.time || ''))); const inn = P.filter(p => p.dir !== 'out'), out = P.filter(p => p.dir === 'out'), bag = L => KS.bag(L, p => +p.amount || 0); return { P, inn, out, got: bag(inn), gave: bag(out), bag }; };
const METHOD = m => (KS.METHODS.find(x => x[0] === m) || [])[1] || m || '—';
const payBox = (m, per, a, z) => { if (!m.P.length) return h('section.trpay', h('h3', _t('پارەدانەکان')), h('p.mute', _t('هیچ پارەیەک وەرنەگیراوە.')));
  const by = new Map(); m.inn.forEach(p => (by.get(p.method) || by.set(p.method, []).get(p.method)).push(p));
  const chips = h('div.trchips', [...by].map(([k, L]) => h('span', METHOD(k) + ': ', h('b', KS.money(m.bag(L))))), m.out.length > 0 && h('span.out', _t('پارەی دراو') + ': ', h('b', KS.money(m.gave))));
  let table;
  if (per === 'day' || per === 'week') table = h('table.lntb.trt', h('thead', h('tr', h('th', _t('کات')), h('th', _t('ناو')), h('th.mth', _t('شێواز')), h('th', _t('بڕ')))), h('tbody', m.P.map(p => { const s = get(p.sale), old = s && (s.date || s.invDate), out = p.dir === 'out';
    return h('tr', { class: out ? 'out' : '' }, h('td', (per === 'week' ? D.fmt(p.date) + ' ' : '') + (p.time ? D.time(p.time) : '')), h('td', { dir: 'auto' }, h('a', { href: '#payment-' + p.id }, KS.payWho(p) || _t('بێ ناو')), old && old < p.date && h('small', _t`فرۆشی ${D.fmt(old)}`), (out || p.method !== 'cash') && h('small.mthm', METHOD(p.method) + (out ? ' · ' + _t('دراو') : ''))), h('td.mth', METHOD(p.method) + (out ? ' · ' + _t('دراو') : '')), h('td', (out ? '− ' : '') + KS.money(m.bag([p])))); })));
  else { const len = per === 'month' ? 10 : 7, G = new Map(); m.inn.forEach(p => { const k = p.date.slice(0, len); (G.get(k) || G.set(k, []).get(k)).push(p); }); table = h('table.lntb.trt', h('thead', h('tr', h('th', len === 10 ? _t('ڕۆژ') : _t('مانگ')), h('th', _t('پارەدان')), h('th', _t('بڕ')))), h('tbody', [...G].map(([k, L]) => h('tr', h('td', len === 10 ? D.fmt(k) : D.months[+k.slice(5, 7) - 1] + ' ' + KS.dig(k.slice(0, 4))), h('td', KS.num(L.length)), h('td', KS.money(m.bag(L))))))); }
  return h('section.trpay', h('h3', _t('پارەدانەکان')), chips, h('div.lntw', table)); };

const COLS = () => [['shoot', _t('گرتن')], ['pic', _t('وێنە')], ['sale', _t('فرۆش')], ['money', _t('پارەی وەرگیراو')]];
V.teamReport = (per = 'day', d = D.today(), by = 'shoot') => {
  if (!KS.can('sum')) return;
  const box = h('div.trep');
  const draw = () => {
    const [a, z] = K.range(per, d), t = D.today(), x = data(a, z), m = x.m, val = p => by === 'money' ? +p.bag : p[by];
    const L = x.L.sort((p, q) => val(q) - val(p) || q.shoot - p.shoot || q.pic - p.pic || p.n.localeCompare(q.n)), max = Math.max(1, ...L.map(val));
    const label = a <= t && z >= t ? NOW()[per] : K.PL()[per], when = per === 'day' ? D.fmt(a, 1) : D.fmt(a) + ' - ' + D.fmt(z);
    const go = x => { d = x; draw(); };
    const table = () => h('table.lntb.trt', h('thead', h('tr', h('th'), h('th', _t('کارمەند')), COLS().map(([k, l]) => h('th', h('button', { type: 'button', 'aria-pressed': String(by === k), onclick: () => { by = k; draw(); } }, l + (by === k ? ' ▼' : '')))))),
      h('tbody', L.map((p, i) => h('tr', { class: i === 0 && val(p) > 0 ? 'top' : '' }, h('td', val(p) > 0 && ['🥇', '🥈', '🥉'][i] || KS.num(i + 1)), h('td', { dir: 'auto' }, h('b', p.n), h('span.trbar', h('i', { style: { width: Math.round(val(p) / max * 100) + '%' } }))), h('td', KS.num(p.shoot)), h('td', KS.num(p.pic)), h('td', KS.num(p.sale)), h('td', p.got.length ? KS.money(p.bag) : '—')))));
    const print = () => UI.print(_t('ڕاپۆرتی کارمەندەکان'), [h('h2', _t('ڕاپۆرتی کارمەندەکان') + ' · ' + when), h('p', COLS().map(([k, l]) => l + ': ' + (k === 'money' ? KS.money(m.got) : KS.num(x.total[k]))).join('   |   ')), table(), payBox(m, per, a, z)], '@page{size:A4 portrait;margin:12mm}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:5px;text-align:start}th button{border:0;background:none;font:inherit;font-weight:700}.trbar{display:none}');
    box.replaceChildren(
      h('div.chtabs', K.pers().map(p => h('button', { type: 'button', 'aria-pressed': String(p === per), onclick: () => { per = p; d = t; draw(); } }, K.PL()[p]))),
      h('div.lnd', UI.ib('prev', _t('پێشوو'), () => go(D.add(a, -1))), h('span', h('b', label), ' · ', when), UI.ib('next', _t('دواتر'), () => go(D.add(z, 1)), z < t ? '' : 'nil')),
      h('div.trtot', h('div.t-got', h('strong', KS.money(m.got)), h('span', _t('پارەی وەرگیراو') + ' · ' + KS.num(m.inn.length))), COLS().filter(c => c[0] !== 'money').map(([k, l]) => h('div', { class: 't-' + k }, h('strong', KS.num(x.total[k])), h('span', l)))),
      h('h3', _t('کارمەندەکان')),
      L.length ? h('div.lntw', table()) : UI.empty(_t('هێشتا هیچ تۆمارێک نییە.')),
      x.loose > 0 && h('p.mute', _t`${KS.num(x.loose)} فرۆش فۆتۆگرافی بۆ دیاری نەکراوە، تەنیا لە کۆی گشتیدایە.`),
      x.lost.length > 0 && h('p.mute', _t`${KS.money(m.bag(x.lost))} پارەی وەرگیراو هی هیچ فۆتۆگرافێک نییە، تەنیا لە کۆی گشتیدایە.`),
      h('p.mute', _t('گرتنی هاوبەش بۆ هەردوو کارمەندەکە دەژمێردرێت، بەڵام لە کۆی گشتیدا یەک جار. وێنە و فرۆش بۆ ڕۆژی گرتنەکە حسابن، پارەش بۆ ڕۆژی وەرگرتنەکەی.')),
      payBox(m, per, a, z),
      h('div.trbt', UI.btn(_t('چاپکردن'), print, '', 'print')));
  };
  draw(); return UI.modal(_t('ڕاپۆرتی کارمەندەکان'), box, null, { cls: 'lg trm' });
};
const btn = () => h('button.btn.trbtn', { type: 'button', onclick: () => V.teamReport() }, '📊 ' + _t('ڕاپۆرتی کارمەندەکان'));
const home = V.lionHome; V.lionHome = () => { const a = home(); if (!KS.can('sum')) return a; return a ? h('div.champwrap', btn(), a) : h('div.champwrap', btn()); };
})();
