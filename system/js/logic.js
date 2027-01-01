/* یاساکانی کار: حیساب، پسوولە، قیست، کارڕەوت، نامە، تێکگیرانی کات، گەڕان */
'use strict';
(() => {
const D = KS.D, get = id => KS.db.get(id), all = t => KS.db.all(t), sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
KS.sum = sum;
/* ---------- حیسابی بڕگە و کۆ ---------- */
KS.totals = r => {
  const S = KS.S(), inc = r.taxIncl ?? S.taxIncl, k = 1 - (+r.disc || 0) / 100; let gross = 0, tax = 0, cost = 0;
  (r.items || []).forEach(i => { const line = (+i.qty || 0) * (+i.price || 0), n = line * k, rt = S.taxOn ? (+i.tax || 0) / 100 : 0; gross += line; cost += (+i.qty || 0) * (+i.cost || 0); tax += inc ? n - n / (1 + rt) : n * rt; });
  gross = KS.round(gross, r); tax = KS.round(tax, r); const disc = KS.round(gross * (1 - k), r); const total = KS.round(gross - disc + (inc ? 0 : tax), r);
  return { gross, disc, tax, total, net: KS.round(total - tax, r), cost: KS.round(cost, r), profit: KS.round(total - tax - cost, r) };
};
/* پارەدانەکان بەپێی پسوولە کۆ دەکرێنەوە، و لەگەڵ هەر گۆڕانێک نوێ دەبنەوە */
let idx = null; const reindex = () => { idx = { s: {}, p: {}, v: {} }; all('payment').forEach(p => { if (p.sale) (idx.s[p.sale] ??= []).push(p); if (p.purchase) (idx.p[p.purchase] ??= []).push(p); if (p.voucher && p.method === 'voucher') idx.v[p.voucher] = (idx.v[p.voucher] || 0) + KS.payIn(p, get(p.voucher)); }); return idx; };
KS.db.subs.add(() => { idx = null; evc = null; });
const ix = () => idx || reindex();
KS.payments = r => ((r.t === 'sale' ? ix().s : ix().p)[r.id] || []).slice().sort((a, b) => a.date + (a.time || '') < b.date + (b.time || '') ? -1 : 1);
/* بەروار و کاتی پارەدان */
KS.payAt = p => D.fmt(p.date) + (p.time ? ' ' + D.time(p.time) : '');
/* لە فرۆشدا هاتوو زیاد دەکات و ڕۆیشتوو (گەڕاندنەوە) کەم دەکات */
/* پارەدان بە دراوی تۆمارەکە. نرخی ڕۆژ لەسەر خودی پارەدانەکە هەڵگیراوە */
KS.payIn = (p, r) => KS.conv(p.amount, p, r, p.rate);
KS.cross = p => { const c = KS.curOf(p), d = id => { const x = id && get(id); return !!x && KS.curOf(x) !== c; }; return KS.two() && (d(p.sale) || d(p.purchase) || p.method === 'voucher' && d(p.voucher)); };
KS.payEq = p => { const x = get(p.sale) || get(p.purchase); return x && KS.curOf(x) !== KS.curOf(p) && KS.two() ? ' = ' + KS.money(KS.payIn(p, x) * (p.dir === 'out' ? -1 : 1), x) : ''; };
/* کاتێک پارەدان بە دراوێکی ترە، جیاوازییەکی کەمتر لە ٢٥٠ دینار (بچووکترین دراوی کاغەز) بە تەواو دراو دادەنرێت */
KS.paid = r => { const L = KS.payments(r), n = KS.round(sum(L, p => KS.payIn(p, r) * ((r.t === 'sale' ? p.dir === 'out' : p.dir === 'in') ? -1 : 1)), r); if (L.some(p => KS.curOf(p) !== KS.curOf(r))) { const t = r.t === 'sale' ? KS.totals(r).total : +r.amount || 0; if (KS.conv(Math.abs(t - n), r, 'IQD') < 250) return t; } return n; };
/* نرخی ڕۆژ لەسەر پارەدانەکە دەنووسرێت، بۆ ئەوەی گۆڕینی نرخ دواتر حیسابی کۆن نەگۆڕێت */
{ const save0 = KS.db.save; KS.db.save = function (recs, o) { const L = [].concat(recs).filter(Boolean), ch = L.filter(r => ['sale', 'purchase', 'voucher'].includes(r.t) && r.id && get(r.id) && KS.curOf(r) !== KS.curOf(get(r.id))).map(r => r.id); const out = save0.call(this, L.map(r => r.t === 'payment' && !r.del && !(+r.rate > 0) && KS.cross(r) ? { ...r, rate: KS.rate() } : r), o); if (ch.length) { const P = all('payment').filter(p => !(+p.rate > 0) && (ch.includes(p.sale) || ch.includes(p.purchase) || ch.includes(p.voucher)) && KS.cross(p)); if (P.length) save0.call(this, P.map(p => ({ ...p, rate: KS.rate() })), o); } return out; }; }
KS.hasUsd = () => ucy ??= KS.two() && ['sale', 'payment', 'purchase', 'quote', 'voucher'].some(t => all(t).some(r => KS.curOf(r) !== KS.base()));
let ucy = null; KS.db.subs.add(() => { ucy = null; });
/* کاڵای لیستی نرخ بە دراوی فرۆشەکە */
KS.prodIn = (p, pl, to) => KS.curOf(pl) === KS.curOf(to) ? p : { ...p, price: KS.round(KS.conv(p.price, pl, to), to), ...(p.cost ? { cost: KS.round(KS.conv(p.cost, pl, to), to) } : {}) };
KS.saleTotal = r => KS.totals(r).total;
KS.due = r => KS.round((r.t === 'sale' ? KS.totals(r).total : +r.amount || 0) - KS.paid(r), r);
KS.shootDate = r => get(r.shoot)?.date || '';
KS.stepDate = (st, r) => { if (st.due === 'date') return st.date || r.invDate || r.date; const base = st.due === 'inv' ? (r.invDate || D.today()) : KS.shootDate(r) || r.invDate || D.today(), n = (+st.n || 0) * (st.due === 'before' ? -1 : 1); return st.unit === 'm' ? D.addM(base, n) : D.add(base, n * (st.unit === 'w' ? 7 : 1)); };
KS.instalments = r => {
  const total = KS.saleTotal(r); let left = total, paid = KS.paid(r);
  const st = r.sched?.length ? r.sched : [{ due: 'inv', n: KS.S().invDays, unit: 'd', kind: 'rem', value: 100 }];
  const out = st.map(s => { let a = s.kind === 'fix' ? +s.value || 0 : s.kind === 'tot' ? total * (+s.value || 0) / 100 : left * (+s.value || 0) / 100; a = KS.round(total >= 0 ? Math.min(a, left) : Math.max(a, left), r); left = KS.round(left - a, r); return { date: KS.stepDate(s, r), amount: a }; });
  if (Math.abs(left) > .004) out.push({ date: out[out.length - 1].date, amount: left, extra: 1 });
  out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  out.forEach(o => { const p = total >= 0 ? Math.min(Math.max(paid, 0), o.amount) : Math.max(Math.min(paid, 0), o.amount); o.paid = KS.round(p, r); paid = KS.round(paid - p, r); o.left = KS.round(o.amount - o.paid, r); o.late = !!r.invDate && o.left > 0 && o.date < D.today(); });
  return out;
};
KS.saleState = r => { if (!r.invDate) return 'new'; const t = KS.saleTotal(r), d = KS.due(r); if (t < 0) return d < 0 ? 'credit' : 'paid'; if (d <= 0) return d < 0 ? 'over' : 'paid'; return KS.instalments(r).some(i => i.late) ? 'late' : KS.paid(r) ? 'part' : 'wait'; };
KS.SS = { new: _t('پسوولە نەکراوە'), wait: _t('چاوەڕێی پارە'), part: _t('بەشێکی دراوە'), late: _t('دواکەوتووە'), paid: _t('دراوە'), credit: _t('قەرزی کڕیار لەسەر ئێمە'), over: _t('زیادە دراوە') };
/* دۆخی کارەکە: دانراو، لە چاپخانە، ئامادە، تەواو. تۆمارە کۆنەکان لە دۆخی بڕگەکانیانەوە دەخوێنرێنەوە */
KS.saleSt = r => { if (r.st) return r.st; const o = (r.items || []).map(i => i.order).filter(Boolean); if (!o.length) return 'placed'; return o.every(x => x === 'given') ? 'done' : o.every(x => x === 'here' || x === 'given') ? 'ready' : !r.imp && o.every(x => x !== 'todo') ? 'lab' : 'placed'; };
KS.saleAt = (r, st) => { const o = { placed: 'todo', lab: 'ordered', ready: 'here', done: 'given' }[st]; return { ...r, st, items: (r.items || []).map(i => i.order ? { ...i, order: o } : i) }; };
KS.setSaleSt = (id, st) => KS.db.save(KS.saleAt(get(id), st));
KS.dueDate = r => KS.instalments(r).find(i => i.left > 0)?.date || r.invDate;
KS.buyState = r => KS.due(r) <= 0 ? 'paid' : (r.due || r.date) < D.today() ? 'late' : 'wait';
KS.voucherLeft = v => KS.round((+v.value || 0) - (ix().v[v.id] || 0), v);
KS.voucherState = v => KS.voucherLeft(v) <= 0 ? _t('بەکارهات') : v.expiry && v.expiry < D.today() ? _t('بەسەرچوو') : _t('کارا');
KS.priceListFor = r => get(r.priceList) || get(get(r.shoot)?.priceList) || get(get(get(r.shoot)?.shootType)?.priceList) || KS.def('priceList') || all('priceList')[0];
KS.brandFor = r => { const s = r?.t === 'shoot' ? r : get(r?.shoot); return get(s?.brand) || get(get(s?.shootType)?.brand) || KS.def('brand') || all('brand')[0] || { name: KS.S().biz, color: '#8a1538' }; };
KS.contactOf = r => r.t === 'contact' ? r : get(r.contact) || get((r.t === 'shoot' ? r : get(r.shoot))?.people?.[0]?.contact);
/* فرۆشیار: خودی ئەو کەسەی چووەتە ژوورەوە، ئەگەر نا ئەوەی لەم دواییانەدا زۆرترین فرۆشی کردووە */
KS.seller = () => { if (get(KS.me?.resource)) return KS.me.resource; const m = {}; all('sale').slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 60).forEach(r => { if (r.staff) m[r.staff] = (m[r.staff] || 0) + 1; }); return Object.keys(m).sort((a, b) => m[b] - m[a]).find(get); };
const curFor = x => { const c = KS.curOf(KS.priceListFor(x)); return KS.two() && c !== KS.base() ? { cur: c } : {}; };
KS.newSale = x => { const s = get(x.shoot), ty = get(s?.shootType), first = !all('sale').some(r => r.shoot && r.shoot === x.shoot); const tp = get(first ? ty?.payTpl : ty?.payTpl2 || ty?.payTpl) || KS.def('payTpl'); return KS.blank('sale', { contact: s?.people?.[0]?.contact, staff: KS.seller() || s?.staff, photog: s && KS.phs(s)[0], ph2: s && KS.phs(s).slice(1), priceList: KS.priceListFor(x)?.id, sched: tp ? structuredClone(tp.steps || []) : [], payTpl: tp?.id, items: [], ...curFor(x), ...x }); };
KS.newQuote = x => { const s = get(x.shoot); return KS.blank('quote', { contact: s?.people?.[0]?.contact, priceList: KS.priceListFor(x)?.id, items: [], ref: KS.nextNo('quote'), ...curFor(x), ...x }); };
/* پسوولەکردن: ژمارە وەردەگرێت، بیرخستنەوەکان خشتە دەکات، و کارەکانی فرۆش زیاد دەکات */
KS.invoice = (id, date) => KS.db.tx(() => {
  let r = get(id); if (r.invDate) return r;
  r = KS.db.save({ ...r, invDate: date || D.today(), ref: r.ref || KS.nextNo('inv') });
  const tp = get(r.payTpl); if (tp?.rem?.length && KS.saleTotal(r) > 0) KS.instalments(r).forEach((i, n) => tp.rem.forEach(m => { const tpl = get(m.tpl); if (tpl) KS.db.save(KS.msgFrom(tpl, r, { date: D.add(i.date, +m.n || 0), status: 'sched', remSale: r.id, remN: n })); }));
  KS.log(r, _t`پسوولەی ${r.ref} دروستکرا بە بڕی ${KS.money(KS.saleTotal(r), r)}`);
  const wf = all('workflow').find(w => w.base === 'sale' && w.def); if (wf) KS.applyWf(wf.id, r, r.invDate);
  return r;
});
KS.credit = id => KS.db.tx(() => {
  const r = get(id), left = KS.due(r); const n = KS.db.save({ ...KS.blank('sale'), contact: r.contact, shoot: r.shoot, name: _t('گەڕاندنەوەی پسوولەی ') + r.ref, creditOf: r.id, cur: r.cur, items: structuredClone(r.items || []).map(i => ({ ...i, price: -i.price, cost: -(i.cost || 0), order: '' })), disc: r.disc, sched: [], invDate: D.today(), ref: KS.nextNo('inv') });
  if (left > 0) KS.db.save([{ ...KS.blank('payment'), sale: r.id, cur: r.cur, contact: r.contact, amount: left, method: 'credit', notes: n.ref }, { ...KS.blank('payment'), sale: n.id, cur: r.cur, contact: r.contact, amount: -left, method: 'credit', notes: r.ref }]);
  KS.log(r, _t`پسوولەی گەڕاندنەوەی ${n.ref} دروستکرا`); return n;
});
KS.log = (r, text, x = {}) => KS.db.save({ t: 'log', kind: 'auto', lt: r.t, lid: r.id, text, at: D.today() + ' ' + D.now(), who: KS.me?.name || '', ...x });

/* ---------- کارڕەوت ---------- */
KS.applyWf = (wid, r, base) => KS.db.tx(() => {
  const w = get(wid); if (!w || !base) return 0; const link = { lt: r.t, lid: r.id, wf: w.id, wfBase: w.base, wfOff: 0 };
  const con = KS.contactOf(r)?.id, sh = r.t === 'shoot' ? r.id : r.shoot;
  (w.steps || []).forEach(s => { const date = D.add(base, +s.offset || 0), L = { ...link, wfOff: +s.offset || 0 };
    if (s.kind === 'msg' || s.kind === 'form') { const tp = get(s.tpl); if (tp) KS.db.save(KS.msgFrom(tp, r, { ...L, date, time: s.time || '09:00', status: 'sched', form: s.kind === 'form' ? s.form : undefined })); }
    else if (s.kind === 'appt') { const a = get(s.apptType); KS.db.save({ ...KS.blank('appointment'), ...L, name: s.name || '', apptType: s.apptType, date, time: s.time || '12:00', dur: a?.dur || 60, conf: false, contact: con, shoot: sh, res: a?.res || [] }); }
    else if (s.kind === 'note') KS.db.save({ t: 'log', kind: 'note', lt: r.t, lid: r.id, text: s.name, at: date });
    else KS.db.save({ t: 'task', ...L, name: s.name || w.name, due: date, cat: s.cat, staff: s.staff || (r.t === 'shoot' ? r.staff || get(r.shootType)?.staff : undefined) }); });
  return (w.steps || []).length;
});
KS.wfFor = (shoot, base) => { const ty = get(shoot.shootType), k = { enq: 'wfEnq', conf: 'wfConf', shoot: 'wfShoot' }[base]; return get(ty?.[k]) || all('workflow').find(w => w.base === base && w.def); };
KS.pending = (r, base) => [...all('task').filter(x => x.lid === r.id && !x.done), ...all('msg').filter(x => x.lid === r.id && x.status === 'sched')].filter(x => !base || x.wfBase === base);
/* گواستنەوەی بەروار: ئەو کارانەی هێشتا نەکراون لەگەڵی دەگوازرێنەوە */
KS.shift = (r, base, to) => { const p = KS.pending(r, base); KS.db.save(p.map(x => x.t === 'task' ? { ...x, due: D.add(to, x.wfOff) } : { ...x, date: D.add(to, x.wfOff) })); return p.length; };
KS.setStatus = (id, st, o = {}) => KS.db.tx(() => {
  const r = get(id); if (!r || r.status === st) return r; const was = r.status;
  const n = KS.db.save({ ...r, status: st, confirmDate: st === 'conf' && !r.confirmDate ? D.today() : r.confirmDate, cancelReason: st === 'canc' ? o.reason || r.cancelReason : r.cancelReason });
  KS.log(n, _t`دۆخ گۆڕدرا لە «${KS.ST[was]}» بۆ «${KS.ST[st]}»` + (o.reason ? _t`. هۆکار: ${o.reason}` : ''));
  if (o.clear) KS.db.del(KS.pending(n, o.clear === 'all' ? null : 'enq').map(x => x.id));
  if (st === 'conf' && o.wf !== false) { const a = KS.wfFor(n, 'conf'), b = KS.wfFor(n, 'shoot'); if (a) KS.applyWf(a.id, n, D.today()); if (b && n.date) KS.applyWf(b.id, n, n.date); }
  return n;
});

/* ---------- نامە و تاگەکانی ناو دەق ---------- */
const nextA = c => all('appointment').filter(a => a.contact === c?.id && a.date >= D.today()).sort((a, b) => a.date < b.date ? -1 : 1)[0];
KS.MT = {
  'ناوی_کڕیار': c => c.con?.company ? c.con.companyName : c.con?.first, 'ناوی_تەواوی_کڕیار': c => c.con && KS.title(c.con), 'نازناوی_کڕیار': c => c.con?.title, 'مۆبایلی_کڕیار': c => c.con?.phone, 'ئیمەیڵی_کڕیار': c => c.con?.email, 'ناونیشانی_کڕیار': c => c.con?.address, 'شاری_کڕیار': c => c.con?.city, 'ناوی_سەرگروپ': c => KS.title(get(c.con?.head)),
  'ناوی_گرتن': c => KS.title(c.sh), 'جۆری_گرتن': c => get(c.sh?.shootType)?.name, 'بەرواری_گرتن': c => D.fmt(c.sh?.date, 1), 'کاتی_گرتن': c => D.time(c.sh?.time), 'شوێنی_گرتن': c => c.sh?.location, 'ژمارەی_گرتن': c => c.sh?.ref, 'بەستەری_گەلەری': c => c.sh?.gallery, 'وشەی_گەلەری': c => c.sh?.galleryPass, 'ڕۆژ_ماوە_بۆ_گرتن': c => c.sh?.date && KS.num(D.diff(c.sh.date, D.today())), 'داواکارییەکانی_گرتن': c => (c.sh?.requests || []).map(r => '- ' + r.text).join('\n'), 'خشتەی_ڕۆژ': c => KS.sched(c.sh).map(r => `${D.time(r.time)} ${r.text}`).join('\n'),
  'بەرواری_چاوپێکەوتن': c => D.fmt((c.ap || nextA(c.con))?.date, 1), 'کاتی_چاوپێکەوتن': c => D.time((c.ap || nextA(c.con))?.time), 'شوێنی_چاوپێکەوتن': c => (c.ap || nextA(c.con))?.location, 'بەستەری_چاوپێکەوتن': c => (c.ap || nextA(c.con))?.url,
  'ژمارەی_پسوولە': c => c.sa?.ref, 'کۆی_پسوولە': c => c.sa && KS.money(KS.saleTotal(c.sa), c.sa), 'بڕی_دراو': c => c.sa && KS.money(KS.paid(c.sa), c.sa), 'بڕی_ماوە': c => c.sa && KS.money(KS.due(c.sa), c.sa), 'قیستی_داهاتوو': c => { const i = c.sa && KS.instalments(c.sa).find(x => x.left > 0); return i && KS.money(i.left, c.sa); }, 'وادەی_پارەدان': c => c.sa && D.fmt(KS.dueDate(c.sa), 1), 'بڕگەکانی_پسوولە': c => (c.sa?.items || []).map(i => `- ${i.name} × ${KS.num(i.qty)}: ${KS.money(i.qty * i.price, c.sa)}`).join('\n'),
  'کۆی_نرخنامە': c => c.qu && KS.money(KS.saleTotal(c.qu), c.qu), 'ژمارەی_نرخنامە': c => c.qu?.ref,
  'ناوی_کارەکەم': c => c.br.name || KS.S().biz, 'مۆبایلی_کارەکەم': c => c.br.phone, 'ناونیشانی_کارەکەم': c => c.br.address, 'زانیاری_پارەدان': c => c.br.payInfo, 'بەرواری_ئەمڕۆ': () => D.fmt(D.today(), 1), 'بەستەری_فۆرم': c => c.formUrl
};
for (const k in window.KS_TOK || {}) KS.MT[KS_TOK[k]] = KS.MT[k];
KS.cl = () => KS.S().clientLang === 'en' ? 'en' : 'ku';
KS.ctx = r => { const o = r || {}, sh = o.t === 'shoot' ? o : get(o.shoot) || (o.lt === 'shoot' ? get(o.lid) : null); const src = o.lid && o.t === 'msg' ? get(o.lid) : o; const sales = sh ? all('sale').filter(s => s.shoot === sh.id && s.invDate) : [];
  return { con: KS.contactOf(o) || (src && src !== o ? KS.contactOf(src) : null) || KS.contactOf(sh || {}), sh, ap: src?.t === 'appointment' ? src : null, sa: src?.t === 'sale' ? src : sales.find(s => KS.due(s) > 0) || sales[0], qu: src?.t === 'quote' ? src : sh ? all('quote').find(q => q.shoot === sh.id) : null, br: KS.brandFor(o.t === 'shoot' ? o : sh || o) }; };
KS.merge = (text, r, x = {}) => KS_I.in(KS.cl(), () => { const c = { ...KS.ctx(r), ...x }; return String(text || '').replace(/%([^%\n]{2,40})%/g, (m, k) => { if (k in KS.MT) return KS.MT[k](c) || ''; const f = all('customField').find(f => f.name.replace(/\s+/g, '_') === k); if (f) { const v = (f.on === 'shoot' ? c.sh : c.con)?.['c_' + f.id]; return f.kind === 'date' ? D.fmt(v, 1) : f.kind === 'money' ? KS.money(v) : f.kind === 'bool' ? (v ? _t('بەڵێ') : _t('نەخێر')) : v || ''; } return m; }); });
KS.tagNames = () => [...Object[KS_I.en ? 'values' : 'keys'](KS_TOK), ...all('customField').map(f => f.name.replace(/\s+/g, '_'))];
/* نامەی خشتەکراو تاگەکانی تا کاتی ناردن دەهێڵێتەوە بۆ ئەوەی زانیاریی نوێ بەکار بهێنێت */
KS.msgFrom = (tp, r, x = {}) => ({ ...KS.blank('msg'), tpl: tp.id, ch: tp.ch, subject: tp.subject || '', body: tp.body, contact: KS.contactOf(r)?.id, shoot: r.t === 'shoot' ? r.id : r.shoot, lt: r.t, lid: r.id, ...x });
KS.dueMsgs = () => all('msg').filter(m => m.status === 'sched' && (m.date < D.today() || (m.date === D.today() && (m.time || '') <= D.now())) && !(m.remSale && (!get(m.remSale) || !(KS.instalments(get(m.remSale))[m.remN]?.left > 0))));
/* ژمارەی نووسراو دەکاتە +964… ئەگەر ژمارەی وڵاتێکی تر یان دەقێکی تر بوو، وەکو خۆی دەیهێڵێتەوە */
KS.tel = v => { v = (v || '').trim(); let s = KS.undig(v); if (/^\+?(964)?$/.test(s)) return ''; if (!/^[\d\s+().-]+$/.test(s)) return v; s = s.replace(/[^\d+]/g, '').replace(/^(\d+)\+964$/, '$1'); s = s.slice(Math.max(0, s.lastIndexOf('+'))).replace(/^00/, '+').replace(/^964(?=\d{10}$)/, '+964'); if (/^0\d{8,10}$/.test(s)) s = '+964' + s.slice(1); else if (/^7\d{9}$/.test(s)) s = '+964' + s; if (s.startsWith('+964')) return '+964' + s.slice(4).replace(/^(00)?964(?=\d{10}$)/, '').replace(/^0+/, ''); return s[0] === '+' ? s : v; };
KS.phone = p => { let s = KS.undig(p).replace(/[^\d+]/g, ''); if (s.startsWith('+')) return s.slice(1); if (s.startsWith('00')) return s.slice(2); if (s.startsWith('0')) return '964' + s.slice(1); return s.length === 10 && s[0] === '7' ? '964' + s : s; };
KS.sendUrl = m => { const c = get(m.contact), b = KS.merge(m.body, m), e = encodeURIComponent; return m.ch === 'wa' ? (c?.phone ? `https://wa.me/${KS.phone(c.phone)}?text=${e(b)}` : '') : m.ch === 'sms' ? (c?.phone ? `sms:+${KS.phone(c.phone)}?body=${e(b)}` : '') : m.ch === 'email' ? (c?.email ? `mailto:${e(c.email).replace('%40', '@')}?subject=${e(KS.merge(m.subject, m))}&body=${e(b)}` : '') : ''; };
KS.markSent = id => { const m = get(id); return KS.db.save({ ...m, status: 'sent', body: KS.merge(m.body, m), subject: KS.merge(m.subject, m), sentAt: D.today() + ' ' + D.now() }); };

/* ---------- ڕۆژژمێر ---------- */
let evc = null;
KS.sched = s => (s?.schedule || []).slice().sort((a, b) => ((a.date || s.date || '') + (a.time || '')) < ((b.date || s.date || '') + (b.time || '')) ? -1 : 1);
KS.events = () => {
  if (evc) return evc; const out = [];
  const push = (r, x) => { x.s = x.all ? 0 : D.mins(x.time); x.e = x.all ? 1440 : x.s + (+x.dur || 60); out.push({ r, res: r.res || [], who: [...new Set([r.staff, ...(r.res || [])].filter(Boolean))], ...x }); };
  all('shoot').forEach(r => { if (r.status === 'canc') return; const ty = get(r.shootType), b = { color: KS.safeColor(ty?.color), conf: r.status !== 'enq', kind: 'shoot', buf: +ty?.buffer || 0 }; if (r.date) { push(r, { ...b, title: KS.title(r), date: r.date, time: r.time, dur: r.dur, all: !r.time, loc: r.location }); /* گرتنی چەند ڕۆژە لە هەر ڕۆژێکدا دیارە */ if (r.dur > 1440) for (let i = 1, e = (r.time ? D.mins(r.time) : 0) + +r.dur; i < 31 && i * 1440 < e; i++) { const w = e - i * 1440; push(r, { ...b, title: KS.title(r), date: D.add(r.date, i), time: w >= 1440 ? '' : '00:00', dur: w, all: w >= 1440, loc: r.location, di: i }); } } (r.sessions || []).forEach((s, i) => s.date && push(r, { ...b, title: (s.title ? s.title + ': ' : '') + KS.title(r), date: s.date, time: s.time, dur: s.dur, all: !s.time, si: i, loc: s.location })); });
  all('appointment').forEach(r => { if (!r.date) return; const ty = get(r.apptType); push(r, { kind: 'appt', title: KS.title(r) + (KS.linkName(r) ? ': ' + KS.linkName(r) : ''), date: r.date, time: r.time, dur: r.dur, all: !r.time, conf: !!r.conf, color: ty ? KS.safeColor(ty.color) : '#4a5568', buf: +ty?.buffer || 0, loc: r.location }); });
  all('calitem').forEach(r => { if (!r.date) return; const n = Math.min(Math.max(r.end ? D.diff(r.end, r.date) : 0, 0), 366); for (let i = 0; i <= n; i++) push(r, { kind: r.kind, title: KS.title(r), date: D.add(r.date, i), time: r.time, dur: r.dur, all: r.allDay !== false, conf: true, color: r.kind === 'off' ? '#4b4b52' : '#9a9aa2' }); });
  out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.s - b.s);
  const day = {}; out.forEach(e => (day[e.date] ??= []).push(e));
  const S = KS.S(), ds = D.mins(S.dayStart), de = D.mins(S.dayEnd);
  for (const k in day) { const L = day[k].filter(e => e.kind !== 'note'); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; /* ستۆدیۆ لە هەمان کاتدا چەندین کڕیاری هەیە، بۆیە تەنیا بەرکەوتن لەگەڵ مۆڵەت و پشوو ئاگاداری دەدات */ if ((a.kind === 'off') === (b.kind === 'off')) continue; if (a.s < b.e + (b.all ? 0 : b.buf || 0) && b.s < a.e + (a.all ? 0 : a.buf || 0) && !(a.all && a.kind !== 'off') && !(b.all && b.kind !== 'off') && (a.kind === 'off' && !a.who.length || b.kind === 'off' && !b.who.length || !a.who.length && !b.who.length || a.who.some(x => b.who.includes(x)))) { (a.clash ??= []).push(b); (b.clash ??= []).push(a); } } L.forEach(e => { if ((e.kind === 'shoot' || e.kind === 'appt') && !e.all) e.ooh = e.s < ds || e.e > de || (S.offDays || []).includes(D.parse(k).getDay()); }); }
  return evc = Object.assign(out, { day });
};
KS.eventsOn = d => KS.events().day[d] || [];
/* کاتە بەتاڵەکان بۆ کاتگرتنی کڕیار */
KS.busy = (cal, from, to) => [...KS.events().filter(e => e.date >= from && e.date <= to && e.kind !== 'note' && (!cal.res?.length || !e.res.length || e.res.some(x => cal.res.includes(x)))).map(e => ({ d: e.date, s: e.s, e: e.e + (e.all ? 0 : e.buf || 0) })), ...all('inbox').filter(i => i.status === 'new' && i.ans?.slot?.d >= from).map(i => ({ d: String(i.ans.slot.d), s: +i.ans.slot.s, e: +i.ans.slot.e }))];
KS.slots = (c, day, busy, now = new Date()) => { const ds = D.diff(day, D.iso(now)); if (ds < 0 || ds > (+c.maxD || 60)) return []; const wd = D.parse(day).getDay(), ov = (a, b, x, y) => a < y && x < b; const open = [...(c.weekly || []).filter(w => +w.day === wd), ...(c.extra || []).filter(w => w.date === day)], shut = (c.block || []).filter(w => w.date === day).map(w => ({ s: D.mins(w.from), e: D.mins(w.to) })).concat((busy || []).filter(b => b.d === day)); const min = now.getTime() + (+c.minH || 0) * 36e5, out = new Set(); open.forEach(w => { for (let t = D.mins(w.from); t + (+c.dur || 60) <= D.mins(w.to); t += Math.max(5, +c.step || 60)) { const end = t + (+c.dur || 60) + (+c.buffer || 0); if (D.parse(day).getTime() + t * 6e4 < min) continue; if (!shut.some(b => ov(t, end, b.s, b.e))) out.add(t); } }); return [...out].sort((a, b) => a - b); };

/* ---------- خانە حیسابکراوەکان بۆ گەڕان، لیست و ڕاپۆرت ---------- */
const C = (k, l, f, get, x = {}) => ({ k, l, f, get, calc: 1, ...x });
/* پەیوەندییەکان: بۆ هەر تۆمارێک ئەوانەی پێیەوە بەستراون، بە خێرایی */
let rx = {}; KS.db.subs.add(() => rx = {});
KS.rel = (t, k) => rx[t + '.' + k] ??= (() => { const m = new Map(), add = (id, r) => { if (!id) return; const a = m.get(id); a ? a.includes(r) || a.push(r) : m.set(id, [r]); }; all(t).forEach(r => t === 'shoot' && k === 'contact' ? (r.people || []).forEach(p => add(p.contact, r)) : add(r[k], r)); return m; })();
const sales = r => KS.rel('sale', r.t).get(r.id) || [], buys = r => KS.rel('purchase', r.t).get(r.id) || [];
const tasksOf = r => (KS.rel('task', 'lid').get(r.id) || []).filter(x => !x.done);
const inv = r => KS.bag(sales(r).filter(s => s.invDate), s => KS.totals(s).total);
const openT = C('_tasks', _t('کاری تەواونەکراو'), 'num', r => tasksOf(r).length);
const shootF = [C('_sst', _t('دۆخی گرتن'), 'sel', r => get(r.shoot)?.status, { o: Object.entries(KS.ST) }), C('_sty', _t('جۆری گرتن'), 'ref', r => get(r.shoot)?.shootType, { ref: 'shootType' }), C('_sd', _t('بەرواری گرتن'), 'date', r => get(r.shoot)?.date), C('_ssrc', _t('سەرچاوەی داواکاری'), 'text', r => get(r.shoot)?.source)];
const curC = () => C('cur', _t('دراو'), 'sel', KS.curOf, { o: KS.CURO });
KS.CALC = {
  contact: [C('_name', _t('ناوی تەواو'), 'text', r => KS.title(r)), C('_shoots', _t('ژمارەی گرتن'), 'num', r => (KS.rel('shoot', 'contact').get(r.id) || []).length), C('_inv', _t('کۆی پسوولەکان'), 'money', inv), C('_due', _t('قەرزی ماوە'), 'money', r => KS.bag(sales(r).filter(s => s.invDate), KS.due)), openT],
  shoot: [C('_name', _t('سەردێڕ'), 'text', r => KS.title(r)), C('_client', _t('کڕیار'), 'text', r => KS.title(get(r.people?.[0]?.contact))), C('_quoted', _t('کۆی نرخنامە'), 'money', r => KS.bag((KS.rel('quote', 'shoot').get(r.id) || []).filter(q => q.status !== 'rej'), q => KS.saleTotal(q))), C('_inv', _t('کۆی پسوولە'), 'money', inv), C('_paid', _t('پارەی وەرگیراو'), 'money', r => KS.bag(sales(r), KS.paid)), C('_due', _t('ماوە'), 'money', r => KS.bag(sales(r).filter(s => s.invDate), KS.due)), C('_buy', _t('خەرجی'), 'money', r => KS.bag(buys(r), p => p.amount)), C('_profit', _t('قازانج'), 'money', r => KS.bag(sales(r).filter(s => s.invDate), s => KS.totals(s).net).minus(KS.bag(buys(r), p => p.amount - (p.tax || 0)))), openT, C('_age', _t('تەمەنی داواکاری (ڕۆژ)'), 'num', r => r.enquiryDate ? D.diff(D.today(), r.enquiryDate) : 0), C('_order', _t('بەرهەمی داواکراو یان چاوەڕوان'), 'num', r => sum(sales(r), s => (s.items || []).filter(i => ['todo', 'ordered'].includes(i.order)).length))],
  sale: [C('_name', _t('سەردێڕ'), 'text', r => KS.title(r)), C('ref', _t('ژمارەی پسوولە'), 'text', r => r.ref), C('invDate', _t('بەرواری پسوولە'), 'date', r => r.invDate), C('_state', _t('دۆخ'), 'sel', KS.saleState, { o: Object.entries(KS.SS) }), C('_st', _t('دۆخی فرۆش'), 'sel', KS.saleSt, { o: Object.entries(KS.SST) }), C('_total', _t('کۆ'), 'money', KS.saleTotal), C('_tax', _t('باج'), 'money', r => KS.totals(r).tax), C('_paid', _t('دراوە'), 'money', KS.paid), C('_due', _t('ماوە'), 'money', r => r.invDate ? KS.due(r) : 0), C('_duedate', _t('وادە'), 'date', r => r.invDate ? KS.dueDate(r) : ''), C('_profit', _t('قازانج'), 'money', r => KS.totals(r).profit), curC(), ...shootF],
  quote: [C('_name', _t('ناونیشانی تەواو'), 'text', r => KS.title(r)), C('_total', _t('کۆ'), 'money', KS.saleTotal), C('_profit', _t('قازانجی چاوەڕوانکراو'), 'money', r => KS.totals(r).profit), curC(), ...shootF],
  purchase: [curC(), C('_paid', _t('دراوە'), 'money', KS.paid), C('_due', _t('ماوە'), 'money', KS.due), ...shootF],
  payment: [C('_who', _t('لایەن'), 'text', r => [KS.payWho(r), KS.idInfo(KS.db.get(r.sale))?.no].filter(Boolean).join(' • ')), C('_signed', _t('بڕ بە ئاراستە'), 'money', r => r.dir === 'out' ? -r.amount : +r.amount), curC()],
  voucher: [curC(), C('_left', _t('ماوە'), 'money', KS.voucherLeft), C('_state', _t('دۆخ'), 'text', KS.voucherState)], appointment: [C('_name', _t('ناونیشانی تەواو'), 'text', r => KS.title(r))], task: [C('_link', _t('پەیوەستە بە'), 'text', r => KS.title(get(r.lid)))], msg: [], mileage: [C('_total', _t('کۆ'), 'money', r => KS.round(r.km * r.rate))]
};
KS.qf = t => { const c = KS.CALC[t] || [], ks = new Set(c.map(x => x.k)); return [...c.filter(x => !['_profit', '_buy'].includes(x.k) || KS.can('sum')), ...KS.fields(t).filter(f => !f.noq && !['img', 'imgs', 'list'].includes(f.f) && !ks.has(f.k))]; };
KS.val = (r, f) => f.get ? f.get(r) : r[f.k];
KS.show = (r, f) => { const v = KS.val(r, f); if (v == null || v === '') return ''; switch (f.f) { case 'money': return KS.money(v, r); case 'num': return KS.num(v); case 'date': return f.ui === 'bday' && v.startsWith('1604') ? D.parse(v).getDate() + ' ' + D.months[+v.slice(5, 7) - 1] : D.fmt(v); case 'time': return D.time(v); case 'bool': return v ? _t('بەڵێ') : _t('نەخێر'); case 'ref': return KS.title(get(v)); case 'refs': return v.map(x => KS.title(get(x))).filter(Boolean).join(_t('، ')); case 'sel': return ((typeof f.o === 'function' ? f.o() : f.o).find(o => o[0] === v) || [])[1] || ''; default: return String(v); } };
KS.OPS = {
  text: [['has', _t('تێیدایە')], ['nhas', _t('تێیدا نییە')], ['is', _t('یەکسانە بە')], ['empty', _t('بەتاڵە')], ['full', _t('بەتاڵ نییە')]], num: [['eq', _t('یەکسانە بە')], ['gt', _t('گەورەترە لە')], ['lt', _t('بچووکترە لە')], ['ne', _t('یەکسان نییە بە')]],
  date: [['on', _t('لە ڕۆژی')], ['after', _t('دوای')], ['before', _t('پێش')], ['last', _t('لە ماوەی … ڕۆژی ڕابردوودا')], ['next', _t('لە ماوەی … ڕۆژی داهاتوودا')], ['older', _t('کۆنترە لە … ڕۆژ')], ['tm', _t('ئەم مانگە')], ['lm', _t('مانگی ڕابردوو')], ['ty', _t('ئەم ساڵە')], ['ly', _t('ساڵی ڕابردوو')], ['fy', _t('ئەم ساڵە داراییە')], ['lfy', _t('ساڵی دارایی ڕابردوو')], ['empty', _t('بەتاڵە')], ['full', _t('بەتاڵ نییە')]],
  bool: [['yes', _t('بەڵێ')], ['no', _t('نەخێر')]], ref: [['is', _t('یەکسانە بە')], ['ne', _t('یەکسان نییە بە')], ['empty', _t('بەتاڵە')], ['full', _t('بەتاڵ نییە')]], refs: [['has', _t('تێیدایە')], ['nhas', _t('تێیدا نییە')], ['empty', _t('بەتاڵە')], ['full', _t('بەتاڵ نییە')]]
};
KS.opKind = f => ['num', 'money'].includes(f.f) ? 'num' : f.f === 'date' ? 'date' : f.f === 'bool' ? 'bool' : f.f === 'refs' ? 'refs' : f.f === 'ref' || f.f === 'sel' ? 'ref' : 'text';
KS.fyStart = (y0 = 0) => { const m = KS.S().fy || 1, n = new Date(); let y = n.getFullYear() + y0; if (n.getMonth() + 1 < m) y--; return `${y}-${String(m).padStart(2, '0')}-01`; };
let rc = {}; KS.range = op => { const t = D.today(), key = t + KS.S().fy; if (rc.key !== key) rc = { key, v: ranges(t) }; return rc.v[op]; };
const ranges = t => { const y = +t.slice(0, 4), m0 = t.slice(0, 8) + '01', q0 = D.addM(`${y}-01-01`, Math.floor((+t.slice(5, 7) - 1) / 3) * 3), f = KS.fyStart(); let fq = f; while (D.addM(fq, 3) <= t) fq = D.addM(fq, 3); const q = a => [a, D.add(D.addM(a, 3), -1)]; return { tq: q(q0), lq: q(D.addM(q0, -3)), tfq: q(fq), lfq: q(D.addM(fq, -3)), ny: [`${y + 1}-01-01`, `${y + 1}-12-31`], tm: [m0, D.add(D.addM(m0, 1), -1)], lm: [D.addM(m0, -1), D.add(m0, -1)], ty: [`${y}-01-01`, `${y}-12-31`], ly: [`${y - 1}-01-01`, `${y - 1}-12-31`], fy: [KS.fyStart(), D.add(D.addM(KS.fyStart(), 12), -1)], lfy: [KS.fyStart(-1), D.add(KS.fyStart(), -1)] }; };
const low = s => KS.norm(String(s ?? ''));
KS.norm = s => KS.undig(s).toLowerCase().replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/[ڕ]/g, 'ر').replace(/ڵ/g, 'ل').replace(/ھ|ه‌|ة/g, 'ە').replace(/\u200c/g, '').trim();
KS.test = (r, q, F) => {
  if (q.items) { if (!q.items.length) return true; return q.op === 'or' ? q.items.some(x => KS.test(r, x, F)) : q.items.every(x => KS.test(r, x, F)); }
  const f = F[q.f]; if (!f) return true; const v = KS.val(r, f), x = q.v, o = q.o, mt = v == null || v === '' || (Array.isArray(v) && !v.length);
  if (o === 'empty') return mt; if (o === 'full') return !mt;
  switch (KS.opKind(f)) {
    case 'num': { const a = +v || 0, b = KS.toNum(x); return o === 'gt' ? a > b : o === 'lt' ? a < b : o === 'ne' ? a !== b : a === b; }
    case 'bool': return o === 'yes' ? !!v : !v;
    case 'ref': return o === 'ne' ? String(v ?? '') !== String(x ?? '') : String(v ?? '') === String(x ?? '');
    case 'refs': { const a = (v || []).includes(x); return o === 'nhas' ? !a : a; }
    case 'date': { if (mt) return false; const n = KS.toNum(x), t = D.today(); if (o === 'on') return v === x; if (o === 'after') return v > x; if (o === 'before') return v < x; if (o === 'last') return v <= t && v >= D.add(t, -n); if (o === 'next') return v >= t && v <= D.add(t, n); if (o === 'older') return v < D.add(t, -n); const g = KS.range(o); return v >= g[0] && v <= g[1]; }
    default: { const a = low(v), b = low(x); return o === 'is' ? a === b : o === 'nhas' ? !a.includes(b) : a.includes(b); }
  }
};
KS.run = (t, tree) => { const F = Object.fromEntries(KS.qf(t).map(f => [f.k, f])); return all(t).filter(r => KS.test(r, tree, F)); };
const cq = (id, t, name, f, extra) => ({ id, on: t, name, fn: f, ...extra }), inR = (d, k) => { if (!d) return false; const g = KS.range(k); return d >= g[0] && d <= g[1]; };
/* گرتنی پشتڕاستکراو یان تەواوبوو، ساڵیاد، و لیستە کاتییەکان */
const ok = r => r.status === 'conf' || r.status === 'done', unap = r => (KS.rel('appointment', r.t).get(r.id) || []).some(a => !a.conf && a.date >= D.today());
const ann = (r, n) => { if (!ok(r) || !r.date || !KS.yearly(get(r.shootType))) return false; const m = D.addM(D.today().slice(0, 8) + '01', n); return r.date.slice(5, 7) === m.slice(5, 7) && r.date.slice(0, 4) < m.slice(0, 4); };
const item = k => r => (r.items || []).some(i => i.order === k);
const per = (p, t, d) => [['td', _t('ئەمڕۆ')], ['yd', _t('دوێنێ')], ['tm', _t('ئەم مانگە')], ['lm', _t('مانگی ڕابردوو')], ['tq', _t('ئەم چارەکە ساڵە')], ['lq', _t('چارەکە ساڵی ڕابردوو')], ['ty', _t('ئەم ساڵە')], ['ly', _t('ساڵی ڕابردوو')], ['tfq', _t('ئەم چارەکە داراییە')], ['lfq', _t('چارەکی دارایی ڕابردوو')], ['fy', _t('ئەم ساڵە داراییە')], ['lfy', _t('ساڵی دارایی ڕابردوو')]].map(([k, l]) => cq(p + '-' + k, t, l, k === 'td' ? r => d(r) === D.today() : k === 'yd' ? r => d(r) === D.add(D.today(), -1) : r => inR(d(r), k)));
KS.stale = r => r.status === 'enq' && !!r.date && r.date < D.today();
KS.owed = r => KS.due(r) > 0 && KS.saleTotal(r) > 0;
/* ساڵیاد تەنیا بۆ ئەو جۆرانەیە کە ساڵانە یاد دەکرێنەوە، وەک زەماوەند */
KS.yearly = t => !!t && (t.anniv ?? /wedding|زەماوەند|هاوسەر|بووک/i.test(t.name || ''));
KS.QQ = [
  cq('s-all', 'shoot', _t('هەموو گرتنەکان'), () => true), cq('s-enq', 'shoot', _t('داواکارییە کراوەکان'), r => r.status === 'enq'), cq('s-stale', 'shoot', _t('داواکارییە کۆنبووەکان'), r => KS.stale(r)), cq('s-cur', 'shoot', _t('ئێستا لە کاردان'), r => r.status === 'conf' && (!r.date || r.date >= D.today())), cq('s-up', 'shoot', _t('داهاتوو'), r => r.date >= D.today() && r.status === 'conf'), cq('s-conf', 'shoot', _t('هێشتا تەواو نەبوون'), r => r.status === 'conf'), cq('s-td', 'shoot', _t('ئەمڕۆ'), r => r.date === D.today() && r.status === 'conf'), cq('s-tom', 'shoot', _t('سبەی'), r => r.date === D.add(D.today(), 1) && r.status === 'conf'), cq('s-ok', 'shoot', _t('پشتڕاستکراو یان تەواوبوو'), ok), cq('s-nos', 'shoot', _t('پشتڕاستکراو بێ فرۆش'), r => r.status === 'conf' && !sales(r).length), cq('s-unap', 'shoot', _t('چاوپێکەوتنی پشتڕاستنەکراو'), unap),
  cq('s-tm', 'shoot', _t('ئەم مانگە'), r => ok(r) && inR(r.date, 'tm')), cq('s-ly', 'shoot', _t('ساڵی ڕابردوو'), r => ok(r) && inR(r.date, 'ly')), cq('s-ty', 'shoot', _t('ئەم ساڵە'), r => ok(r) && inR(r.date, 'ty')), cq('s-ny', 'shoot', _t('ساڵی داهاتوو'), r => ok(r) && inR(r.date, 'ny')), cq('s-lfy', 'shoot', _t('ساڵی دارایی ڕابردوو'), r => ok(r) && inR(r.date, 'lfy')), cq('s-fy', 'shoot', _t('ئەم ساڵە داراییە'), r => ok(r) && inR(r.date, 'fy')), cq('s-an', 'shoot', _t('ساڵیادەکانی ئەم مانگە'), r => ann(r, 0)), cq('s-an2', 'shoot', _t('ساڵیادەکانی مانگی داهاتوو'), r => ann(r, 1)),
  cq('s-post', 'shoot', _t('دوای گرتن، تەواو نەبووە'), r => r.status === 'conf' && r.date && r.date < D.today()), cq('s-done', 'shoot', _t('تەواوبوو'), r => r.status === 'done'), cq('s-canc', 'shoot', _t('هەڵوەشاوە'), r => r.status === 'canc'), cq('s-blank', 'shoot', _t('گرتنی بەتاڵ'), r => !r.name && !r.date && !(r.people || []).length), cq('s-uns', 'shoot', _t('گرێبەستی واژوونەکراو'), r => (KS.rel('doc', 'shoot').get(r.id) || []).some(d => d.kind === 'contract' && d.status === 'pub')), cq('s-acc', 'shoot', _t('گرێبەست چاوەڕێی وەرگرتنە'), r => (KS.rel('doc', 'shoot').get(r.id) || []).some(d => d.kind === 'contract' && d.status === 'got')),
  cq('c-all', 'contact', _t('هەموو کڕیاران'), () => true), cq('c-cur', 'contact', _t('ئێستا لە کاردان'), r => (KS.rel('shoot', 'contact').get(r.id) || []).some(s => s.status === 'enq' || s.status === 'conf')), cq('c-bt', 'contact', _t('لەدایکبوونی ئەمڕۆ'), r => r.birthday && r.birthday.slice(5) === D.today().slice(5)), cq('c-bd', 'contact', _t('لەدایکبوونی ئەم مانگە'), r => r.birthday && r.birthday.slice(5, 7) === D.today().slice(5, 7)), cq('c-bn', 'contact', _t('لەدایکبوونی مانگی داهاتوو'), r => r.birthday && r.birthday.slice(5, 7) === D.addM(D.today().slice(0, 8) + '01', 1).slice(5, 7)), cq('c-unap', 'contact', _t('چاوپێکەوتنی پشتڕاستنەکراو'), unap), cq('c-owe', 'contact', _t('قەرزدارەکان'), r => sales(r).some(s => s.invDate && KS.due(s) > 0)), cq('c-co', 'contact', _t('کۆمپانیاکان'), r => r.company), cq('c-mail', 'contact', _t('ڕازی بە نامەی بازرگانی'), r => r.mailing), cq('c-dup', 'contact', _t('لەوانەیە دووبارە بن'), r => KS.dups(r).length), cq('c-blank', 'contact', _t('کڕیاری بەتاڵ'), r => !r.first && !r.last && !r.companyName && !r.phone && !r.email),
  cq('i-all', 'sale', _t('هەموو فرۆشەکان'), () => true), cq('i-new', 'sale', _t('پسوولەی بۆ نەکراوە'), r => !r.invDate), cq('i-wait', 'sale', _t('چاوەڕێی پارە'), r => KS.owed(r)), cq('i-late', 'sale', _t('پارەی دواکەوتوو'), r => KS.saleState(r) === 'late'), cq('i-order', 'sale', _t('بنێردرێت بۆ چاپخانە'), item('todo')), cq('i-lab', 'sale', _t('لە چاپخانەیە'), r => r.st ? r.st === 'lab' : item('ordered')(r)), cq('i-ready', 'sale', _t('ئامادەیە'), r => r.st ? r.st === 'ready' : item('here')(r)), ...per('i', 'sale', r => r.invDate || r.date), cq('i-nos', 'sale', _t('بێ گرتن'), r => !r.shoot), cq('i-usd', 'sale', _t('بە دۆلار'), r => KS.curOf(r) === 'USD', { usd: 1 }), cq('i-cr', 'sale', _t('پسوولەی گەڕاندنەوە'), r => KS.saleTotal(r) < 0), cq('i-blank', 'sale', _t('فرۆشی بەتاڵ'), r => !(r.items || []).length),
  cq('q-all', 'quote', _t('هەموو نرخنامەکان'), () => true), cq('q-open', 'quote', _t('چاوەڕێی وەڵام'), r => r.status === 'open'), cq('q-acc', 'quote', _t('قبوڵکراو و چاوەڕێی پسوولە'), r => r.status === 'acc' && !(KS.rel('sale', 'quote').get(r.id) || []).length), cq('q-tm', 'quote', _t('ئەم مانگە'), r => inR(r.date, 'tm')), cq('q-lm', 'quote', _t('مانگی ڕابردوو'), r => inR(r.date, 'lm')), cq('q-rej', 'quote', _t('ڕەتکراوە'), r => r.status === 'rej'), cq('q-blank', 'quote', _t('نرخنامەی بەتاڵ'), r => !(r.items || []).length),
  cq('p-all', 'purchase', _t('هەموو خەرجییەکان'), () => true), cq('p-un', 'purchase', _t('پارەی نەدراوە'), r => KS.due(r) > 0), cq('p-late', 'purchase', _t('پارەی دواکەوتوو'), r => KS.buyState(r) === 'late'), ...per('p', 'purchase', r => r.date), cq('p-exp', 'purchase', _t('خەرجیی فۆتۆگراف کە نەگەڕاوەتەوە'), r => r.claim && KS.due(r) > 0), cq('p-inv', 'purchase', _t('کەلوپەل'), r => r.inv), cq('p-nos', 'purchase', _t('بێ گرتن'), r => !r.shoot),
  cq('y-all', 'payment', _t('هەموو پارەدانەکان'), () => true), cq('y-un', 'payment', _t('بەستنەوەی بۆ نەکراوە'), r => !r.sale && !r.purchase), cq('y-in', 'payment', _t('هاتوو'), r => r.dir !== 'out'), cq('y-out', 'payment', _t('ڕۆیشتوو'), r => r.dir === 'out'), ...per('y', 'payment', r => r.date), cq('y-usd', 'payment', _t('بە دۆلار'), r => KS.curOf(r) === 'USD', { usd: 1 }), cq('y-bank', 'payment', _t('کاش و چەک، نەخراوەتە بانک'), r => r.dir !== 'out' && ['cash', 'cheque'].includes(r.method) && !r.paidIn),
  cq('v-act', 'voucher', _t('کارا'), r => KS.voucherState(r) === _t('کارا')), cq('v-all', 'voucher', _t('هەموو'), () => true),
  cq('a-up', 'appointment', _t('داهاتوو'), r => r.date >= D.today()), cq('a-un', 'appointment', _t('پشتڕاستنەکراوە'), r => !r.conf && r.date >= D.today()), cq('a-all', 'appointment', _t('هەموو'), () => true),
  cq('t-due', 'task', _t('ئەمڕۆ و دواکەوتوو'), r => !r.done && r.due <= D.today()), cq('t-open', 'task', _t('تەواونەکراو'), r => !r.done), cq('t-done', 'task', _t('تەواوبوو'), r => r.done), cq('m-out', 'msg', _t('چاوەڕێی ناردن'), r => r.status === 'sched'), cq('m-draft', 'msg', _t('ڕەشنووس'), r => r.status === 'draft'), cq('m-sent', 'msg', _t('نێردراو'), r => r.status === 'sent'), cq('m-all', 'msg', _t('هەموو'), () => true), cq('mi-all', 'mileage', _t('هەموو'), () => true)
];
KS.queries = t => { const hid = KS.S().hideQ || KS.SDEF.hideQ; return [...KS.QQ.filter(q => q.on === t && !hid.includes(q.id) && (!q.usd || KS.hasUsd())), ...all('query').filter(q => q.on === t)]; };
KS.query = id => KS.QQ.find(q => q.id === id) || get(id);
KS.runQ = q => q ? q.fn ? all(q.on).filter(q.fn) : KS.run(q.on, q.tree) : [];
KS.sortRecs = a => { const T = KS.T[a[0]?.t]; if (!T) return a; const d = T.desc ? -1 : 1; return a.map(r => [T.sort(r) ?? '', r]).sort((x, y) => (x[0] > y[0] ? 1 : x[0] < y[0] ? -1 : 0) * d).map(x => x[1]); };
KS.TOTF = { sale: '_total', quote: '_total', payment: '_signed', purchase: 'amount', shoot: '_inv', contact: '_inv', voucher: 'value' };

/* ---------- دووبارە و تێکەڵکردن ---------- */
let dupIx = null; KS.db.subs.add(() => dupIx = null);
const dupK = c => [c.phone && 'p' + KS.phone(c.phone), c.email && 'e' + c.email.toLowerCase(), !c.company && c.first && c.last && 'n' + KS.norm(c.first + ' ' + c.last)].filter(Boolean);
KS.dups = r => { if (!dupIx) { dupIx = {}; all('contact').forEach(c => dupK(c).forEach(x => (dupIx[x] ??= []).push(c.id))); } const s = new Set(dupK(r).flatMap(k => dupIx[k] || [])); s.delete(r.id); (r.notDup || []).forEach(x => s.delete(x)); return [...s]; };
const swap = (v, a, b) => { if (v === a) return b; if (Array.isArray(v)) { const n = v.map(x => swap(x, a, b)); return typeof v[0] === 'string' ? [...new Set(n)] : n; } if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = swap(v[k], a, b); return o; } return v; };
KS.mergeRecs = (keep, drop, chosen) => KS.db.tx(() => { const a = get(keep), b = get(drop), n = { ...b, ...a, ...chosen, id: a.id, t: a.t, cr: a.cr }; KS.fields(a.t).forEach(f => { if (f.f === 'refs') n[f.k] = [...new Set([...(a[f.k] || []), ...(b[f.k] || [])])]; else if (f.f === 'list') n[f.k] = [...(a[f.k] || []), ...(b[f.k] || [])]; else if (!(f.k in chosen) && (a[f.k] == null || a[f.k] === '')) n[f.k] = b[f.k]; }); if (a.t === 'shoot') { ['requests', 'schedule', 'images'].forEach(k => n[k] = [...(a[k] || []), ...(b[k] || [])]); const seen = new Set(); n.people = (n.people || []).filter(p => !seen.has(p.contact) && seen.add(p.contact)); } if (a.t === 'contact' && a.notes && b.notes && a.notes !== b.notes) n.notes = a.notes + '\n' + b.notes; KS.db.save(n); const ch = []; KS.db.map.forEach(r => { if (r.del || r.id === drop || r.id === keep || r.t === 'settings') return; const s = JSON.stringify(r); if (s.includes(drop)) ch.push(swap(r, drop, keep)); }); if (ch.length) KS.db.save(ch); const title = KS.title(b); KS.db.del(drop); KS.log(get(keep), _t`«${title}» لەگەڵ ئەم تۆمارە تێکەڵ کرا`); return get(keep); });
/* ئەو تۆمارانەی دەکەونە کێشەوە ئەگەر ئەمە بسڕدرێتەوە */
KS.usedBy = id => { const o = []; KS.db.map.forEach(r => { if (!r.del && r.id !== id && !['log', 'settings'].includes(r.t) && JSON.stringify(r).includes('"' + id + '"')) o.push(r); }); return o; };
KS.remove = ids => KS.db.tx(() => { ids = [].concat(ids); const kids = ids.flatMap(id => [...all('log'), ...all('task'), ...all('msg')].filter(x => x.lid === id && x.status !== 'sent').map(x => x.id)); KS.db.del([...ids, ...kids]); });
/* sum: کۆی پارە، چارت و ڕاپۆرتی دارایی. تەنیا خاوەنی ستۆدیۆ دەیبینێت */
KS.can = p => { const m = KS.me; if (p === 'sum') return !m || m.role === 'owner'; if (!m || m.access !== 'lim') return p === 'staff' ? !m || m.access !== 'normal' : true; return p !== 'staff' && ((m.privs || []).includes(p) || p === 'prices' && (m.privs || []).includes('prefs')); };
/* خاوەن ئەم خانانەی کڕیاری ناوێت. داتای کۆن نەسڕاوەتەوە. ناوی دووەمی کۆن دەچێتە ناو خانەی «ناو» */
KS.OFF = ['last', 'title', 'email', 'email2', 'instagram', 'facebook', 'tiktok', 'website', 'address', 'postcode', 'country', 'job'];
KS.oneName = r => r.last && !r.company ? { ...r, first: [r.first, r.last].filter(Boolean).join(' '), last: undefined } : r;
KS.privOf = t => ['sale', 'quote', 'payment', 'purchase', 'voucher', 'mileage'].includes(t) ? 'money' : t === 'contact' ? 'contacts' : ['shootType', 'priceList'].includes(t) ? 'prices' : KS.T[t]?.cfg || t === 'settings' ? 'prefs' : 'shoots';
})();
