/* هەڵبژاردن بە یەک کلیک، کردنەوە بە دوو کلیک، و مێنیوی کلیکی ڕاست بۆ هەر تۆمارێک */
'use strict';
(() => {
const get = id => KS.db.get(id), UI = KS.ui, V = KS.views, T = KS.T, at0 = e => ({ clientX: e.clientX, clientY: e.clientY });
/* ئەوانەی ناو دێڕەکە کە کلیکی خۆیان هەیە */
const OWN = 'input,select,textarea,label,a,.ib,.phb', off = () => document.querySelectorAll('.cx').forEach(x => x.classList.remove('cx'));
addEventListener('hashchange', () => { KS.picked = KS.keep || null; KS.keep = null; });
/* o: id، open، menu()، sel (یەک کلیک تەنیا هەڵبژێرێت). لەسەر مۆبایل پەنجەنان وەک خۆی دەیکاتەوە و پەنجەڕاگرتن مێنیوەکە دەکاتەوە */
UI.row = (el, o) => { let tm; const stop = () => clearTimeout(tm);
  const pick = () => { document.querySelectorAll('.picked').forEach(x => x.classList.remove('picked')); el.classList.add('picked'); KS.picked = o.id; o.onpick?.(); };
  const show = p => { const I = o.menu?.(p); if (!I) return; off(); if (o.sel) pick(); else el.classList.add('cx'); UI.menu(p, I); setTimeout(() => addEventListener('pointerdown', off, { once: true, capture: true })); };
  el.classList.add('srow'); if (o.sel && o.id && KS.picked === o.id) el.classList.add('picked');
  if (o.sel) el.addEventListener('click', e => { if (e.pointerType === 'touch' || !e.detail || matchMedia('(pointer:coarse)').matches) return; const own = e.target.closest(OWN); if (own && el.contains(own) && own !== el) { pick(); return; } e.preventDefault(); e.stopImmediatePropagation(); if (e.detail === 1) pick(); else if (e.detail === 2) o.open?.(e); }, true);
  if (o.menu) { el.addEventListener('contextmenu', e => { if (e.target.closest('input,textarea')) return; e.preventDefault(); stop(); if (e.pointerType === 'touch') UI.eatTap(); show(at0(e)); });
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || e.target.closest('input,textarea,select')) return; e.ksRow = 1; stop(); const p = at0(e); tm = setTimeout(() => { UI.eatTap(); show(p); }, 600); });
    ['pointerup', 'pointercancel', 'pointermove'].forEach(k => el.addEventListener(k, e => { if (k !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) stop(); })); }
  return el; };

/* مێنیوی تۆمارێک. o: open، linked (لە تۆمارە بەستراوەکان)، un (لابردنی بەستنەوە)، top (دێڕی زیادە) */
V.recMenu = (r0, o = {}, p) => { const r = get(r0.id); if (!r || r.del) return null; const t = r.t, pane = KS.isPane(t), lk = V.lockd(r), c = KS.contactOf(r), n = c?.phone && KS.phone(c.phone), mny = KS.can('money'), up = x => { KS.db.save({ ...get(r.id), ...x }); UI.saved(); };
  if (t === 'inbox') return [[_t('کردنەوە'), () => V.openInbox(r), 'edit']];
  const A = pane ? KS.acts(r) : {}, talk = c && ['contact', 'shoot', 'sale', 'quote', 'payment', 'appointment', 'voucher'].includes(t);
  const del = async () => { const here = location.hash === '#' + t + '-' + r.id; if (!await UI.del(r.id)) return; KS.picked = null; if (here) { if (KS.LS[t]) KS.LS[t].cur = null; KS.go(t + 's'); } else KS.render(); };
  const edit = () => r.taxReport ? KS.toast(_t('ئەم تۆمارە لە ڕاپۆرتی باجدایە و ناگۆڕدرێت'), 'bad') : pane ? UI.form(t, r) : KS.open(r);
  return [...(o.top || []), (pane || t === 'doc' || t === 'msg') && [_t('کردنەوە'), o.open || (() => KS.open(r)), 'next'], t !== 'doc' && t !== 'msg' && [_t('گۆڕین…'), !lk && edit, 'edit'],
    talk && '-', talk && [_t('ئیمەیڵ بنێرە…'), () => V.compose(r, '', 'email'), 'msg'], talk && [_t('کۆپیکردنی ئیمەیڵ'), c.email && (() => UI.copy(c.email))], talk && [_t('نامەی مۆبایل بنێرە…'), () => V.compose(r, '', 'sms'), 'msg'], talk && [_t('کردنەوەی واتسئاپ'), n && (() => open('https://wa.me/' + n, '_blank', 'noopener'))], talk && [_t('کۆپیکردنی ژمارەی مۆبایل'), c.phone && (() => UI.copy(c.phone))],
    '-', t === 'shoot' && [_t('گۆڕینی دۆخ…'), !lk && (() => setTimeout(() => UI.menu(p, Object.entries(KS.ST).map(([k, l]) => [(k === r.status ? '✓ ' : '') + l, () => UI.status(r.id, k), '', 'mi'])))), 'sync'],
    t === 'task' && [r.done ? _t('نیشانەکردن وەک تەواونەبوو') : _t('نیشانەکردن وەک تەواوبوو'), () => up({ done: !r.done, doneAt: r.done ? '' : KS.D.today() }), 'sync'],
    t === 'sale' && mny && !r.invDate && [_t('دروستکردنی پسوولە'), !lk && (() => V.makeInvoice(r)), 'sale'], (t === 'sale' && r.invDate || t === 'purchase') && mny && [_t('زیادکردنی پارەدان'), KS.due(r) > 0 && (() => V.pay(r)), 'pay'],
    t === 'quote' && mny && [_t('قبوڵکردنی نرخنامە…'), !lk && r.status !== 'acc' && (() => { up({ status: 'acc' }); V.quoteToSale(r.id); }), 'sale'], t === 'quote' && mny && [_t('ڕەتکردنەوەی نرخنامە'), !lk && !['acc', 'rej'].includes(r.status) && (() => up({ status: 'rej' }))],
    ['shoot', 'appointment'].includes(t) && r.date && [_t('پیشاندان لە بینینی ڕۆژ'), () => V.showDay(r.date, r.id), 'cal'],
    A.print && [_t('چاپ یان PDF'), A.print, 'print'], A.dup && [_t('کۆپیکردنی تۆمار'), A.dup, 'dup'],
    '-', o.linked && [_t('لابردنی بەستنەوە…'), o.un && (async () => { if (await UI.confirm(_t('لابردنی بەستنەوە'), _t`بەستنەوەی «${KS.title(r)}» لاببرێت؟ تۆمارەکە خۆی ناسڕدرێتەوە.`)) { await o.un(); KS.picked = null; UI.saved(); } }), 'minus'],
    !(o.linked && t === 'resource') && [_t('سڕینەوە'), !lk && del, 'del', 'bad']].filter(Boolean).filter((x, i, L) => x !== '-' || i && L[i - 1] !== '-' && i < L.length - 1).map(x => x === '-' || x[2] ? x : [x[0], x[1], '', 'ni']); };
/* دێڕێک کە تۆمارێکە */
V.recRow = (el, r, o = {}) => UI.row(el, { id: r.id, sel: o.sel !== false, open: o.open || (() => KS.open(r)), onpick: o.onpick, menu: o.menu || (p => V.recMenu(r, o, p)) });
})();
