/* ملیۆنێری ڕۆژ: ئەو ئەکاونتەی زۆرترین گرتن و فرۆشی داخڵ کردووە (کڕیار تەنیا بۆ یەکلاکردنەوەی یەکسانییە). هیچ بڕە پارەیەک پیشان نادرێت.
   کێ داخڵی کردووە لە خانەی by ی تۆمارەکەدا هەڵدەگیرێت، بۆیە تەنیا لە دانانی ئەمەوە دەژمێردرێت */
'use strict';
(() => {
const D = KS.D, UI = KS.ui, V = KS.views, all = t => KS.db.all(t), TYPES = ['contact', 'shoot', 'sale'];
const who = () => KS.me?.username || (KS.isDemo ? 'demo' : '');
const save = KS.db.save;
KS.db.save = function (recs, o) {
  const mark = r => r && TYPES.includes(r.t) && !r.del && !r.imp && who() && !(r.id && this.map.get(r.id)) ? { ...r, by: who() } : r;
  return save.call(this, Array.isArray(recs) ? recs.map(mark) : mark(recs), o);
};
/* کڕیاری دووبارە و گرتنی هەڵوەشاوە و فرۆشی بەتاڵ ناژمێردرێن */
const counts = r => r.t === 'contact' ? !!KS.title(r) && !KS.dups(r).some(i => (KS.db.get(i)?.cr || 0) < r.cr) : r.t === 'shoot' ? r.status !== 'canc' : (r.items || []).length > 0 && KS.saleTotal(r) > 0;
/* تۆمارە کۆنەکان by یان نییە: فرۆشەکە دەدرێتە ئەو کەسەی لە خانەی ستافی فرۆشەکەدا نووسراوە (لایت بلویش هەر ئەوەی هەیە).
   گرتن و کڕیاری کۆن ناژمێردرێن، چونکە نازانرێت کێ داخڵی کردوون. هیچ تۆمارێک ناگۆڕدرێت */
const seller = id => { const n = KS.norm(KS.db.get(id)?.name || ''); if (!n) return ''; const L = [...(KS.cloud?.names?.().L || []), ...(KS.me?.username ? [[KS.me.username, KS.me.name]] : [])]; return L.find(([u, name]) => KS.norm(name || '') === n || KS.norm(u.replace(/[._-]+/g, ' ')) === n)?.[0] || 'res:' + id; };
let cache = null; KS.db.subs.add(() => { cache = null; });
const data = () => { if (cache) return cache; const days = new Map(), who = new Map(); for (const t of TYPES) for (const r of all(t)) { let u = r.by, d, old = 0; if (u) { if (!r.cr) continue; d = D.iso(new Date(r.cr)); } else { if (t !== 'sale' || !r.staff || !r.date) continue; if (!who.has(r.staff)) who.set(r.staff, seller(r.staff)); u = who.get(r.staff); d = r.date; old = 1; } if (!u || !counts(r)) continue; if (!days.has(d)) days.set(d, new Map()); const M = days.get(d); if (!M.has(u)) M.set(u, { u, contact: 0, shoot: 0, sale: 0, old: 0 }); M.get(u)[t]++; M.get(u).old += old; } return cache = days; };
const score = p => p.shoot + p.sale, order = (x, y) => score(y) - score(x) || y.contact - x.contact;
const board = (a, z) => { const out = new Map(); data().forEach((M, d) => { if (d < a || d > z) return; M.forEach((p, u) => { const q = out.get(u) || { u, contact: 0, shoot: 0, sale: 0, old: 0 }; for (const k of [...TYPES, 'old']) q[k] += p[k]; out.set(u, q); }); }); const L = [...out.values()].sort(order); return { L, top: L.filter(p => !order(L[0], p)) }; };
const nameOf = u => u.startsWith('res:') ? KS.db.get(u.slice(4))?.name || '' : (KS.cloud?.names?.().L || []).find(x => x[0] === u)?.[1] || (u === KS.me?.username ? KS.me.name : u === 'demo' ? _t('تۆ') : u);
const NEED = () => V.lionKit.NEED, range = (per, d) => V.lionKit.range(per, d), off = () => V.lionKit.off();
/* وەک شێر: ئەمڕۆ ناوەکە تەنیا دوای ٥ گرتن دەردەکەوێت */
const winner = (per, d) => { const [a, z] = range(per, d), b = board(a, z), wait = !b.L.length || per === 'day' && d === D.today() && V.lionKit.count(d) < NEED(); return { ...b, a, z, wait }; };
const TITLE = { day: _t('ملیۆنێری ئەوڕۆ'), week: _t('ملیۆنێری هەفتە'), month: _t('ملیۆنێری مانگ'), year: _t('ملیۆنێری ساڵ'), quarter: _t('ملیۆنێری 3 مانگ'), half: _t('ملیۆنێری 6 مانگ') }, ASK = 'کێ دەبێتە ملیۆنێری ئەوڕۆ؟';
/* هەر ماوەیەک وێنەی خۆی: تا وێنەکانی هەفتە و مانگ و ساڵ دانرێن وێنەی ڕۆژ بەکاردێت */
const PIC = { day: 'millionaire', week: 'millionaire-week', month: 'millionaire-month', quarter: 'millionaire-month', half: 'millionaire-month', year: 'millionaire' };
const face = () => h('img.lnp.mrf', { src: 'assets/millionaire-face.webp', alt: '' });

const show = (d = D.today(), per) => {
  const K = V.lionKit; if (!K.pers().includes(per)) per = K.pers()[0];
  document.querySelector('.lionov')?._x?.(); const old = document.activeElement;
  const e = h('div.lionov', { role: 'dialog', 'aria-modal': 'true', 'aria-label': TITLE[per], onclick: x => { if (x.target === e) bye(); } }), key = x => { if (x.key === 'Escape') { x.stopPropagation(); bye(); } };
  const bye = () => { e.remove(); KS.party.stop(); removeEventListener('keydown', key, true); old?.isConnected && old.focus?.({ preventScroll: true }); }; e._x = bye;
  const b = winner(per, d), t = D.today(), step = n => { const x = per === 'day' ? D.add(d, n) : D.add(n < 0 ? b.a : b.z, n); return x > t ? null : x; };
  const nav = (n, l) => UI.ib(n < 0 ? 'prev' : 'next', l, () => show(step(n), per), step(n) ? '' : 'nil'), ok = UI.btn(_t('داخستن'), bye, 'pri');
  e.append(h('div.lioncard.k-mil', h('img.lnimg', { src: `assets/${PIC[per]}.webp`, class: 'mp-' + PIC[per], alt: TITLE[per] }), h('div.lnbody',
    h('p.lnh', face(), h('span', { dir: 'auto' }, TITLE[per])),
    b.wait ? h('p.lnbig.ask', { dir: 'auto' }, per === 'day' && d === t ? ASK : _t('هێشتا هیچ تۆمارێک داخڵ نەکراوە.')) : [h('p.lnbig', { dir: 'auto' }, b.top.map(p => nameOf(p.u)).join(_t(' و '))),
      h('p.lnsc', [['sale', _t('فرۆش')], ['shoot', _t('گرتن')], ['contact', _t('کڕیار')]].map(([k, l]) => h('span', h('b', KS.num(b.top[0][k])), ' ' + l)))],
    b.wait && per === 'day' && d === t && h('p.lns', V.lionKit.count(t) < NEED() ? _t`دوای ${KS.num(NEED())} شووت دەردەکەوێت. تا ئێستا: ${KS.num(V.lionKit.count(t))}` : _t('هێشتا هیچ تۆمارێک بە ناوی ئەکاونتەوە نەنووسراوە. تەنیا تۆمارە نوێیەکان دەژمێردرێن.')),
    !b.wait && K.vipBox('mil', per, score(b.top[0]), b.z, () => show(d, per)),
    h('div.lntabs.pers', K.pers().map(k => [k, K.PL()[k]]).map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(per === k), onclick: () => show(d, k) }, l))),
    h('div.mrnav', nav(-1, _t('پێشوو')), h('span', per === 'day' ? D.fmt(b.a) : D.fmt(b.a) + ' – ' + D.fmt(b.z)), nav(1, _t('دواتر'))),
    !b.wait && h('div.lntw', h('table.lntb', h('thead', h('tr', h('th'), h('th', _t('ناو')), h('th', _t('فرۆش')), h('th', _t('گرتن')), h('th', _t('کڕیار')))), h('tbody', b.L.slice(0, 10).map((p, i) => h('tr', { class: b.top.includes(p) ? 'top' : '' }, h('td', ['🥇', '🥈', '🥉'][i] || KS.num(i + 1)), h('td', { dir: 'auto' }, nameOf(p.u), V.lionKit.badge('mil', per, score(p))), h('td', KS.num(p.sale)), h('td', KS.num(p.shoot)), h('td', KS.num(p.contact))))))),
    b.L.some(p => p.old) && h('p.lns', _t('لە تۆمارە کۆنەکاندا تەنیا فرۆش دەژمێردرێت، بەپێی ناوی ستافی سەر فرۆشەکە.')),
    h('div.lnbt', ok))));
  document.body.append(e); addEventListener('keydown', key, true); if (!b.wait) { if (score(b.top[0]) >= K.target('mil', per)) { const pre = K.level('mil', per, score(b.top[0]))?.[1] === 'prest'; e.classList.add('vip'); if (pre) e.classList.add('prest'); KS.party.start(e, pre ? 'fire' : KS.party.grand(), K.vipTune('mil', per), 'vip'); } else { const s = (per === 'week' || per === 'month') && KS.db.get('snd-' + per); KS.party.start(e, undefined, s?.data ? s : undefined); } } ok.focus({ preventScroll: true });
};
V.mrShow = show; V.mrBoard = board; V.mrName = nameOf;
/* لە شەودا، دوای کارتی شێر */
V.mrAuto = () => { const t = D.today(), p = V.lionKit.daily() ? 'day' : range('week', t)[1] === t ? 'week' : ''; if (p && !off() && !winner(p, t).wait) show(t, p); };
const mine = () => V.lionKit.daily() ? TITLE.day : TITLE.week;
const bar = V.lionBtns; V.lionBtns = nar => { const el = bar(nar); if (el && who()) el.insertBefore(h('button.k-mil', { type: 'button', title: mine(), 'aria-label': mine(), onclick: () => show() }, face(), h('b', mine())), el.querySelector('.lneye')); return el; };
const home = V.lionHome; V.lionHome = () => { const a = home(); if (a && who() && !off()) a.querySelector('.lionrow')?.after(h('button.mrbar', { type: 'button', onclick: () => show() }, h('span.lnt', h('strong.lnn.mys', { dir: 'auto' }, V.lionKit.daily() ? ASK : 'کێ دەبێتە ملیۆنێری ئەم هەفتەیە؟'), h('span.lnen', _t('کێیە؟ کلیک بکە!'))))); return a; };
})();
