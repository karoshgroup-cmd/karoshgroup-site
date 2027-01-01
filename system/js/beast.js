/* ئاژەڵی 3D: کە کلیک لە پاڵەوانێک دەکرێت، ئاژەڵەکەی لە دوورەوە دێتە پێشەوە، دەستی لە شاشە دەدات، پاشان ناوەکە دەردەکەوێت.
   KS.beast(جۆر) کاتێک تەواو دەبێت کە دەستەکە دەدات لە شاشە. کلیکێک تێی دەپەڕێنێت */
'use strict';
(() => {
/* [ڕەنگی ڕووناکی، شوێنی دەست لەناو وێنەکەدا x ،y، جۆری شوێنەوار] */
const B = { lion: ['#ffb300', .5, .86, 'paw'], donkey: ['#a4d63c', .45, .82, 'paw'], mouse: ['#c58cff', .17, .56, 'paw'], cheetah: ['#ff8c1a', .15, .48, 'paw'], fox: ['#ff6a2b', .17, .58, 'paw'], trophy: ['#ffd54a', .5, .45, 'star'], eagle: ['#ffcc33', .5, .8, 'claw'], dragon: ['#ff3a22', .5, .72, 'claw'] };
const MARK = {
  paw: '<ellipse cx="50" cy="66" rx="24" ry="20"/><ellipse cx="17" cy="44" rx="10" ry="14" transform="rotate(-28 17 44)"/><ellipse cx="38" cy="22" rx="10.5" ry="15" transform="rotate(-8 38 22)"/><ellipse cx="63" cy="22" rx="10.5" ry="15" transform="rotate(8 63 22)"/><ellipse cx="84" cy="44" rx="10" ry="14" transform="rotate(28 84 44)"/>',
  claw: '<path d="M22 4 C34 34 36 62 26 96 C46 66 40 30 22 4Z"/><path d="M47 2 C58 34 60 66 50 98 C70 66 64 30 47 2Z"/><path d="M72 4 C84 34 86 62 76 96 C96 66 90 30 72 4Z"/>',
  star: '<path d="M50 0 L61 36 L100 50 L61 64 L50 100 L39 64 L0 50 L39 36Z"/><circle cx="16" cy="16" r="6"/><circle cx="85" cy="80" r="5"/><circle cx="82" cy="14" r="4"/>' };
const src = k => `assets/3d-${k}.webp`;
/* ئەوانەی ڤیدیۆی هۆلۆگرامی ڕاکردن و فڕینیان هەیە. ڤیدیۆکە بە fetch دەهێنرێت تا بەبێ ئینتەرنێتیش کار بکات */
const APPLE = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//.test(navigator.userAgent);
const HOLO = { lion: 1, cheetah: 1, fox: 1, eagle: 1 }, clips = {};
const clip = k => clips[k] ||= fetch(`assets/holo-${k}.webm`).then(r => { if (r.status !== 200) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(e => { delete clips[k]; throw e; });
let ac = null, on = false;
/* دەنگی هاتن و لێدان، بەبێ فایل. دوگمەی بێدەنگی کارتەکە ئەمیش بێدەنگ دەکات */
const sound = (late = 0) => { if (KS.party?.mute) return; try { ac ||= new AudioContext(); ac.resume?.(); const t = ac.currentTime + .02 + late, out = ac.destination;
  const tone = (at, f, to, d, v, w = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + d); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(g).connect(out); o.start(at); o.stop(at + d + .05); };
  const hiss = (at, d, v, f, to) => { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n); const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; l.type = 'lowpass'; l.frequency.setValueAtTime(f, at); l.frequency.exponentialRampToValueAtTime(to, at + d); g.gain.value = v; s.connect(l).connect(g).connect(out); s.start(at); };
  hiss(t, 1.2, .25, 200, 3000); hiss(t + 1.55, .45, .4, 500, 5000); tone(t + 1.98, 150, 40, .5, .7); hiss(t + 1.98, .25, .6, 2500, 200); [72, 76, 79, 84].forEach((m, i) => tone(t + 2.15 + i * .08, 440 * 2 ** ((m - 69) / 12), 440 * 2 ** ((m - 69) / 12), .6, .1, 'triangle')); } catch {} };

KS.beast = kind => { if (KS.noBeast || !B[kind]) return Promise.resolve(); if (on) return new Promise(() => {}); on = true;
  const [glow, fx, fy, mk] = B[kind];
  return new Promise(done => {
    /* Safari و ئایفۆن ڤیدیۆی بێ باگراوند نازانن، لەوێ وێنەی 3D دەردەکەوێت */
    let vid = HOLO[kind] && !APPLE && h('video.bsimg.bsvid', { muted: true, loop: true, playsInline: true, preload: 'auto' });
    if (vid) vid.muted = true;
    let img = vid || h('img.bsimg', { src: src(kind), alt: '', style: { transformOrigin: `${fx * 100}% ${fy * 100}%` } }), stage = h('div.bstage', img);
    const e = h('div.beast', { role: 'button', tabindex: 0, 'aria-label': _t('تێپەڕاندن'), style: { '--g': glow } }, stage), old = document.activeElement, timers = [];
    let shown = false, gone = false;
    const reveal = () => { if (shown) return; shown = true; done(); };
    const close = () => { if (gone) return; gone = true; on = false; timers.forEach(clearTimeout); removeEventListener('keydown', key, true); reveal(); e.classList.add('out'); setTimeout(() => e.remove(), 420); if (old?.isConnected) old.focus?.({ preventScroll: true }); };
    const key = x => { x.preventDefault(); x.stopPropagation(); close(); };
    const at = (ms, f) => timers.push(setTimeout(f, ms));
    e.onclick = close; addEventListener('keydown', key, true); document.body.append(e); e.focus({ preventScroll: true });
    const go = () => { if (gone) return;
      const r = img.getBoundingClientRect(), px = vid ? innerWidth / 2 : r.left + r.width * fx, py = vid ? innerHeight * .54 : r.top + r.height * fy, dx = vid ? 0 : (innerWidth / 2 - px) * .75, dy = vid ? 0 : (innerHeight * .56 - py) * .55;
      /* ڤیدیۆ: لە دوورەوە دێت، ماوەیەک ڕادەکات، پاشان بەرەو شاشە باز دەدات */
      const film = [{ offset: 0, opacity: 0, transform: 'scale(.12)' }, { offset: .06, opacity: 1 }, { offset: .24, transform: 'scale(1)' }, { offset: .7, transform: 'scale(1.06)', easing: 'ease-in' }, { offset: .82, opacity: 1, transform: 'scale(1.5)' }, { offset: 1, opacity: 1, transform: 'scale(1.2)' }];
      sound(vid ? 1.35 : 0); e.classList.add('go');
      img.animate(vid ? film : [
        { offset: 0, opacity: 0, transform: 'perspective(900px) translate3d(0,-6%,-2600px) rotateY(55deg)' },
        { offset: .12, opacity: 1 },
        { offset: .4, transform: 'perspective(900px) translate3d(0,3%,40px) rotateY(-14deg)' },
        { offset: .5, transform: 'perspective(900px) translate3d(0,0,0) rotateY(6deg)' },
        { offset: .58, transform: 'perspective(900px) translate3d(0,-2%,-90px) rotateX(-10deg) rotate(-3deg) scale(.94)' },
        { offset: .66, transform: `perspective(900px) translate3d(${dx}px,${dy}px,0) rotateX(6deg) rotate(3deg) scale(1.75)`, easing: 'ease-out' },
        { offset: .74, transform: `perspective(900px) translate3d(${dx}px,${dy}px,0) rotate(2deg) scale(1.66)` },
        { offset: 1, opacity: 1, transform: 'perspective(900px) translate3d(0,0,0) scale(1.04)' }
      ], { duration: vid ? 4200 : 3000, easing: vid ? 'linear' : 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
      at(vid ? 3350 : 1980, () => { const m = h('span.bsmark', { style: { left: px + dx + 'px', top: py + dy + 'px' } }); m.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${MARK[mk]}</svg>`;
        const ring = n => h('span.bsring', { style: { left: px + dx + 'px', top: py + dy + 'px', animationDelay: n * .13 + 's' } });
        stage.append(ring(0), ring(1), ring(2), m); e.classList.add('hit'); });
      at(vid ? 4450 : 3100, close); };
    let went = false; const start = () => { if (!went) { went = true; go(); } };
    const still = () => { if (went || gone) return; const i = h('img.bsimg', { src: src(kind), alt: '', style: { transformOrigin: `${fx * 100}% ${fy * 100}%` } }); img.replaceWith(i); img = i; vid = null; i.decode().then(start, close); };
    if (vid) { clip(kind).then(u => { if (gone || went) return; vid.src = u; vid.onplaying = start; vid.play().catch(still); }, still); at(2500, () => still()); }
    else { img.decode().then(start, () => { timers.length || close(); }); at(1500, start); }
  }); };
addEventListener('load', () => setTimeout(() => Object.keys(B).forEach(k => { if (HOLO[k]) clip(k).catch(() => {}); else new Image().src = src(k); }), 4000));
})();
