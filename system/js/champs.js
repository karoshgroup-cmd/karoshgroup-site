/* پاڵەوانە نوێیەکان: ئاگری شێر لە lion.js، لێرە ئامانجی ڕۆژانەی تیم، چیتا (خێراترین)، ڕێوی (باشترین فرۆش بۆ هەر گرتنێک)، مەدالیاکان و دیواری پاڵەوانان */
'use strict';
(() => {
const D = KS.D, UI = KS.ui, V = KS.views, K = V.lionKit, get = id => KS.db.get(id), name = id => KS.title(get(id));

/* کاتی ئامادەبوون: یەک جار دەنووسرێت کە سێڵێک دەبێتە «ئامادە» یان «تەواو». داتای کۆن و هێنراو ناگۆڕێت */
const RDY = ['ready', 'done'], save = KS.db.save;
KS.db.save = function (recs, o) {
  const mark = r => { if (!r || r.t !== 'sale' || r.del || r.imp || r.readyAt || !RDY.includes(KS.saleSt(r))) return r; const was = r.id && this.map.get(r.id); return was && RDY.includes(KS.saleSt(was)) ? r : { ...r, readyAt: Date.now() }; };
  return save.call(this, Array.isArray(recs) ? recs.map(mark) : mark(recs), o);
};

/* ---------- ئامانجی ڕۆژانە ---------- */
const GOAL = 25, goal = () => +KS.S().goal || GOAL, done = () => K.count(D.today());
const setGoal = async () => { const i = h('input', { type: 'number', min: 1, max: 999, inputMode: 'numeric', value: goal() }); if (!await UI.ask(_t('ئامانجی ڕۆژانە'), i, [[_t('پاشگەزبوونەوە'), false], [_t('پاشەکەوتکردن'), true, 'pri']])) return; const n = Math.round(+KS.undig(i.value)); if (n > 0 && n < 1000) { KS.setS({ goal: n }); KS.render(); } };
const goalBar = () => { if (!K.daily()) return null; const n = done(), g = goal(), p = Math.min(100, Math.round(n / g * 100)); return h('div.gbar', { class: n >= g ? 'full' : '', 'data-sig': n + '/' + g }, h('b', _t('ئامانجی ئەمڕۆ')), h('span.gtr', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': g, 'aria-valuenow': Math.min(n, g) }, h('i', { style: { width: p + '%' } })), h('span.gnum', _t`${KS.num(n)} لە ${KS.num(g)} گرتن`), KS.can('sum') && UI.ib('edit', _t('گۆڕینی ئامانج'), setGoal, 'gset')); };
const cheer = () => { const e = h('div.lionov', { role: 'dialog', 'aria-modal': 'true', 'aria-label': _t('ئامانجی ئەمڕۆ'), onclick: x => { if (x.target === e) bye(); } }), bye = () => { e.remove(); KS.party.stop(); }, ok = UI.btn(_t('داخستن'), bye, 'pri');
  e.append(h('div.lioncard.goalc', h('div.lnbody', h('p.gbig', '🎉'), h('p.lnbig', _t('ئامانجی ئەمڕۆ تەواو بوو!')), h('p.lns', _t`${KS.num(done())} گرتن. دەستخۆش بۆ هەموو تیمەکە!`), h('div.lnbt', ok)))); document.body.append(e); KS.party.start(e); ok.focus({ preventScroll: true }); };

/* ---------- چیتا و ڕێوی ---------- */
const phsOf = s => { const h = K.job(s), L = h ? KS.phs(h) : []; return (L.length ? L : KS.phs(s)).filter(K.staff); };
const median = L => { const s = L.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const MIN = { week: 3, month: 5, quarter: 8, half: 12, year: 20 };
const cheetah = per => { const [a, z] = K.range(per, D.today()), M = new Map();
  KS.db.all('sale').forEach(s => { const h = s.readyAt && K.job(s); if (!h) return; const d = D.iso(new Date(s.readyAt)); if (d < a || d > z) return; const t = D.mins(h.time || '12:00'), from = D.parse(h.date).setHours(0, 0, 0, 0) + t * 6e4, hrs = (s.readyAt - from) / 36e5; if (hrs < 0) return; phsOf(s).forEach(w => (M.get(w) || M.set(w, []).get(w)).push(hrs)); });
  return [...M].filter(([, L]) => L.length >= MIN[per]).map(([id, L]) => ({ id, v: median(L), c: L.length })).sort((x, y) => x.v - y.v); };
const span = h => h < 48 ? _t`${KS.num(Math.max(1, Math.round(h)))} کاتژمێر` : _t`${KS.num(Math.round(h / 24))} ڕۆژ`;
const fox = per => { if (!KS.can('money')) return []; const [a, z] = K.range(per, D.today()), B = K.board(a, z, 'lion'), S = K.sold(a, z);
  return (B?.L || []).map(p => { const R = (S.get(p.id) || []).filter(K.job); return { id: p.id, c: p.c, bag: KS.bag(R, KS.saleTotal), v: +KS.bag(R, KS.saleTotal) / p.c }; }).filter(p => p.c >= MIN[per] && p.v > 0).sort((x, y) => y.v - x.v); };

/* ---------- مشک: ئەوەی کەمترین گرتنی ڕۆژەکەی هەیە. تەنیا لەناو ئەوانەی لەو ڕۆژەدا گرتنیان هەبووە، تا ئەوەی مۆڵەت بووە نەبێتە مشک. ڕۆژانە لە NEED شووتەوە دەردەکەوێت ---------- */
const mouse = (per, d) => { const [a, z] = K.range(per, d); if (per === 'day' && K.count(d) < K.NEED) return []; const L = K.board(a, z, 'lion')?.L || [], min = Math.min(...L.map(p => p.c)); return L.some(p => p.c > min) ? L.filter(p => p.c === min) : []; };
const mouseView = (per, day, go) => { const t = D.today(), [a, z] = K.range(per, day), M = mouse(per, day), out = h('div.mbox'), show = () => out.replaceChildren(h('span.mice', '🐭'), h('b.mname', { dir: 'auto' }, M.map(p => p.n).join(_t(' و '))), h('p.mute', _t`کەمترین گرتن: ${KS.num(M[0].c)}. ئارام و هێواش!`));
  if (!M.length) out.replaceChildren(h('span.mice', '🐭'), UI.empty(_t('هێشتا مشک دیار نییە.'))); else out.replaceChildren(h('button.btn.mq', { type: 'button', 'aria-label': 'مشک', onclick: () => KS.beast('mouse').then(show) }, '🐭 ؟'), h('p.mute', _t('کلیک بکە تا بزانیت کێیە.')));
  return [h('div.lnd.mday', UI.ib('prev', _t('پێشوو'), () => go(D.add(a, -1))), h('span', per === 'day' ? D.fmt(a, 1) : D.fmt(a) + ' - ' + D.fmt(z)), UI.ib('next', _t('دواتر'), () => go(D.add(z, 1)), z < t ? '' : 'nil')), out]; };

/* ---------- مەدالیاکان ---------- */
const MED = [['lion', '🦁', [5, 25, 100], n => _t`${KS.num(n)} جار شێر`], ['all', '🎯', [100, 500, 1000, 5000], n => _t`${KS.num(n)} گرتن`], ['day', '⚡', [10, 20], n => _t`${KS.num(n)} گرتن لە ڕۆژێکدا`], ['pics', '📸', [100, 200], n => _t`${KS.num(n)} وێنە لە ڕۆژێکدا`]];
const stats = () => { const t = D.today(), days = new Map(), P = new Map(), of = id => P.get(id) || P.set(id, { lion: 0, all: 0, day: 0, pics: 0 }).get(id);
  KS.db.all('shoot').forEach(s => { if (s.del || !s.date || s.date > t || !['conf', 'done'].includes(s.status)) return; const M = days.get(s.date) || days.set(s.date, new Map()).get(s.date); KS.phs(s).filter(K.staff).forEach(w => M.set(w, (M.get(w) || 0) + 1)); });
  days.forEach((M, d) => { if (!M.size) return; const S = K.sold(d, d), pics = id => K.prints(S.get(id) || []); S.forEach((_, w) => { of(w).pics = Math.max(of(w).pics, pics(w)); });
    M.forEach((c, w) => { const x = of(w); x.all += c; x.day = Math.max(x.day, c); });
    if ([...M.values()].reduce((x, y) => x + y, 0) >= K.NEED && d < t) { const max = Math.max(...M.values()), top = [...M].filter(x => x[1] === max).map(x => x[0]), best = Math.max(...top.map(pics)); top.filter(w => pics(w) === best).forEach(w => of(w).lion++); } });
  return [...P].filter(([id]) => K.staff(id)).map(([id, x]) => ({ id, ...x, got: MED.map(([k, i, L, l]) => { const n = L.filter(v => x[k] >= v).pop(); return n && { i, l: l(n) }; }).filter(Boolean) })).filter(p => p.got.length).sort((a, b) => b.lion - a.lion || b.all - a.all); };

/* ---------- دیواری پاڵەوانان: هەر مانگێکی تەواوبوو. ناوەکە تەنیا کە کلیک کرا ---------- */
const monthName = a => D.months[+a.slice(5, 7) - 1] + ' ' + KS.dig(a.slice(0, 4));
const CERT = { lion: ['lion-month', 'شێرەکەی مانگ'], ass: ['donkey-month', 'نێرەکەری مانگ'], eagle: ['eagle-year', 'بازی ساڵ'], dragon: ['dragon-year', 'ئەژدیهای ساڵ'] };
const cert = (b, kind) => { const [img, title] = CERT[kind], yr = kind === 'eagle' || kind === 'dragon'; UI.print(_t('بڕوانامە'), [h('div.cert', h('img', { src: `assets/${img}.webp`, alt: '', onerror: x => x.target.remove() }), h('h1', _t('بڕوانامەی ڕێزلێنان')), h('p.ct', title), h('p.cn', b.top.map(p => p.n).join(_t(' و '))), h('p.cm', yr ? KS.dig(b.a.slice(0, 4)) : monthName(b.a)), h('p.cs', KS.S().biz))], '@page{size:A4 portrait;margin:12mm}.cert{text-align:center;border:6px double #b57700;padding:14mm 10mm;min-height:245mm;box-sizing:border-box}.cert img{max-width:70%;max-height:110mm;object-fit:contain}.cert h1{font-size:34px;margin:8mm 0 2mm}.ct{font-size:24px;color:#8a5a00;margin:0}.cn{font-size:46px;font-weight:800;margin:8mm 0}.cm{font-size:22px}.cs{margin-top:14mm;font-size:18px}'); };
const wallRow = a => { const cell = kind => { const c = h('span.wc'); const show = () => { const b = KS.lion(a, 'month', kind); if (!b) return c.replaceChildren(h('span.mute', '—')); c.replaceChildren(K.pic(kind), h('b', { dir: 'auto' }, b.top.map(p => p.n).join(_t(' و '))), UI.btn(_t('بڕوانامە'), () => cert(b, kind), 'mini', 'print')); };
    c.append(h('button.btn.mini.wq', { type: 'button', 'aria-label': kind === 'ass' ? 'نێرەکەر' : 'شێر', onclick: () => KS.beast(kind === 'ass' ? 'donkey' : 'lion').then(show) }, K.pic(kind), '؟')); return c; };
  return h('div.wrow', h('strong', monthName(a)), cell('lion'), KS.can('money') && cell('ass')); };

/* ---------- باز و ئەژدیهای ساڵ: باز بۆ گرتن و وێنە، ئەژدیها بۆ فرۆش. ناوەکە تەنیا کە کلیک کرا ---------- */
const YR = { eagle: { i: '🦅', l: 'بازی ساڵ', k: 'lion', sub: () => _t('زۆرترین گرتن و وێنەی ساڵ') }, dragon: { i: '🐉', l: 'ئەژدیهای ساڵ', k: 'ass', sub: () => _t('زۆرترین فرۆشی ساڵ') } };
const yearShow = (who, y = +D.today().slice(0, 4) - (D.today().slice(5, 7) === '01' ? 1 : 0)) => { const Y = YR[who], now = +D.today().slice(0, 4); document.querySelector('.lionov')?._x?.();
  const e = h('div.lionov', { role: 'dialog', 'aria-modal': 'true', 'aria-label': Y.l + ' ' + y, onclick: x => { if (x.target === e) bye(); } }), bye = () => { e.remove(); KS.party.stop(); removeEventListener('keydown', key, true); }, key = x => { if (x.key === 'Escape') { x.preventDefault(); x.stopPropagation(); bye(); } };
  const out = h('div.yout'), reveal = () => { const b = K.board(y + '-01-01', y + '-12-31', Y.k); if (!b) return out.replaceChildren(h('p.lns', _t('هێشتا هیچ تۆمارێک نییە.')));
    const S = KS.can('money') ? K.sold(b.a, b.z) : new Map(), val = p => { const R = S.get(p.id) || []; return who === 'eagle' ? [_t`${KS.num(p.c)} گرتن`, KS.can('money') ? ' · ' + _t`${KS.num(K.prints(R))} وێنە` : ''] : KS.can('sum') ? [KS.money(KS.bag(R, KS.saleTotal)), ' · ', _t`${KS.num(R.length)} فرۆش`] : _t`${KS.num(R.length)} فرۆش`; };
    out.replaceChildren(h('p.lnbig', { dir: 'auto' }, b.top.map(p => p.n).join(_t(' و '))), h('ol.chl', b.L.slice(0, 5).map((p, i) => h('li', h('span.chn', ['🥇', '🥈', '🥉'][i] || KS.num(i + 1)), h('span', { dir: 'auto' }, p.n), h('small', val(p))))), UI.btn(_t('بڕوانامە'), () => cert(b, who), 'mini', 'print')); KS.party.start(e); };
  out.append(h('button.btn.mq', { type: 'button', 'aria-label': Y.l, onclick: () => KS.beast(who).then(() => e.isConnected && reveal()) }, '؟'), h('p.lns', _t('کلیک بکە تا بزانیت کێیە.')));
  const ok = UI.btn(_t('داخستن'), bye, 'pri'); e._x = bye;
  e.append(h('div.lioncard', { class: 'yc y-' + who }, h('div.ystage', h('img', { src: `assets/${who}-year.webp`, alt: '', onerror: x => x.target.replaceWith(h('span.yemo', { 'aria-hidden': 'true' }, Y.i)) })), h('div.lnbody', h('p.lnh', h('span', { dir: 'auto' }, Y.l + ' · ' + KS.dig(y))), h('p.lns', Y.sub()), out, h('div.lnd', UI.ib('prev', _t('پێشوو'), () => yearShow(who, y - 1)), h('span', KS.dig(y)), UI.ib('next', _t('دواتر'), () => yearShow(who, y + 1), y < now ? '' : 'nil')), h('div.lnbt', ok)))); document.body.append(e); addEventListener('keydown', key, true); ok.focus({ preventScroll: true }); };
V.yearShow = yearShow;

/* ---------- پەنجەرەی پاڵەوانەکان ---------- */
const rank = (L, val) => L.length ? h('ol.chl', L.slice(0, 10).map((p, i) => h('li', h('span.chn', ['🥇', '🥈', '🥉'][i] || KS.num(i + 1)), h('span', { dir: 'auto' }, name(p.id)), h('small', val(p))))) : UI.empty(_t('هێشتا بەش ناکات بۆ ڕیزبەندی.'));
V.champs = (first = 'cheetah', day = D.today()) => { let tab = first, per = 'week'; if (K.daily() && first === 'mouse') per = 'day'; const box = h('div.champs'), seg = (L, cur, on) => h('div.chtabs', L.map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(k === cur), onclick: () => on(k) }, l)));
  const pers = (all = tab === 'mouse') => seg(K.pers().filter(p => all || p !== 'day').map(p => [p, K.PL()[p]]), per, k => { per = k; draw(); });
  const body = () => tab === 'mouse' ? [pers(), ...mouseView(per, day, d => { day = d; draw(); })] : tab === 'cheetah' ? [pers(), h('p.mute', _t`خێراترین لە ئامادەکردنی کار: لە کاتی گرتنەوە تا سێڵەکە دەبێتە «ئامادە». لانیکەم ${KS.num(MIN[per])} کار.`), rank(cheetah(per), p => [span(p.v), ' · ', _t`${KS.num(p.c)} کار`])]
    : tab === 'fox' ? [pers(), h('p.mute', _t`زۆرترین فرۆش بۆ هەر گرتنێک. لانیکەم ${KS.num(MIN[per])} گرتن.`), rank(fox(per), p => KS.can('sum') ? [KS.money(p.bag.map(v => v / p.c)), ' · ', _t`${KS.num(p.c)} گرتن`] : _t`${KS.num(p.c)} گرتن`)]
    : tab === 'medals' ? (L => L.length ? L.map(p => h('div.mrow', h('strong', { dir: 'auto' }, name(p.id)), h('span.meds', p.got.map(m => h('span.med', m.i + ' ' + m.l))))) : UI.empty(_t('هێشتا مەدالیا نییە.')))(stats())
    : Array.from({ length: 12 }, (_, i) => D.addM(D.today().slice(0, 8) + '01', -i - 1)).filter(a => KS.lion(a, 'month')).map(wallRow);
  const draw = () => box.replaceChildren(seg([['mouse', '🐭 ' + _t('مشک')], ['cheetah', '🐆 ' + _t('چیتا')], KS.can('money') && ['fox', '🦊 ' + _t('ڕێوی')], ['medals', '🏅 ' + _t('مەدالیاکان')], ['wall', '🏆 ' + _t('دیواری پاڵەوانان')]].filter(Boolean), tab, k => { const a = { cheetah: 'cheetah', fox: 'fox', medals: 'trophy', wall: 'trophy' }[k]; const set = () => { tab = k; if (k !== 'mouse' && per === 'day') per = 'week'; draw(); }; a ? KS.beast(a).then(set) : set(); }), ...[body()].flat());
  draw(); const yb = h('div.chrow', ['eagle', KS.can('money') && 'dragon'].filter(Boolean).map(w => h('button.btn.chbtn', { type: 'button', onclick: () => { m.close(); yearShow(w); } }, YR[w].i + ' ' + YR[w].l + ' ؟'))); const m = UI.modal(_t('پاڵەوانەکانی ستۆدیۆ'), h('div.champout', yb, box), null, { cls: 'lg' }); return m; };
const champBtn = (before) => h('button.btn.chbtn', { type: 'button', onclick: () => { before?.(); V.champs(); } }, '🏆 ' + _t('پاڵەوانەکان'));
const mouseBtn = () => h('button.btn.chbtn', { type: 'button', onclick: () => V.champs('mouse') }, '🐭 ' + (K.daily() ? _t('مشکی ئەمڕۆ') : _t('مشکی هەفتە')) + ' ؟');
const yearBtn = w => h('button.btn.chbtn', { type: 'button', onclick: () => yearShow(w) }, YR[w].i + ' ' + YR[w].l + ' ؟');
V.champBtn = champBtn; V.goalBar = goalBar;
const home = V.lionHome; V.lionHome = () => { const a = home(); return a && h('div.champwrap', goalBar(), a, h('div.chrow', champBtn(), mouseBtn(), yearBtn('eagle'), KS.can('money') && yearBtn('dragon'))); };
KS.champTick = () => { if (!document.body.classList.contains('app') || K.off() || !K.daily() || !KS.can('shoots')) return;
  document.querySelectorAll('#main .gbar').forEach(e => { if (e.dataset.sig !== done() + '/' + goal()) e.replaceWith(goalBar()); });
  if (done() >= goal() && !document.hidden && !KS.editing && !document.querySelector('.ov,.menu,.lionov,.lock')) { const d = D.today(); let was = ''; try { was = localStorage.getItem('ks-goal'); } catch {} if (was !== d) { try { localStorage.setItem('ks-goal', d); } catch { return; } cheer(); } } };
setInterval(() => KS.champTick(), 15e3);
})();
