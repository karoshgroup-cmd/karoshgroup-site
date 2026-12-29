/* زمانی سیستەم: کوردی یان ئینگلیزی. هەر ئامێرێک زمانی خۆی هەڵدەبژێرێت */
'use strict';
const KS_I = window.KS_I = { ui: 'ku' };
try { if (!/portal\.html$/.test(location.pathname) && localStorage.getItem('ks-lang') === 'en') KS_I.ui = 'en'; } catch {}
KS_I.cur = KS_I.ui; KS_I.en = KS_I.ui === 'en';
/* کارێک بە زمانێکی دیاریکراو، بۆ نموونە نامەی کڕیار بە زمانی کڕیار */
KS_I.in = (l, f) => { const o = KS_I.cur; KS_I.cur = l; try { return f(); } finally { KS_I.cur = o; } };
KS_I.set = l => { try { localStorage.setItem('ks-lang', l); } catch {} location.reload(); };
const _t = (s, ...v) => {
  const E = KS_I.cur === 'en' && window.KS_EN;
  if (typeof s === 'string') return E && E[s] || s;
  const t = E && E[s.join('{}')];
  return t ? t.replace(/\{(\d)\}/g, (m, i) => v[i]).replace(/(^|[^\d.,])1 (day|record|contact|purchase|message|change|row|item)s\b/g, (m, a, w) => a + '1 ' + w) : s.reduce((a, x, i) => a + v[i - 1] + x);
};
/* شێوازی بەرنامەکە لە هەردوو زماندا لە چەپەوەیە، تەنیا نووسینەکان کوردین. پەڕەی کڕیار و چاپ وەک خۆیان دەمێننەوە */
KS_I.kl = !KS_I.en && !/portal\.html$/.test(location.pathname); if (KS_I.kl) { document.documentElement.dir = 'ltr'; document.documentElement.classList.add('kl');
  /* بۆشاییەکان بەپێی چەپ و ڕاست دادەنرێن، بۆ ئەوەی نووسینی کوردی نەیانگۆڕێت */
  const fix = L => [...L].forEach(r => { if (r.style && /-inline-(start|end)/.test(r.style.cssText) && !/portal|kiosk/.test(r.selectorText)) r.style.cssText = r.style.cssText.replace(/inset-inline-start/g, 'left').replace(/inset-inline-end/g, 'right').replace(/-inline-start/g, '-left').replace(/-inline-end/g, '-right'); if (r.cssRules?.length) fix(r.cssRules); });
  [...document.styleSheets].forEach(s => { try { fix(s.cssRules); } catch {} }); }
if (KS_I.en) { document.documentElement.lang = 'en'; document.documentElement.dir = 'ltr'; document.title = 'Karosh System'; }
