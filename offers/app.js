{
const $ = id => document.getElementById(id);
const KEY = 'karosh-offers', LANGS = ['ckb', 'ar', 'en'], LN = ['کوردی', 'العربية', 'English'];
const ITEMS = [...MONTHLY, ...ONCE], byId = Object.fromEntries(ITEMS.map(o => [o.id, o]));
const isM = id => MONTHLY.some(o => o.id === id);
const MAX = 100000, S = { lang: 0, budget: 500, kind: 0, cart: {}, name: '', biz: '', note: '' };

// ---- state: last visit, then the link's own ?c= (client) ?b= (budget) ?l= (language)
const q = new URLSearchParams(location.search);
const client = (q.get('c') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
try {
  const o = JSON.parse(localStorage.getItem(KEY)) || {};
  if ([0, 1, 2].includes(o.lang)) S.lang = o.lang;
  if ([0, 1, 2].includes(o.kind)) S.kind = o.kind;
  if (o.budget >= 0 && o.budget <= MAX) S.budget = Math.round(o.budget);
  for (const k of ['name', 'biz', 'note']) if (typeof o[k] === 'string') S[k] = o[k];
  for (const id in o.cart || {}) if (byId[id] && o.cart[id] > 0) S.cart[id] = isM(id) ? 1 : Math.min(9, Math.floor(o.cart[id]) || 1);
} catch {}
if (LANGS.includes(q.get('l'))) S.lang = LANGS.indexOf(q.get('l'));
if (+q.get('b') > 0) S.budget = Math.min(MAX, Math.round(+q.get('b')));
if (client && !S.biz) S.biz = client;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---- helpers
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const L = a => a[S.lang];
const money = n => '$' + n.toLocaleString('en-US');
const M = n => `<bdi dir="ltr">${money(n)}</bdi>`;
const T = (k, ...v) => { let i = 0; return L(TEXT[k]).replace(/{}/g, () => v[i++]); };
const total = c => Object.entries(c).reduce((s, [id, n]) => s + byId[id].price * n, 0);
const monthly = c => Object.keys(c).find(isM);
const count = c => Object.values(c).reduce((a, b) => a + b, 0);
const same = (a, b) => count(a) === count(b) && Object.keys(a).every(k => a[k] === b[k]);
const label = (id, n) => L(byId[id].name) + (n > 1 ? ` <bdi dir="ltr">× ${n}</bdi>` : '');
const TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#c8430f" stroke-width="2.8"/></svg>';

// ---- every sensible combination, built only from the listed prices
const combos = (() => {
  const once = [], ph = 'ph', out = [];
  for (let a = 0; a <= 3; a++) for (let b = 0; b <= 1; b++) for (let v = 0; v <= 1; v++) for (let p = 0; p <= 1; p++) {
    if (p && (a || b)) continue; // VIP already includes photos
    const c = {}; if (a) c.v4 = a; if (b) c.v1 = b; if (v) c.vd = v; if (p) c[ph] = p;
    if (count(c)) once.push(c);
  }
  for (const m of MONTHLY) { out.push({ [m.id]: 1 }); for (const c of once) if (count(c) <= 2) out.push({ [m.id]: 1, ...c }); }
  return [...out, ...once].map(c => ({ c, t: total(c), n: count(c), m: !!monthly(c) }));
})();
const rank = (a, b) => b.t - a.t || a.n - b.n;
function suggest(B) {
  const pool = combos.filter(x => S.kind === 0 || (S.kind === 1) === x.m), ok = pool.filter(x => x.t <= B).sort(rank);
  let pick = ok.slice(0, 3);
  if (S.kind === 0 && ok.length) { // one plain monthly, one one-time and one mix, so the choice is real
    const three = [ok.find(x => x.m && x.n === 1), ok.find(x => !x.m), ok.find(x => x.m && x.n > 1)].filter(Boolean);
    pick = three.sort(rank);
  }
  const up = pool.filter(x => x.t > B).sort((a, b) => a.t - b.t || a.n - b.n)[0];
  return { pick, up };
}

// ---- the arrow: the logo's stroke, filled up to the budget
const X = t => 37 + t * 510, Y = t => 160 - 122 * t ** 1.9, W = t => 9 + 12 * t;
(() => {
  const up = [], dn = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40; up.push(`${X(t)} ${Y(t) - W(t)}`); dn.unshift(`${X(t)} ${Y(t) + W(t)}`); }
  const d = `M${up.join('L')}L528 2L598 4L566 72L${dn.join('L')}Z`;
  $('arrow').innerHTML = `<defs><linearGradient id="g"><stop stop-color="#b8371a"/><stop offset=".55" stop-color="#ee7a23"/><stop offset="1" stop-color="#f9c846"/></linearGradient><clipPath id="cl"><rect id="cr" width="0" height="190"/></clipPath></defs><path d="${d}" fill="#2d3034"/><path d="${d}" fill="url(#g)" clip-path="url(#cl)"/><circle id="dot" r="19" fill="#fff" stroke="#000" stroke-width="5"/>`;
})();
function drawArrow() {
  const t = Math.min(1, Math.max(0, (S.budget - 50) / 1450));
  $('cr').setAttribute('width', t === 1 ? 600 : X(t)); $('dot').setAttribute('cx', X(t)); $('dot').setAttribute('cy', Y(t));
}

// ---- drawing
const names = c => Object.entries(c).map(([id, n], i) => `<span>${i ? '+ ' : ''}${label(id, n)}</span>`).join('');
function priceBlock(c) {
  const m = monthly(c), t = total(c), mix = m && count(c) > 1;
  return `<div class="p"><b>${M(t)}</b><small>${m ? (mix ? T('first') : T('mo')) : T('once')}</small></div>`;
}
function card(x, cls, tag) {
  const m = monthly(x.c), mix = m && x.n > 1, left = S.budget - x.t, on = same(x.c, S.cart), key = esc(JSON.stringify(x.c));
  const one = x.n === 1 && byId[Object.keys(x.c)[0]];
  return `<article class="card ${cls}">${tag ? `<p class="tag">${tag}</p>` : ''}<h3>${names(x.c)}</h3>${priceBlock(x.c)}
  ${one ? `<p class="why">${L(one.fit)}</p>` : ''}
  <p class="fit">${mix ? T('then', M(byId[m].price)) + '<br>' : ''}${left === 0 ? T('exact') : left > 0 ? T('left', M(left)) : ''}</p>
  <div class="acts"><button type="button" class="main" data-set="${key}" aria-pressed="${on}">${on ? T('picked') : T('pick')}</button>${Object.keys(x.c).map(id => `<button type="button" data-open="${id}">${T('det')}${Object.keys(x.c).length > 1 ? `: ${L(byId[id].name)}` : ''}</button>`).join('')}</div></article>`;
}
function row(o) {
  const over = o.price - S.budget;
  const s = o.has ? `${o.has[0]} ${L(FEATURES[0][0])}، ${o.has[1]} ${L(FEATURES[1][0])}` : L(o.short);
  return `<button type="button" class="row${S.cart[o.id] ? ' on' : ''}" data-open="${o.id}"><strong>${L(o.name)}</strong><b>${M(o.price)}</b><small>${S.lang === 2 ? s.replace('،', ',') : s}</small><small class="st${over > 0 ? '' : ' ok'}">${over > 0 ? T('over', M(over)) : T('fits')}</small></button>`;
}
function draw() {
  const { pick, up } = suggest(S.budget);
  drawArrow();
  if (document.activeElement !== $('budget')) $('budget').value = S.budget;
  $('budget').style.width = Math.max(3, String(S.budget).length) + '.2ch';
  $('slide').value = S.budget; $('slide').setAttribute('aria-valuetext', money(S.budget));
  for (const b of $('quick').children) b.setAttribute('aria-pressed', +b.dataset.b === S.budget);
  [...$('kinds').children].forEach((b, i) => b.setAttribute('aria-pressed', i === S.kind));
  $('mh').innerHTML = T('match', M(S.budget));
  $('match').innerHTML = (pick.map((x, i) => card(x, i ? '' : 'top1', i ? '' : T('best'))).join('') || `<p>${T('none')}</p>`)
    + (up ? card(up, 'more', T('up', M(up.t - S.budget))) : '')
    + (S.budget > 0 ? `<button type="button" class="cust" data-custom>${T('custom', M(S.budget))}</button>` : '');
  $('all').innerHTML = (S.kind !== 2 ? `<h3>${T('hm')}</h3>${MONTHLY.map(row).join('')}` : '') + (S.kind !== 1 ? `<h3>${T('ho')}</h3>${ONCE.map(row).join('')}` : '');
  const n = count(S.cart), t = total(S.cart);
  $('dock').hidden = !n; $('dt').innerHTML = M(t);
  $('ds').innerHTML = t > S.budget ? T('over', M(t - S.budget)) : T('of', M(S.budget));
  save();
}
function drawLang() {
  const h = document.documentElement; h.lang = LANGS[S.lang]; h.dir = S.lang === 2 ? 'ltr' : 'rtl'; document.title = T('title');
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = T(e.dataset.t));
  $('langs').innerHTML = LN.map((x, i) => `<button type="button" lang="${LANGS[i]}" data-l="${i}" aria-pressed="${i === S.lang}">${x}</button>`).join('');
  $('kinds').innerHTML = TEXT.kinds.map((k, i) => `<button type="button" data-k="${i}">${L(k)}</button>`).join('');
  $('steps').innerHTML = TEXT.steps.map(s => `<li>${L(s)}</li>`).join('');
  $('minus').setAttribute('aria-label', T('less')); $('plus').setAttribute('aria-label', T('more'));
  $('budget').setAttribute('aria-label', T('h1')); $('slide').setAttribute('aria-label', T('h1'));
  $('for').hidden = !client; $('for').textContent = client ? T('forc', client) : '';
  draw();
}

// ---- sheets
const sheet = $('sheet'), alone = self === top;
let view = null;
const head = (t, extra = '') => `<div class="hd"><h2 id="st">${t}</h2><button type="button" class="x" data-close aria-label="${T('close')}">×</button>${extra}</div>`;
function show(html, v) {
  view = v; $('body').innerHTML = html;
  if (!sheet.open) { sheet.showModal(); if (alone) history.pushState({ sheet: 1 }, ''); }
  sheet.scrollTop = 0;
}
sheet.addEventListener('close', () => { view = null; if (alone && history.state?.sheet) history.back(); });
addEventListener('popstate', () => sheet.open && sheet.close());
sheet.addEventListener('click', e => e.target === sheet && sheet.close());

function detail(id) {
  const o = byId[id], m = !!o.has, on = !!S.cart[id];
  const li = (mark, f) => `<li>${mark}<div><strong>${L(f[0])}</strong><small>${L(f[1])}</small></div></li>`;
  let b;
  if (m) {
    const nx = MONTHLY[MONTHLY.indexOf(o) + 1], no = FEATURES.filter((f, i) => !o.has[i]);
    b = `<ul>${FEATURES.map((f, i) => o.has[i] ? li(i < 4 ? `<b>${o.has[i]}</b>` : TICK, f) : '').join('')}</ul>`
      + (no.length ? `<h3>${T('not')}</h3><p class="off">${no.map(f => L(f[0])).join(S.lang === 2 ? ', ' : '، ')}</p>` : '')
      + `<p class="sub" style="margin-top:14px">${T('ads')}</p>`
      + (nx ? `<button type="button" class="up" data-open="${nx.id}"><b>${T('next', M(nx.price - o.price), L(nx.name))}</b><span>${FEATURES.map((f, i) => nx.has[i] > o.has[i] ? (i < 4 ? `${L(f[0])}: <bdi>${nx.has[i]}</bdi>` : L(f[0])) : '').filter(Boolean).join(S.lang === 2 ? ', ' : '، ')}</span></button>` : '');
  } else b = `<ul>${o.list.map(f => li(TICK, f)).join('')}</ul>`;
  show(head(L(o.name), `<p class="big">${M(o.price)} <small>${m ? T('mo') : T('once')}</small></p><p>${L(o.fit)}</p>`)
    + `<div class="bd"><h3 style="margin-top:0">${T('inc')}</h3>${b}</div><div class="ft"><button type="button" class="${on ? 'ln' : 'hot'}" data-tog="${id}">${on ? T('drop') : m ? T('pick') : T('add')}</button></div>`, 'd');
}
function message() {
  const c = S.cart, n = count(c), m = monthly(c), out = [n ? T('msg') : T('msgc'), ''];
  for (const [id, k] of Object.entries(c)) out.push(`• ${L(byId[id].name)}${k > 1 ? ` (${k})` : ''}: ${money(byId[id].price * k)} ${isM(id) ? T('mo') : T('once')}`);
  if (n > 1) out.push(`${T('total')}: ${money(total(c))}${m ? ` (${T('first')})` : ''}`);
  out.push(`${T('bud')}: ${money(S.budget)}`);
  for (const k of ['name', 'biz', 'note']) if (S[k].trim()) out.push(`${T(k)}: ${S[k].trim()}`);
  return out.join('\n');
}
function refreshMsg() {
  const t = message(); $('pv').textContent = t; $('wa').href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`; save();
}
function review() {
  const c = S.cart, n = count(c), m = monthly(c);
  const f = (k, area) => `<label class="fld" for="f-${k}">${T(k)} <small>(${T('opt')})</small>${area ? `<textarea id="f-${k}" rows="2" maxlength="500">${esc(S[k])}</textarea>` : `<input id="f-${k}" maxlength="80" value="${esc(S[k])}">`}</label>`;
  show(head(n ? T('your') : T('custom', M(S.budget))) + `<div class="bd">`
    + Object.entries(c).map(([id, k]) => `<div class="line"><span>${L(byId[id].name)}</span>${isM(id) ? `<button type="button" class="rm" data-rm="${id}">${T('drop')}</button>` : `<div class="qty"><button type="button" data-q="${id}" data-d="-1" aria-label="${T('less')}">−</button><span>${k}</span><button type="button" data-q="${id}" data-d="1" aria-label="${T('more')}">+</button></div>`}<b>${M(byId[id].price * k)}</b></div>`).join('')
    + (n ? `<div class="sum"><span>${T('total')}${m && n > 1 ? ` (${T('first')})` : ''}</span>${M(total(c))}</div><p class="sub">${m ? (n > 1 ? T('then', M(byId[m].price)) : T('mo')) : ''}</p>` : '')
    + f('name') + f('biz') + f('note', 1) + `<div class="pv" id="pv"></div></div>
    <div class="ft"><a class="hot" id="wa" target="_blank" rel="noopener">${T('wa')}</a><button type="button" class="ln" data-copy>${T('copy')}</button><p class="sub" id="hint">${T('hint')}</p></div>`, 'r');
  for (const k of ['name', 'biz', 'note']) $('f-' + k).oninput = e => { S[k] = e.target.value; refreshMsg(); };
  refreshMsg();
}

// ---- events
const setB = n => { S.budget = Math.min(MAX, Math.max(0, Math.round(n) || 0)); draw(); };
const DIG = s => s.replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15).replace(/\D/g, '');
$('budget').addEventListener('input', e => { const v = DIG(e.target.value); if (e.target.value !== v) e.target.value = v; setB(+v); });
$('budget').addEventListener('focus', e => e.target.select());
$('budget').addEventListener('blur', () => { $('budget').value = S.budget; });
$('budget').addEventListener('keydown', e => e.key === 'Enter' && e.target.blur());
$('slide').addEventListener('input', e => setB(+e.target.value));
$('minus').onclick = () => setB(Math.max(50, Math.ceil(S.budget / 50) * 50 - 50));
$('plus').onclick = () => setB(Math.floor(S.budget / 50) * 50 + 50);
$('quick').innerHTML = [200, 400, 600, 800, 1000].map(b => `<button type="button" data-b="${b}">$${b}</button>`).join('');
$('go').onclick = review;
$('tel').textContent = PHONE; $('tel').href = 'tel:+' + WHATSAPP; $('ig').textContent = '@' + INSTAGRAM; $('ig').href = 'https://www.instagram.com/' + INSTAGRAM;
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.l) { S.lang = +d.l; drawLang(); }
  else if (d.k) { S.kind = +d.k; draw(); }
  else if (d.b) setB(+d.b);
  else if (d.open) detail(d.open);
  else if (d.set) { const c = JSON.parse(d.set); S.cart = same(c, S.cart) ? {} : c; draw(); }
  else if (d.tog) {
    if (S.cart[d.tog]) delete S.cart[d.tog];
    else { if (isM(d.tog)) for (const o of MONTHLY) delete S.cart[o.id]; S.cart = isM(d.tog) ? { [d.tog]: 1, ...S.cart } : { ...S.cart, [d.tog]: 1 }; }
    draw(); sheet.close();
  }
  else if (d.rm || d.q) {
    const id = d.rm || d.q, n = d.rm ? 0 : Math.min(9, S.cart[id] + +d.d);
    if (n > 0) S.cart[id] = n; else delete S.cart[id];
    draw(); count(S.cart) ? review() : sheet.close();
  }
  else if ('custom' in d) { S.cart = {}; draw(); review(); }
  else if ('close' in d) sheet.close();
  else if ('copy' in d) { try { await navigator.clipboard.writeText(message()); b.textContent = T('copied'); } catch { $('hint').textContent = T('nocopy'); } }
});
drawLang();
}
