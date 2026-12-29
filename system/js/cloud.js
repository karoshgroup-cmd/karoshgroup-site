/* هاوکاتکردن لەگەڵ Supabase. هەموو ئەکاونتێک تەنیا داتای ستۆدیۆی خۆی دەبینێت */
'use strict';
(() => {
const C = KS.cloud = { on: false, state: 'off', cfg: window.KS_CONFIG?.url ? window.KS_CONFIG : null };
const KEY = 'ks-session';
C.saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
C.keep = s => { try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch {} };
C.rpc = async (fn, body) => { let r; try { r = await fetch(`${C.cfg.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: C.cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch { const e = new Error(_t('ئینتەرنێت نییە یان سێرڤەر وەڵام ناداتەوە')); e.net = 1; throw e; } const t = await r.text(), j = t ? JSON.parse(t) : null; if (!r.ok) { const m = j?.message || ''; const e = new Error({ ks_auth: _t('پێویستە دووبارە بچیتە ژوورەوە'), ks_denied: _t('ڕێگەت پێ نەدراوە'), ks_full: _t('بۆشایی داتابەیس پڕ بووە'), ks_limit: _t('گەیشتوویتە سنوور') }[m] || _t('هەڵەی سێرڤەر: ') + (m || r.status)); e.code = m; throw e; } return j; };
const E = { bad: _t('ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە'), locked: _t('زۆر هەوڵی هەڵە درا. دوای ١٥ خولەک هەوڵ بدەرەوە'), disabled: _t('ئەم ئەکاونتە ڕاگیراوە'), code: _t('کۆدەکە هەڵەیە یان بەسەرچووە'), weak: _t('وشەی نهێنی دەبێت لانیکەم ٨ پیت بێت'), username: _t('ناوی بەکارهێنەر دەبێت ٣ تا ٣٢ پیتی ئینگلیزی، ژمارە، خاڵ یان هێڵ بێت'), taken: _t('ئەم ناوە گیراوە، ناوێکی تر هەڵبژێرە') };
C.enter = async (fn, body) => { const r = await C.rpc(fn, { ...body, p_device: navigator.userAgent.slice(0, 110) }); if (r.error) throw new Error(E[r.error] || r.error); C.keep({ s: r.session, me: r.me }); return r.me; };
C.pass = async (o, n) => { const r = await C.rpc('ks_password', { p_session: C.s, p_old: o, p_new: n }); if (r.error) throw new Error(E[r.error] || r.error); };
C.team = (a, p = {}) => C.rpc('ks_team', { p_session: C.s, p_action: a, p });
C.publish = (d, payload, open) => C.rpc('ks_publish', { p_session: C.s, p_token: d.token, p_doc: d.id, p_kind: d.kind, p_payload: payload, p_open: open, p_expires: d.expiry || null });
const set = (s, m) => { C.state = s; C.msg = m || ''; if (s === 'ok') C.at = new Date(); dispatchEvent(new Event('ks-sync')); };
C.start = async () => { const v = C.saved(); C.s = v.s; C.on = true; KS.db.subs.add((r, remote) => { if (!remote) C.soon(); }); addEventListener('online', () => C.sync()); addEventListener('offline', () => set('offline')); document.addEventListener('visibilitychange', () => { if (!document.hidden) C.sync(); }); setInterval(() => { if (!document.hidden) C.sync(); }, 25e3); addEventListener('beforeunload', e => { if (KS.db.dirty.size && navigator.onLine) C.sync(); }); };
let tm; C.soon = () => { clearTimeout(tm); tm = setTimeout(() => C.sync(), 1200); };
let run = null, again = false;
C.sync = () => { if (!C.on) return Promise.resolve(); if (run) { again = true; return run; } return run = go().finally(() => { run = null; if (again) { again = false; C.soon(); } }); };
/* یەکەم داگرتن لەسەر ئامێرێک: چەند بەشێک هاوکات دێن، چونکە یەک لە دوای یەک بە ئینتەرنێتی مۆبایل چەند خولەک دەخایەنێت.
   هەر بەشێک هەموو تۆمارەکانی نێوان خاڵی دەستپێک و seq ی خۆی دەهێنێت، و cov ئەو خاڵەیە کە هیچ بۆشاییەکی لە پێشدا نییە */
const STEP = 400, WAYS = 8;
const first = async () => {
  let cov = Math.max(await KS.db.meta('cov') || 0, C.had || 0), next = cov, end = Infinity, bad = null; const done = new Map(), holes = [];
  const get = async p => { for (let i = 0; ; i++) try { return await C.rpc('ks_pull', { p_session: C.s, p_since: p }); } catch (e) { if (i === 3 || !(e.net || /timeout|connection|slots/i.test(e.message))) throw e; await new Promise(ok => setTimeout(ok, 600 * 2 ** i)); } };
  const one = async p => { const r = await get(p); if (!r.more) end = Math.min(end, r.seq); else if (r.seq > next) next = r.seq; else if (r.seq < p + STEP) holes.push(r.seq); done.set(p, r.seq); for (let ch = 1; ch;) { ch = 0; for (const [a, b] of done) if (a <= cov) { done.delete(a); if (b > cov) { cov = b; ch = 1; } } } await KS.db.part(r.records, p, cov); C.onload?.(KS.db.map.size); return r; };
  await one(next); const work = async () => { while (!bad) { let p = holes.shift(); if (p === undefined) { if (next < cov) next = cov; if (next >= end) return; p = next; next += STEP; } else if (p < cov || p >= end) continue; try { await one(p); } catch (e) { bad = e; } } };
  if (end === Infinity) await Promise.all(Array.from({ length: WAYS }, work)); if (bad) throw bad; return cov;
};
/* had: ئامێرێک کە بە وەشانی پێشوو داتای هەبووە. یەک جار پشکنین دەکرێت ئایا هەمووی هاتووە */
C.ready = async () => { C.seq = await KS.db.meta('seq2') || 0; C.had = !C.seq && !KS.db.snapId && await KS.db.meta('seq') || 0; return !!C.seq || (!!C.had && navigator.onLine === false); };
const go = async () => {
  if (navigator.onLine === false) return set('offline'); set('busy');
  try {
    while (KS.db.dirty.size) { const L = []; let n = 0; for (const id of KS.db.dirty) { const r = KS.db.map.get(id); if (!r) { KS.db.dirty.delete(id); continue; } const z = JSON.stringify(r).length; if (L.length && (n + z > 1.5e6 || L.length >= 200)) break; if (z > 3.9e6) { KS.db.clean([id]); KS.toast(_t('تۆمارێک زۆر گەورەیە و لەم ئامێرە دەمێنێتەوە: ') + KS.title(r), 'bad'); continue; } L.push(r); n += z; } if (!L.length) break; const r = await C.rpc('ks_push', { p_session: C.s, p_records: L }); const sent = new Map(L.map(x => [x.id, x.u])); KS.db.clean([...sent].filter(([id, u]) => KS.db.map.get(id)?.u === u).map(x => x[0])); if (r.back?.length) { r.back.forEach(x => { const o = KS.db.map.get(x.id); if (o && sent.get(x.id) === o.u) KS.db.put({ ...x, u: x.u || 1 }); }); KS.db.persist(r.back.map(x => KS.db.map.get(x.id)).filter(Boolean)); KS.db.emit(r.back, true); } }
    if (!C.seq) { const q = await first(); if (q) { C.keepSeq = await KS.db.snap(q); C.seq = q; KS.db.emit([], true); } }
    let since = C.seq || 0, m = 1, subs = 0;
    while (m) { const r = await C.rpc('ks_pull', { p_session: C.s, p_since: since }); let ok = true; if (r.records.length && KS.db.merge(r.records)) ok = await KS.db.last; if (ok !== false && C.keepSeq !== false && r.seq > since) await KS.db.meta('seq2', r.seq); since = C.seq = r.seq; m = r.more; subs = r.subs; const o = C.saved(); if (o && JSON.stringify(o.me) !== JSON.stringify(r.me)) { const lim = o.me.access !== r.me.access || JSON.stringify(o.me.privs) !== JSON.stringify(r.me.privs); C.keep({ ...o, me: r.me }); KS.me = r.me; if (lim) { await KS.db.wipe(); location.reload(); return; } } }
    if (subs) { const q = await C.rpc('ks_subs', { p_session: C.s }); const done = []; q.forEach(s => { const id = 'sub' + s.id; if (!KS.db.map.has(id)) { const inb = { id, u: Date.now() }; KS.db.put({ ...inb, t: 'inbox', tmp: 1 }); KS.receive(s.doc, s.payload, { id, at: s.at, kind: s.kind }); } done.push(s.id); }); if (done.length) { const L = done.map(x => 'sub' + x); const push = await C.rpc('ks_push', { p_session: C.s, p_records: L.map(x => KS.db.map.get(x)) }); KS.db.clean(push.ok); const okS = done.filter(x => push.ok.includes('sub' + x) || KS.db.map.has('sub' + x)); await C.rpc('ks_subs', { p_session: C.s, p_taken: okS }); KS.toast(_t`${KS.num(okS.length)} شتی نوێ لە کڕیارانەوە گەیشت`, 'ok'); C.soon(); } }
    await C.refreshPub(); set('ok'); KS.db.tidy();
  } catch (e) { if (e.code === 'ks_auth') { C.on = false; C.keep(null); set('auth'); KS.toast(_t('پێویستە دووبارە بچیتە ژوورەوە'), 'bad'); setTimeout(() => location.reload(), 1500); return; } console.warn(e); set(e.net ? 'offline' : 'err', e.message); }
};
/* پسوولە و ڕۆژژمێرە بڵاوکراوەکان نوێ دەکرێنەوە کاتێک داتاکەیان دەگۆڕێت */
C.refreshPub = async () => { if (!KS.can('edit')) return; const L = KS.db.all('doc').filter(d => d.status === 'pub' && (['invoice', 'booking'].includes(d.kind) || (d.kind === 'proposal' && KS.db.get(KS.db.get(d.tpl)?.cal)))); const h0 = await KS.db.meta('pubh') || {}; let ch = 0; for (const d of L) { if (d.kind === 'invoice' && !KS.db.get(d.lid)) continue; const p = KS.payload(d), s = JSON.stringify(p); let x = 0; for (let i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; if (h0[d.id] === x) continue; try { await C.publish(d, p, true); h0[d.id] = x; ch = 1; } catch (e) { if (e.net || e.code === 'ks_auth') throw e; } } if (ch) await KS.db.meta('pubh', h0); };
C.logout = async force => { if (KS.db.dirty.size && !force) { await C.sync(); if (KS.db.dirty.size) return false; } C.on = false; try { await C.rpc('ks_logout', { p_session: C.s }); } catch {} C.keep(null); await KS.db.wipe(); location.reload(); return true; };
})();
