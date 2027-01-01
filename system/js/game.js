/* ملیۆنێری کارۆش: یاریی کاشێر. هەر کڕیار، گرتن و فرۆشێکی نوێ کە کەسێک داخڵی بکات «دیناری یاری» بۆی کۆدەکاتەوە.
   تەنیا خاڵی یارییە، پارەی ڕاستەقینە نییە. کێ داخڵی کردووە لە خانەی by ی تۆمارەکەدا هەڵدەگیرێت، بۆیە لە دانانی ئەم یارییەوە دەژمێردرێت */
'use strict';
(() => {
const D = KS.D, UI = KS.ui, V = KS.views, all = t => KS.db.all(t), TYPES = ['contact', 'shoot', 'sale'];
const who = () => KS.me?.username || (KS.isDemo ? 'demo' : '');
const save = KS.db.save;
KS.db.save = function (recs, o) {
  const mark = r => r && TYPES.includes(r.t) && !r.del && !r.imp && who() && !(r.id && this.map.get(r.id)) ? { ...r, by: who() } : r;
  return save.call(this, Array.isArray(recs) ? recs.map(mark) : mark(recs), o);
};
const PAY = { contact: 10000, phone: 5000, shoot: 20000, sale: 15000 };
const STEPS = [10000, 25000, 50000, 75000, 100000, 150000, 200000, 250000, 350000, 450000, 550000, 650000, 750000, 875000, 1000000], MIL = STEPS.at(-1), GOOD = 100000;
const LEVELS = [[0, '🌱', _t('دەستپێک')], [1e6, '🥉', _t('برۆنز')], [5e6, '🥈', _t('زیو')], [15e6, '🥇', _t('زێڕ')], [40e6, '💎', _t('ئەڵماس')], [100e6, '👑', _t('پادشای کاشێر')]];
/* ئایا ئەم تۆمارە شایەنی پارەیە: کڕیاری دووبارە و گرتنی هەڵوەشاوە و فرۆشی بەتاڵ هیچ ناهێنن */
const worth = r => { if (r.t === 'contact') { if (!KS.title(r) || KS.dups(r).some(i => (KS.db.get(i)?.cr || 0) < r.cr)) return 0; return PAY.contact + (r.phone && KS.phone(r.phone).length >= 12 ? PAY.phone : 0); }
  if (r.t === 'shoot') return r.status === 'canc' ? 0 : PAY.shoot; return (r.items || []).length && KS.saleTotal(r) > 0 ? PAY.sale : 0; };
let cache = null; const data = () => { if (cache) return cache; const days = new Map(); for (const t of TYPES) for (const r of all(t)) { if (!r.by || !r.cr) continue; const v = worth(r); if (!v) continue; const d = D.iso(new Date(r.cr)); if (!days.has(d)) days.set(d, new Map()); const M = days.get(d); if (!M.has(r.by)) M.set(r.by, { u: r.by, contact: 0, shoot: 0, sale: 0, coins: 0 }); const p = M.get(r.by); p[t]++; p.coins += v; } return cache = days; };
const sum = (a, z) => { const out = new Map(); data().forEach((M, d) => { if (d < a || d > z) return; M.forEach((p, u) => { const q = out.get(u) || { u, contact: 0, shoot: 0, sale: 0, coins: 0 }; for (const k of ['contact', 'shoot', 'sale', 'coins']) q[k] += p[k]; out.set(u, q); }); }); return [...out.values()].sort((x, y) => y.coins - x.coins || y.shoot - x.shoot); };
const mine = (d = D.today(), u = who()) => data().get(d)?.get(u) || { u, contact: 0, shoot: 0, sale: 0, coins: 0 };
const nameOf = u => (KS.cloud?.names?.().L || []).find(x => x[0] === u)?.[1] || (u === KS.me?.username ? KS.me.name : u === 'demo' ? _t('تۆ') : u);
const coins = n => '🪙 ' + KS.num(n);
const step = n => STEPS.filter(s => n >= s).length;
const total = u => { let n = 0; data().forEach(M => { n += M.get(u)?.coins || 0; }); return n; };
/* ڕۆژانی لەسەر یەک: ڕۆژی بێ هیچ ئیشێک بۆ هەمووان (پشوو) زنجیرەکە ناپچڕێنێت. ئەمڕۆ هێشتا تەواو نەبووە */
const streak = u => { let n = 0; const t = D.today(); for (const d of [...data().keys()].filter(d => d <= t).sort().reverse()) { if ((data().get(d).get(u)?.coins || 0) >= GOOD) n++; else if (d !== t) break; } return n; };
const usual = u => { const t = D.today(), L = [...data()].filter(([d, M]) => d < t && M.has(u)).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14).map(([, M]) => M.get(u).coins); return L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0; };

let per = 'day';
const show = async () => {
  const box = h('div.gm'), draw = () => {
    const t = D.today(), u = who(), me = mine(), at = step(me.coins), team = sum(t, t).reduce((a, p) => a + p.coins, 0), life = total(u), li = LEVELS.filter(l => life >= l[0]).length - 1, next = LEVELS[li + 1], avg = usual(u), best = sum(t, t)[0];
    const [a, z] = per === 'day' ? [t, t] : V.lionKit.range(per, t), L = sum(a, z).slice(0, 10), most = k => Math.max(1, ...L.map(p => p[k]));
    const stat = (l, v) => h('div.gmst', h('b', v), h('span', l));
    box.replaceChildren(
      h('div.gmtop',
        h('ol.gmlad', { 'aria-label': _t('پلیکانەی پارە') }, STEPS.map((s, i) => h('li', { class: [i < at ? 'got' : '', i === at ? 'nx' : '', (i + 1) % 5 ? '' : 'big'].join(' ') }, h('i', KS.num(i + 1)), h('span', coins(s)))).reverse()),
        h('div.gmme',
          h('p.gmsum', coins(me.coins)), h('p.gmnext', me.coins >= MIL ? _t('🎉 پیرۆزە، ئەمڕۆ بوویت بە ملیۆنێر!') : _t`${coins(STEPS[at] - me.coins)} ماوە بۆ پلەی ${KS.num(at + 1)}`),
          h('div.gmsts', stat(_t('کڕیار'), KS.num(me.contact)), stat(_t('گرتن'), KS.num(me.shoot)), stat(_t('فرۆش'), KS.num(me.sale))),
          h('div.gmsts', stat(_t('بەشی تۆ لە کاری ئەمڕۆ'), KS.num(team ? Math.round(me.coins / team * 100) : 0) + '%'), stat(_t('بەراورد بە ناوەندی خۆت'), avg ? KS.num(Math.round(me.coins / avg * 100)) + '%' : '—'), stat(_t('ڕۆژ لەسەر یەک'), '🔥 ' + KS.num(streak(u)))),
          h('div.gmlv', h('b', LEVELS[li][1] + ' ' + _t`ئاستی ${KS.num(li + 1)}: ${LEVELS[li][2]}`), h('span.gtr', h('i', { style: { width: (next ? Math.round((life - LEVELS[li][0]) / (next[0] - LEVELS[li][0]) * 100) : 100) + '%' } })), h('small.mute', next ? _t`کۆی گشتی ${coins(life)}. ئاستی داهاتوو لە ${coins(next[0])}` : _t`کۆی گشتی ${coins(life)}`)),
          h('p.gmbee', best ? _t`🐝 هەنگی ئەمڕۆ: ${nameOf(best.u)}` : _t('🐝 هەنگی ئەمڕۆ هێشتا دیار نییە.')))),
      h('div.chtabs', [['day', _t('ئەمڕۆ')], ['week', _t('ئەم هەفتەیە')], ['month', _t('ئەم مانگە')]].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(per === k), onclick: () => { per = k; draw(); } }, l))),
      L.length ? h('div.lntw', h('table.gmtb', h('thead', h('tr', h('th'), h('th', _t('ناو')), h('th', _t('کڕیار')), h('th', _t('گرتن')), h('th', _t('فرۆش')), h('th', _t('دیناری یاری')))), h('tbody', L.map((p, i) => h('tr', { class: p.u === u ? 'me' : '' }, h('td', ['🥇', '🥈', '🥉'][i] || KS.num(i + 1)), h('td', { dir: 'auto' }, nameOf(p.u)), ['contact', 'shoot', 'sale'].map(k => h('td', { class: L.length > 1 && p[k] === most(k) ? 'top' : '' }, KS.num(p[k]))), h('td', KS.num(p.coins))))))) : h('p.mute', _t('هێشتا هیچ تۆمارێک داخڵ نەکراوە.')),
      h('p.mute.gmrule', _t`کڕیاری نوێ ${coins(PAY.contact)} (لەگەڵ مۆبایلی تەواو ${coins(PAY.contact + PAY.phone)})، گرتن ${coins(PAY.shoot)}، فرۆش ${coins(PAY.sale)}. کڕیاری دووبارە هیچ ناهێنێت. ئەمە دیناری یارییە، پارەی ڕاستەقینە نییە.`));
  };
  draw(); await UI.modal(_t('ملیۆنێری کارۆش'), box, c => [UI.btn(_t('داخستن'), () => c(), 'pri')], { cls: 'lg' });
};
const btn = () => who() ? h('button.gmbtn', { type: 'button', title: _t('ملیۆنێری کارۆش'), onclick: show }, coins(mine().coins)) : null;
const bar = V.lionBtns; V.lionBtns = nar => nar ? bar(nar) : [bar(nar), btn()]; /* لەسەر مۆبایل دوگمەکە لە پەڕەی سەرەکییە */
const home = V.lionHome; V.lionHome = () => { const a = home(), b = a && btn(); if (b) { b.classList.add('wide'); b.prepend(_t('ملیۆنێری کارۆش') + ' '); a.querySelector('.chrow')?.append(b); } return a; };
/* ئاگادارکردنەوە کە پلەیەک سەردەکەویت، و ئاهەنگ کە دەبیت بە ملیۆنێر */
const tick = () => { if (!document.body.classList.contains('app') || !who()) return; const n = mine().coins; document.querySelectorAll('.gmbtn:not(.wide)').forEach(e => { e.textContent = coins(n); });
  const k = `ks-gm:${who()}:${D.today()}`; let was = null; try { was = localStorage.getItem(k); if (was !== null && n >= MIL && +was < MIL && (KS.editing || document.hidden || document.querySelector('.ov,.menu,.lionov,.lock'))) return; localStorage.setItem(k, n); } catch { return; } if (was === null || step(n) <= step(+was)) return;
  if (n >= MIL && +was < MIL) { const e = h('div.lionov', { role: 'dialog', 'aria-modal': 'true', 'aria-label': _t('ملیۆنێری کارۆش') }), bye = () => { e.remove(); KS.party.stop(); }, ok = UI.btn(_t('داخستن'), bye, 'pri'); e._x = bye; e.append(h('div.lioncard.goalc', h('div.lnbody', h('p.gbig', '💰'), h('p.lnbig', _t('🎉 پیرۆزە، ئەمڕۆ بوویت بە ملیۆنێر!')), h('p.lns', coins(n)), h('div.lnbt', ok)))); document.body.append(e); KS.party.start(e); ok.focus({ preventScroll: true }); }
  else KS.toast(_t`${coins(n)}، گەیشتیتە پلەی ${KS.num(step(n))} لە ${KS.num(STEPS.length)}`, 'ok'); };
let wait = 0; KS.db.subs.add(() => { cache = null; clearTimeout(wait); wait = setTimeout(tick, 600); });
KS.gameTick = tick; setTimeout(tick, 2500); setInterval(tick, 5000);
})();
