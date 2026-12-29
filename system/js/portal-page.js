/* کردنەوەی پەڕەی کڕیار لە بەستەرەوە */
'use strict';
(async () => {
  const root = document.getElementById('portal'), token = location.hash.slice(1), cfg = window.KS_CONFIG || {};
  const rpc = async (fn, body) => { const r = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const say = k => { root.className = 'portal'; root.replaceChildren(h('main', h('div.pdone', ...['ku', 'ar', 'en'].map(l => h('p', { dir: l === 'en' ? 'ltr' : 'rtl' }, KS.PL[l][k])), k === 'offline' && h('button.btn.pri', { type: 'button', onclick: () => location.reload() }, '↻')))); };
  addEventListener('hashchange', () => location.reload());
  if (!/^[a-f0-9]{30,80}$/.test(token)) return say('missing');
  let r; try { r = await rpc('ks_portal_get', { p_token: token }); } catch { return say('offline'); }
  if (r.error) return say({ none: 'missing' }[r.error] || r.error);
  KS.db.put({ ...KS.SDEF, ...r.payload.cfg }); document.title = r.payload.title;
  KS.portal(root, r.payload, a => rpc('ks_portal_submit', { p_token: token, p_payload: a }), r.held || []);
})();
