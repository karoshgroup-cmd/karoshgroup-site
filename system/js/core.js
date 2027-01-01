/* کارۆش سیستەم - بنەما: یارمەتیدەرەکان، بەروار، پارە، و کۆگای داتای ناو ئامێر */
'use strict';
const KS = window.KS = { V: '1.9.34' };
KS.uid = () => { const a = crypto.getRandomValues(new Uint8Array(9)); return Date.now().toString(36) + [...a].map(x => (x % 36).toString(36)).join(''); };
KS.token = () => [...crypto.getRandomValues(new Uint8Array(20))].map(x => x.toString(16).padStart(2, '0')).join('');
KS.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
KS.safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
KS.safeImg = u => /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(u || '') ? u : '';
KS.safeColor = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#8a1538';

/* h('div.cls', {onclick}, ...children): هەموو دەقێک وەک دەق دادەنرێت، نەک HTML */
/* replaceChildren دەقی false و null دەنووسێت، ئەوە لێرە ڕێگری لێ دەکرێت */
const rc0 = Element.prototype.replaceChildren; Element.prototype.replaceChildren = function (...a) { return rc0.apply(this, a.filter(x => x != null && x !== false && x !== true)); };
const h = window.h = (sel, props, ...kids) => {
  if (props == null || typeof props !== 'object' || props.nodeType || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const [tag, ...cls] = sel.split('.'); const e = document.createElement(tag || 'div');
  if (cls.length) e.className = cls.join(' ');
  for (const k in props) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') for (const s in v) s.startsWith('--') ? e.style.setProperty(s, v[s]) : e.style[s] = v[s];
    else if (k === 'class') e.className += ' ' + v;
    else if (k in e && !['list', 'form', 'width', 'height'].includes(k) && !k.startsWith('aria')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  const add = c => { if (c == null || c === false || c === true) return; Array.isArray(c) ? c.forEach(add) : e.append(c.nodeType ? c : document.createTextNode(c)); };
  kids.forEach(add); if (KS_I.kl && !props.dir) bidi(e, tag); return e;
};
/* نووسینی کوردی لە ڕاستەوە دەخوێنرێتەوە، هەرچەندە شوێنی شتەکان لە چەپەوەن */
const FLOW = /^(p|small|li|h[1-6]|td|th|span|b|label|dd|summary)$/, INL = /^(SPAN|B|BDI|SMALL|A|I|BR|EM|STRONG)$/;
const bidi = (e, tag) => { const L = [...e.childNodes]; L.forEach(x => { if (x.nodeType === 1 && x.dir && INL.test(x.nodeName) && /^\s/.test(x.textContent)) e.insertBefore(document.createTextNode(' '), x); }); const tx = L.filter(x => x.nodeType === 3 && x.data.trim()); if (!tx.length) { if ((tag === 'small' || tag === 'p') && L.length && L.every(x => INL.test(x.nodeName)) && /[A-Za-z\u0600-\u06ff]/.exec(e.textContent)?.[0] > '\u05ff') e.dir = 'rtl'; return; } if (tx.length === L.length || FLOW.test(tag) && L.every(x => x.nodeType === 3 || INL.test(x.nodeName))) { if (tag !== 'textarea') e.dir = 'auto'; return; } tx.forEach(x => { if (/[\u0600-\u06ff]/.test(x.data) && /[^\u0600-\u06ff\s]/.test(x.data)) x.data = x.data.replace(/\S[^]*\S/, '\u2068$&\u2069'); }); };
/* ئایکۆنەکان: هێڵی سادە، تایبەت بەم سیستەمە */
const IC = { idcard: 'M3 5h18v14H3zM8.500 12a2 2 0 100-4 2 2 0 000 4M5.500 16c.500-2 1.600-2.800 3-2.800s2.500.800 3 2.800M14.500 9.500h4M14.500 13h4', sound: 'M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11', mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5', clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3.5 2', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', eyeoff: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6zM4 4l16 16', folder: 'M3 6h6l2 2.5h10V19H3z', minus: 'M5 12h14', play: 'M9 6l7 6-7 6z', globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', undo: 'M4 9h10a5 5 0 010 10H8M4 9l5-5M4 9l5 5', car: 'M3 16v-4l2-5h12l3 5v4zM3 12h17M7 16v2M17 16v2', home: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', cam: 'M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 100 7 3.5 3.5 0 000-7', user: 'M12 4a4 4 0 100 8 4 4 0 000-8M4 21c1-5 4-7 8-7s7 2 8 7', quote: 'M6 3h9l4 4v14H6zM9 11h7M9 15h5', sale: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6', buy: 'M3 5h3l2 10h10l2-7H7M9 19h.1M17 19h.1', pay: 'M3 6h18v12H3zM3 10h18M7 15h3', task: 'M4 5h4v4H4zM11 7h9M4 14h4v4H4zM11 16h9', msg: 'M4 5h16v11H10l-4 4v-4H4z', inbox: 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 3h4l1-3h5', doc: 'M6 3h9l4 4v14H6zM9 17c2-4 3-4 3-1s2 1 4 0', chart: 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6', rep: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5', gear: 'M10.3 3h3.4l.5 2.6 1.7.0 2.5-.9 1.7 3-2 1.7v1.9l2 1.7-1.7 3-2.5-.9-1.6.9-.5 2.6h-3.4l-.5-2.6-1.6-.9-2.5.9-1.7-3 2-1.7v-1.9l-2-1.7 1.7-3 2.5.9 1.6-.9zM12 8.7a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z', gift: 'M4 9h16v4H4zM6 13v7h12v-7M12 9v11M12 9c-5 0-5-5-2-5 2 0 2 5 2 5s0-5 2-5c3 0 3 5-2 5', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', more: 'M5 12h.1M12 12h.1M19 12h.1', find: 'M10.5 4a6.5 6.5 0 100 13 6.5 6.5 0 000-13M15.5 15.5L21 21', prev: 'M9 5l7 7-7 7', next: 'M15 5l-7 7 7 7', print: 'M7 8V3h10v5M4 8h16v8H4zM7 13h10v8H7z', bell: 'M6 16V10a6 6 0 0112 0v6l2 2H4zM10 21h4', menu: 'M4 6h16M4 12h16M4 18h16', edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', del: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', ok: 'M5 13l4 4L19 7', warn: 'M12 4l9 16H3zM12 10v4M12 17h.1', sync: 'M5 12a7 7 0 0112-5l2 2M19 12a7 7 0 01-12 5l-2-2M19 4v5h-5M5 20v-5h5', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', filter: 'M4 5h16l-6 8v6l-4-2v-4z', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', dup: 'M8 8h12v12H8zM4 16V4h12M14 11v6M11 14h6', detail: 'M4 4h16v16H4z', list: 'M4 6h16M4 10h16M4 14h16M4 18h16', out: 'M4 5h9M4 5v14h9M9 12h11M16 8l4 4-4 4', card: 'M3 6h18v12H3zM3 10h18', swap: 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4', cloud: 'M7 18a4 4 0 010-8 5.5 5.5 0 0110.6-1A4.5 4.5 0 0117 18zM9 14l2 2 4-4', line: 'M3 17l6-6 4 4 8-9' };
KS.ic = (n, cls = '', raw) => { if ((KS_I.en || KS_I.kl) && !raw) n = { prev: 'next', next: 'prev' }[n] || n; const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic ' + cls); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', IC[n] || ''); s.append(p); return s; };

/* ---------- بەروار ---------- */
const pad = n => String(n).padStart(2, '0');
const D = KS.D = {
  iso: d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
  parse: s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d || 1); },
  today: () => D.iso(new Date()),
  now: () => { const n = new Date(); return pad(n.getHours()) + ':' + pad(n.getMinutes()); },
  add: (s, n) => { const d = D.parse(s); d.setDate(d.getDate() + n); return D.iso(d); },
  addM: (s, n) => { const d = D.parse(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return D.iso(d); },
  diff: (a, b) => Math.round((Date.UTC(...D.ymd(a)) - Date.UTC(...D.ymd(b))) / 864e5),
  ymd: s => { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; },
  valid: s => /^\d{4}-\d\d-\d\d$/.test(s || '') && D.iso(D.parse(s)) === s,
  get months() { return [_t('کانوونی دووەم'), _t('شوبات'), _t('ئازار'), _t('نیسان'), _t('ئایار'), _t('حوزەیران'), _t('تەممووز'), _t('ئاب'), _t('ئەیلوول'), _t('تشرینی یەکەم'), _t('تشرینی دووەم'), _t('کانوونی یەکەم')]; },
  get days() { return [_t('یەکشەممە'), _t('دووشەممە'), _t('سێشەممە'), _t('چوارشەممە'), _t('پێنجشەممە'), _t('هەینی'), _t('شەممە')]; },
  fmt: (s, long) => { if (!s) return ''; if (!D.valid(s)) return String(s); const d = D.parse(s); return long ? _t`${D.days[d.getDay()]}، ${KS.num(d.getDate())}ی ${D.months[d.getMonth()]}ی ${KS.dig(d.getFullYear())}` : KS.dig({ mdy: `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`, dmy: `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}` }[KS.S().dateFmt] || `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`); },
  short: s => { const d = D.parse(s); return _t`${KS.num(d.getDate())}ی ${D.months[d.getMonth()]}`; },
  rel: s => { const n = D.diff(s, D.today()); return n === 0 ? _t('ئەمڕۆ') : n === 1 ? _t('سبەی') : n === -1 ? _t('دوێنێ') : n > 0 ? _t`${KS.num(n)} ڕۆژی تر` : _t`${KS.num(-n)} ڕۆژ لەمەوبەر`; },
  mins: t => { const [a, b] = (t || '0:0').split(':').map(Number); return a * 60 + (b || 0); },
  hm: m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60),
  time: t => { if (!t) return ''; if (KS.S().clock !== 12) return KS.dig(t); const [a, b] = t.split(':'); return KS.dig(`${+a % 12 || 12}:${b}`) + (+a < 12 ? _t(' پ.ن') : _t(' د.ن')); }
};
KS.dig = s => KS.S().numerals === 'arab' ? String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s);
KS.undig = s => String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
KS.toNum = s => { const n = parseFloat(KS.undig(s).replace(/[,،٬\s]/g, '').replace('٫', '.')); return isFinite(n) ? n : 0; };
KS.num = (n, dp = 2) => KS.dig((+n || 0).toLocaleString('en-US', { maximumFractionDigits: dp }));
KS.CUR = { IQD: { get s() { return _t('د.ع'); }, dp: 0 }, USD: { s: '$', dp: 2 }, EUR: { s: '€', dp: 2 }, GBP: { s: '£', dp: 2 } };
KS.cur = () => KS.CUR[KS.S().currency] || KS.CUR.IQD;
/* دوو دراو: هەر تۆمارێک دراوی خۆی هەیە لە cur. ئەگەر نەبوو، دراوی سەرەکییە */
KS.base = () => KS.CUR[KS.S().currency] ? KS.S().currency : 'IQD';
KS.two = () => ['IQD', 'USD'].includes(KS.base());
KS.curOf = x => { const c = typeof x === 'string' ? x : x?.cur; return KS.CUR[c] ? c : KS.base(); };
/* نرخ: ١٠٠ دۆلار بە چەند دینارە */
KS.rt = x => { x = +x || 0; return x <= 0 ? 0 : x < 1000 ? x * 1000 : x < 10000 ? x * 100 : x; }; /* 170 و 1,700 و 170,000 هەمووی یەک نرخن */
KS.rate = () => KS.rt(KS.S().usdRate) || KS.SDEF.usdRate;
KS.conv = (n, from, to, rate) => { const a = KS.curOf(from), b = KS.curOf(to), k = (KS.rt(rate) || KS.rate()) / 100; n = +n || 0; return a === b || !KS.two() ? n : a === 'USD' ? n * k : b === 'USD' ? n / k : n; };
/* inIqd: ئەگەر خاوەن نرخێکی دانا، کۆکان هەمووی بە دینار پیشان دەدرێن. هیچ تۆمارێک ناگۆڕدرێت */
let iq = 0; Object.defineProperty(KS, 'inIqd', { get: () => iq && KS.can('sum') && KS.two() ? iq : 0, set: v => { iq = v; } });
/* کۆی پارە کە هەر دراوێک بە جیا هەڵدەگرێت. valueOf تەنیا بۆ ڕیزکردن و بەراوردە */
KS.Bag = class {
  constructor() { this.m = {}; this.n = {}; }
  add(v, r) { if (v instanceof KS.Bag) { const k = Object.keys(v.m); (k.length ? k : [KS.base()]).forEach(c => { this.m[c] = (this.m[c] || 0) + (v.m[c] || 0); this.n[c] = (this.n[c] || 0) + 1; }); } else { const c = KS.curOf(r); this.m[c] = (this.m[c] || 0) + (+v || 0); this.n[c] = (this.n[c] || 0) + 1; } return this; }
  map(f) { const b = new KS.Bag(); for (const c in this.m) { b.m[c] = f(this.m[c], c); b.n[c] = this.n[c]; } return b; }
  minus(o) { const b = this.map(x => x); for (const c in o.m) b.m[c] = (b.m[c] || 0) - o.m[c]; return b; }
  avg() { return this.map((v, c) => v / (this.n[c] || 1)); }
  in(to, rate) { return Object.entries(this.m).reduce((s, [c, v]) => s + KS.conv(v, c, to, rate), 0); }
  get(c) { return this.m[c] || 0; }
  pos() { return Object.entries(this.m).some(([c, v]) => KS.round(v, c) > 0); }
  valueOf() { return this.in(KS.base()); }
  toString() { if (KS.inIqd) return KS.money(this.in('IQD', KS.inIqd), 'IQD'); const L = [...new Set([KS.base(), ...Object.keys(this.m)])].filter(c => KS.round(this.m[c], c)); return L.length ? L.map(c => L.length > 1 ? '\u2068' + KS.money(this.m[c], c) + '\u2069' : KS.money(this.m[c], c)).join('  |  ') : KS.money(0); }
};
KS.bag = (rows, f, cf) => rows.reduce((b, r) => b.add(f(r), cf ? cf(r) : r), new KS.Bag());
KS.round = (n, c) => { const p = 10 ** KS.CUR[KS.curOf(c)].dp; return Math.round((+n || 0) * p + 1e-7 * Math.sign(n || 0)) / p; };
KS.money = (n, c) => { if (n instanceof KS.Bag) return String(n); const u = KS.CUR[KS.curOf(c)]; n = KS.round(n, c); return (n < 0 ? '\u2066-\u2069' : '') + KS.num(Math.abs(n), u.dp) + ' ' + u.s; };

/* ---------- کۆگا: هەموو تۆمارێک {id, t:جۆر, u:کاتی گۆڕان} ---------- */
const DB = KS.db = {
  map: new Map(), by: {}, subs: new Set(), idb: null, undo: [], dirty: new Set(),
  async open(name = 'karosh') {
    try {
      this.idb = await new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => { r.result.createObjectStore('rec', { keyPath: 'id' }); r.result.createObjectStore('meta'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      await this.load();
    } catch (e) { console.warn('IndexedDB', e); this.idb = null; }
  },
  /* کردنەوەی خێرا: «snap» وێنەیەکی هەموو تۆمارەکانە بە چەند دەقێک، چونکە خوێندنەوەی دەیان هەزار تۆمار یەک بە یەک لە مۆبایل خاوە.
     ['c', id] ئەو تۆمارانەن کە دوای وێنەکە گۆڕاون، ['p', n] بەشەکانی یەکەم داگرتنن کە هێشتا تەواو نەبووە */
  rng: k => IDBKeyRange.bound([k], [k, []]),
  async load() {
    const [snap, ch, parts, dirty] = await Promise.all([this.meta('snap'), ...['c', 'p'].map(k => this.req('meta', 'readonly', s => s.getAll(this.rng(k)))), this.meta('dirty')]);
    const newer = r => { const o = this.map.get(r.id); if (!o || r.u >= o.u) this.put(r); }; this.nc = ch.length;
    if (snap) try { snap.parts.forEach(x => JSON.parse(x).forEach(r => this.put(r))); this.snapId = snap.id; } catch (e) { console.warn('snap', e); this.map.clear(); this.by = {}; await this.req('meta', 'readwrite', s => { s.delete('snap'); s.delete('seq2'); return s.delete('seq'); }); }
    if (!this.snapId) (await this.req('rec', 'readonly', s => s.getAll())).forEach(r => this.put(r));
    parts.forEach(x => JSON.parse(x).forEach(newer)); ch.forEach(newer);
    for (const id of dirty || []) { this.dirty.add(id); if (this.snapId) { const r = await this.req('rec', 'readonly', s => s.get(id)); if (r) newer(r); } }
  },
  /* وێنەکە تەنیا کاتێک دەنووسرێت کە پەڕەیەکی تری هەمان ئامێر نوێتری نەنووسیبێت */
  snap(seq) {
    if (!this.idb) return Promise.resolve(false); const id = KS.uid(), all = [...this.map.values()], parts = []; for (let i = 0; i < all.length; i += 2000) parts.push(JSON.stringify(all.slice(i, i + 2000)));
    return new Promise(ok => { let wrote = false; const tx = this.idb.transaction('meta', 'readwrite'), s = tx.objectStore('meta'), old = s.get('snap'); old.onsuccess = () => { if (old.result && old.result.id !== this.snapId) return; wrote = true; s.put({ id, parts }, 'snap'); s.delete(this.rng('p')); if (seq) s.put(seq, 'seq2'); const c = s.openCursor(this.rng('c')); c.onsuccess = () => { const k = c.result; if (!k) return; if ((this.map.get(k.value.id)?.u || 0) >= k.value.u) k.delete(); k.continue(); }; };
      tx.oncomplete = () => { if (wrote) { this.snapId = id; this.nc = 0; } ok(wrote); }; tx.onerror = tx.onabort = () => ok(false); });
  },
  tidy() { if (this.nc > 1500 || (!this.snapId && this.map.size > 3000)) { this.nc = 0; clearTimeout(this.tt); this.tt = setTimeout(() => (window.requestIdleCallback || (f => f()))(() => this.snap()), 2500); } },
  req(st, mode, f) { return new Promise((ok, no) => { const tx = this.idb.transaction(st, mode); const r = f(tx.objectStore(st)); mode === 'readonly' ? (r.onsuccess = () => ok(r.result)) : (tx.oncomplete = () => ok(r && r.result)); tx.onerror = tx.onabort = () => no(tx.error); }); },
  meta(k, v) { if (!this.idb) return Promise.resolve(null); return v === undefined ? this.req('meta', 'readonly', s => s.get(k)) : this.req('meta', 'readwrite', s => s.put(v, k)); },
  put(r) { const o = this.map.get(r.id); this.map.set(r.id, r); if (o && o.t !== r.t && this.by[o.t]) this.by[o.t].delete(r.id); (this.by[r.t] ??= new Map())[r.del ? 'delete' : 'set'](r.id, r); },
  get(id) { const r = id && this.map.get(id); return r && !r.del ? r : null; },
  all(t) { return this.by[t] ? [...this.by[t].values()] : []; },
  persist(recs) {
    if (!this.idb) { KS.toast && KS.toast(_t('داتا لەم وێبگەڕەدا هەڵناگیرێت'), 'bad'); return Promise.resolve(false); }
    this.nc = (this.nc || 0) + recs.length; return this.last = new Promise(ok => { const tx = this.idb.transaction(['rec', 'meta'], 'readwrite'); const s = tx.objectStore('rec'), m = tx.objectStore('meta'); recs.forEach(r => { s.put(r); m.put(r, ['c', r.id]); }); m.put([...this.dirty], 'dirty'); tx.oncomplete = () => ok(true); tx.onerror = tx.onabort = () => { KS.toast && KS.toast(_t('هەڵگرتن سەرکەوتوو نەبوو. بۆشایی ئامێرەکە بپشکنە'), 'bad'); ok(false); }; });
  },
  /* save: یەک یان چەند تۆمار بەیەکەوە. step=false واتە ناچێتە لیستی گەڕانەوە */
  save(recs, o = {}) {
    recs = [].concat(recs).filter(Boolean); if (!recs.length) return recs[0];
    const before = recs.map(r => [r.id, r.id && this.map.get(r.id) ? structuredClone(this.map.get(r.id)) : null]);
    const now = Date.now();
    recs = recs.map(r => { r = { ...r, id: r.id || KS.uid(), u: Math.max(now, (this.map.get(r.id)?.u || 0) + 1) }; if (!r.cr) r.cr = now; this.put(r); this.dirty.add(r.id); return r; });
    before.forEach((b, i) => b[0] = recs[i].id);
    if (o.undo !== false) { if (this.batch) this.batch.push(...before); else { this.undo.push(before); if (this.undo.length > 40) this.undo.shift(); } }
    this.persist(recs); this.emit(recs); return recs[0];
  },
  /* tx: هەموو گۆڕانکارییەکانی ناو f بە یەک هەنگاو دەگەڕێنەوە */
  tx(f) { if (this.batch) return f(); this.batch = []; try { return f(); } finally { const b = this.batch; this.batch = null; if (b.length) { this.undo.push(b); if (this.undo.length > 40) this.undo.shift(); } } },
  del(ids) { this.save([].concat(ids).map(i => this.map.get(i)).filter(Boolean).map(r => ({ id: r.id, t: r.t, cr: r.cr, del: 1 }))); },
  revert() { const b = this.undo.pop(); if (!b) return false; const seen = new Set(), out = []; b.forEach(([id, r]) => { if (seen.has(id)) return; seen.add(id); const c = this.map.get(id); out.push(r ? r : { id, t: c.t, cr: c.cr, del: 1 }); }); this.save(out, { undo: false }); return true; },
  /* لە هەورەوە هاتووە: تەنیا ئەگەر نوێتر بێت */
  merge(recs) { const ch = []; recs.forEach(r => { const o = this.map.get(r.id); if (!o || r.u > o.u) { this.put(r); this.dirty.delete(r.id); ch.push(r); } }); if (ch.length) { this.persist(ch); this.emit(ch, true); } return ch.length; },
  /* بەشێکی یەکەم داگرتن: وەک یەک دەق هەڵدەگیرێت، زۆر خێراترە لە تۆمار بە تۆمار */
  part(recs, n, cov) { recs.forEach(r => { const o = this.map.get(r.id); if (!o || r.u > o.u) { this.put(r); this.dirty.delete(r.id); } }); return this.idb ? this.req('meta', 'readwrite', s => { s.put(JSON.stringify(recs), ['p', n]); return s.put(cov, 'cov'); }).catch(() => {}) : null; },
  clean(ids) { ids.forEach(i => this.dirty.delete(i)); if (this.idb) this.meta('dirty', [...this.dirty]); },
  emit(recs, remote) { this.subs.forEach(f => f(recs, remote)); },
  async wipe() { this.map.clear(); this.by = {}; this.undo = []; this.dirty.clear(); this.snapId = null; clearTimeout(this.tt); if (this.idb) { await this.req('rec', 'readwrite', s => s.clear()); await this.req('meta', 'readwrite', s => s.clear()); } }
};
KS.SDEF = { id: 'settings', t: 'settings', biz: _t('کارۆش'), currency: 'IQD', usdRate: 170000, numerals: 'latn', weekStart: 1, clock: 12, dateFmt: 'mdy', v13: 1, hideQ: ['s-tm', 's-post', 's-done', 's-canc', 'i-cr'], dayStart: '09:00', dayEnd: '22:00', offDays: [5], fy: 1, invPre: 'P-', invNo: 1, quotePre: 'N-', quoteNo: 1, shootPre: 'G-', shootNo: 1, buyPre: 'X-', buyNo: 1, taxOn: false, taxName: _t('باج'), taxRate: 0, taxIncl: false, kmRate: 250, clientLang: KS_I.ui, invDays: 7 };
KS.S = () => DB.map.get('settings') || KS.SDEF;
KS.setS = p => DB.save({ ...KS.SDEF, ...KS.S(), ...p }, { undo: false });
/* ئەگەر ژمارە کۆنەکان تەنیا ژمارەن (وەک 017115) و پێشگرەکە نەگۆڕدراوە، ژمارەکانی نوێ لەوانەوە بەردەوام دەبن */
KS.nextNo = k => { const s = KS.S(), pre = s[k + 'Pre'] || '', tt = { inv: 'sale', buy: 'purchase' }[k] || k; if (!pre || pre === KS.SDEF[k + 'Pre']) { let n = 0, w = 0, c = 0; DB.all(tt).forEach(r => { if (r.imp && /^\d{1,9}$/.test(r.ref || '')) c++; if (/^\d{1,9}$/.test(r.ref || '') && +r.ref > n) { n = +r.ref; w = r.ref.length; } }); if (c) return String(n + 1).padStart(w, '0'); }
  let n = s[k + 'No'] || 1; const used = new Set(['sale', 'quote', 'shoot', 'purchase'].flatMap(t => DB.all(t).map(r => r.ref))); while (used.has(pre + String(n).padStart(4, '0'))) n++; KS.setS({ [k + 'No']: n + 1 }); return pre + String(n).padStart(4, '0'); };
