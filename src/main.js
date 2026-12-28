import gsap from 'gsap';
import './styles.css';
import { story } from './data.js';
import { images } from './assets.js';
import { createFx } from './effects.js';
import { prepareShareCard, saveShareCard } from './share.js';

const SLIDE_MS = 9000;
const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const tones = {
  cover: { bg: '#d7b45a', tone: 'light' },
  ops: { bg: '#adc4ed', tone: 'light' },
  funds: { bg: '#dce6ff', tone: 'light' },
  registry: { bg: '#c5efd8', tone: 'light' },
  chat: { bg: '#e8c56a', tone: 'light' },
  gov: { bg: '#fcd7ba', tone: 'light' },
  bday: { bg: '#fcd7ba', tone: 'light' },
  finale: { bg: '#c9daf6', tone: 'light' },
};

const artFor = {
  cover: images.cover,
  ops: images.ops,
  funds: images.funds,
  registry: images.registry,
  gov: images.gov,
  bday: images.bday,
  finale: images.finale,
};

function formatNum(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}

function digitsHtml(n) {
  return formatNum(n).split('').map((ch) => {
    if (ch === '\u00a0') return '<span class="sep">&nbsp;</span>';
    const reel = Array.from({ length: 10 }, (_, d) => `<b>${d}</b>`).join('');
    return `<span class="digit" data-digit="${ch}"><span class="reel">${reel}</span></span>`;
  }).join('');
}

function renderSlide(slide, index) {
  const tone = tones[slide.id];
  const art = artFor[slide.id];
  const artBlock = art
    ? `<div class="art-wrap"><img class="art" src="${art}" alt=""></div>`
    : '';

  let extra = '';
  if (slide.kind === 'funds') {
    extra = `<button class="hotspot hotspot-art" data-shake aria-label="Встряхнуть снежный шар"></button>`;
  }
  if (slide.kind === 'chat') {
    extra = `<img class="chat-bg" src="${images.cover}" alt="">
      <div class="chat-stack">${slide.greetings.map((g) => `<div class="bubble">${g}</div>`).join('')}</div>`;
  }
  if (slide.kind === 'bday') {
    extra = `<button class="hotspot hotspot-art" data-candy aria-label="Раскрыть конфету"></button>`;
  }

  let copy = '';
  if (slide.kind === 'cover') {
    copy = `<div class="copy">
      <div class="kicker">${slide.kicker}</div>
      <h1 class="title">${slide.title}</h1>
      <p class="subtitle">${slide.subtitle}</p>
      <p class="hint">${slide.hint}</p>
      <button class="cta" data-start>${slide.cta}</button>
    </div>`;
  } else if (slide.kind === 'finale') {
    copy = `<div class="copy">
      <div class="kicker">${slide.kicker}</div>
      <p class="note">${slide.greeting}</p>
      <div class="summary">${story.summary.map((s) => `<div><strong>${s.value}</strong><span>${s.label}</span></div>`).join('')}</div>
      <div class="row-btns">
        <button class="cta" data-save>${slide.save}</button>
        <button class="ghost" data-replay>${slide.replay}</button>
      </div>
    </div>`;
  } else {
    copy = `<div class="copy">
      <div class="kicker">${slide.kicker}</div>
      <div class="num" data-count="${slide.value}">${digitsHtml(slide.value)}</div>
      <p class="unit">${slide.unit}</p>
      ${slide.kind === 'funds' ? `<div class="chips">${Array.from({ length: slide.value }, (_, i) => `<span class="chip${i < slide.opif ? ' is-opif' : ''}"></span>`).join('')}</div>` : ''}
      ${slide.extra ? `<p class="note">${slide.extra}</p>` : ''}
      ${slide.note ? `<p class="note">${slide.note}</p>` : ''}
      ${slide.hint ? `<p class="hint">${slide.hint}</p>` : ''}
    </div>`;
  }

  return `<section class="slide" data-id="${slide.id}" data-kind="${slide.kind}" data-tone="${tone.tone}" data-index="${index}" style="--bg:${tone.bg}">
    <div class="bg"></div>
    ${artBlock}
    ${extra}
    <div class="flash"></div>
    <div class="veil"></div>
    ${copy}
  </section>`;
}

const app = document.querySelector('#app');
app.innerHTML = `<div class="shell">
  <div class="stage" id="stage">
    <div class="progress" id="progress">${story.slides.map(() => '<span><i></i></span>').join('')}</div>
    ${story.slides.map(renderSlide).join('')}
    <canvas class="fx" id="fx"></canvas>
    <div class="sr" id="live" aria-live="polite"></div>
  </div>
</div>`;

const stage = document.querySelector('#stage');
const slides = [...document.querySelectorAll('.slide')];
const bars = [...document.querySelectorAll('.progress i')];
const live = document.querySelector('#live');
const fx = createFx(document.querySelector('#fx'));

let index = 0;
let started = false;
let paused = false;
let holding = false;
let timer = 0;
let startedAt = 0;
let remain = SLIDE_MS;
let interacting = false;
let pointer = null;

function announce(slide) {
  live.textContent = slide.kind === 'cover' || slide.kind === 'finale'
    ? (slide.title || story.title)
    : `${formatNum(slide.value)} ${slide.unit}`;
}

function setProgress(i, ratio) {
  bars.forEach((bar, n) => {
    bar.style.width = n < i ? '100%' : n === i ? `${Math.round(ratio * 100)}%` : '0%';
  });
}

function stopTimer() {
  if (timer) cancelAnimationFrame(timer);
  timer = 0;
}

function tickTimer(now) {
  if (!started || paused || holding || reduce() || index === 0 || index === slides.length - 1) {
    setProgress(index, index === 0 ? 0 : 1);
    return;
  }
  const ratio = Math.min(1, (now - startedAt) / remain);
  setProgress(index, ratio);
  if (ratio >= 1) {
    go(index + 1);
    return;
  }
  timer = requestAnimationFrame(tickTimer);
}

function startTimer() {
  stopTimer();
  remain = SLIDE_MS;
  startedAt = performance.now();
  if (!reduce() && started && index > 0 && index < slides.length - 1) {
    timer = requestAnimationFrame(tickTimer);
  } else {
    setProgress(index, index === 0 ? 0 : 1);
  }
}

function animateCount(slideEl) {
  const num = slideEl.querySelector('.num');
  if (!num) return;
  const digits = [...num.querySelectorAll('.digit')];
  if (reduce()) {
    digits.forEach((d) => {
      d.querySelector('.reel').style.transform = `translateY(${-Number(d.dataset.digit) * 0.9}em)`;
    });
    return;
  }
  digits.forEach((d, i) => {
    const target = Number(d.dataset.digit);
    gsap.fromTo(d.querySelector('.reel'), { y: 0 }, {
      y: `${-target * 0.9}em`,
      duration: 0.9 + i * 0.05,
      delay: 0.15 + i * 0.04,
      ease: 'power3.out',
    });
  });
}

function playSlide(slideEl) {
  const kind = slideEl.dataset.kind;
  const art = slideEl.querySelector('.art-wrap');
  const copy = slideEl.querySelector('.copy');
  const bits = copy ? [...copy.children] : [];
  gsap.killTweensOf([art, copy, ...bits].filter(Boolean));
  gsap.set(slideEl, { opacity: 1, y: 0 });

  if (reduce()) {
    gsap.set([art, ...bits], { clearProps: 'all', opacity: 1, y: 0, scale: 1 });
    animateCount(slideEl);
    return;
  }

  if (art) {
    gsap.fromTo(art, { scale: 1.14, y: 16 }, { scale: 1, y: 0, duration: 1.1, ease: 'power3.out' });
    if (kind === 'cover') {
      gsap.fromTo(art, { scale: 1.18, x: -18 }, { scale: 1.04, x: 0, duration: 2.4, ease: 'power2.out' });
      gsap.to(art, { scale: 1.08, duration: 8, delay: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
    if (kind === 'stat' && slideEl.dataset.id === 'registry') {
      gsap.fromTo(art, { rotate: -2 }, { rotate: 2, duration: 2.2, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    }
    if (slideEl.dataset.id === 'gov') {
      gsap.fromTo(art, { x: -28 }, { x: 16, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
    if (slideEl.dataset.id === 'finale') {
      gsap.to(art, { y: -8, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    }
  }

  gsap.fromTo(bits, { y: 28, opacity: 0 }, {
    y: 0, opacity: 1, duration: 0.7, stagger: 0.08, delay: 0.12, ease: 'back.out(1.4)',
  });

  animateCount(slideEl);

  if (kind === 'funds') {
    slideEl.dataset.shaken = '';
    gsap.set(slideEl.querySelectorAll('.chip'), { opacity: 0, scale: 0.4 });
    gsap.delayedCall(2.6, () => {
      if (slideEl.classList.contains('is-active') && !slideEl.dataset.shaken) revealFunds(slideEl);
    });
  }
  if (kind === 'chat') {
    const bubbles = slideEl.querySelectorAll('.bubble');
    gsap.fromTo(bubbles, { y: 18, opacity: 0, scale: 0.92 }, {
      y: 0, opacity: 1, scale: 1, duration: 0.45, stagger: 0.12, delay: 0.2, ease: 'back.out(1.6)',
    });
    gsap.fromTo(slideEl.querySelector('.chat-bg'), { opacity: 0 }, { opacity: 0.34, duration: 0.8, delay: 0.15, ease: 'power2.out' });
  }
  if (kind === 'bday') slideEl.dataset.opened = '';
  if (slideEl.dataset.id === 'registry') {
    const flash = slideEl.querySelector('.flash');
    gsap.fromTo(flash, { opacity: 0.9 }, { opacity: 0, duration: 0.8, delay: 0.35, ease: 'power2.out' });
  }
}

function revealFunds(slideEl) {
  const chips = slideEl.querySelectorAll('.chip');
  gsap.to(chips, {
    opacity: 1, scale: 1, duration: 0.4, stagger: 0.03, ease: 'back.out(1.8)',
  });
}

function shakeGlobe(slideEl) {
  const art = slideEl.querySelector('.art-wrap');
  const hint = slideEl.querySelector('.hint');
  slideEl.dataset.shaken = '1';
  fx.blizzard(110);
  fx.burst('confetti', 24, { x: stage.clientWidth * 0.5, y: stage.clientHeight * 0.28 });
  if (!reduce()) {
    gsap.fromTo(art, { x: 0, rotate: 0 }, {
      keyframes: [
        { x: -14, rotate: -4, duration: 0.08 },
        { x: 14, rotate: 4, duration: 0.08 },
        { x: -10, rotate: -3, duration: 0.08 },
        { x: 8, rotate: 2, duration: 0.08 },
        { x: 0, rotate: 0, duration: 0.14 },
      ],
    });
  }
  revealFunds(slideEl);
  if (hint) hint.textContent = 'Метель улеглась: 40 фондов, из них 6 ОПИФ';
}

function unwrapCandy(slideEl) {
  const art = slideEl.querySelector('.art-wrap');
  const hint = slideEl.querySelector('.hint');
  slideEl.dataset.opened = '1';
  fx.burst('coins', 36, { x: stage.clientWidth * 0.52, y: stage.clientHeight * 0.3 });
  fx.burst('confetti', 64, { x: stage.clientWidth * 0.52, y: stage.clientHeight * 0.3 });
  if (!reduce()) {
    gsap.fromTo(art, { scale: 1, rotate: 0 }, {
      keyframes: [
        { scale: 1.08, rotate: -2, duration: 0.16 },
        { scale: 0.98, rotate: 2, duration: 0.14 },
        { scale: 1, rotate: 0, duration: 0.18 },
      ],
    });
  }
  if (hint) hint.textContent = 'С праздником!';
}

function go(next) {
  const clamped = Math.max(0, Math.min(slides.length - 1, next));
  if (clamped === index && slides[clamped].classList.contains('is-active')) return;
  const prev = slides[index];
  const slide = slides[clamped];
  index = clamped;
  slides.forEach((el) => el.classList.toggle('is-active', el === slide));
  announce(story.slides[index]);

  if (!reduce() && prev !== slide) {
    gsap.fromTo(slide, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' });
    gsap.to(prev, { opacity: 0, duration: 0.28, ease: 'power2.in', onComplete: () => gsap.set(prev, { y: 0 }) });
  } else {
    gsap.set(slide, { opacity: 1, y: 0 });
    if (prev !== slide) gsap.set(prev, { opacity: 0 });
  }

  playSlide(slide);
  fx.start(story.slides[index].id === 'finale' || story.slides[index].id === 'cover' ? 'finale' : 'snow');
  if (story.slides[index].id === 'finale') {
    prepareShareCard();
    const spark = () => { if (index === slides.length - 1) { fx.sparks(10); sparkTimer = setTimeout(spark, 700); } };
    clearTimeout(sparkTimer);
    sparkTimer = setTimeout(spark, 400);
  } else {
    clearTimeout(sparkTimer);
  }
  startTimer();
}

let sparkTimer = 0;

function next() { if (index < slides.length - 1) go(index + 1); }
function prev() { if (index > 0) go(index - 1); }

  stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) {
    pointer = null;
    return;
  }
  pointer = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId };
  holding = true;
  paused = true;
  stage.classList.add('paused');
  stopTimer();
  remain = Math.max(400, remain - (performance.now() - startedAt));
});

stage.addEventListener('pointerup', (e) => {
  if (!pointer) return;
  const dx = e.clientX - pointer.x;
  const dy = e.clientY - pointer.y;
  const dt = Date.now() - pointer.t;
  holding = false;
  paused = false;
  stage.classList.remove('paused');
  const moved = Math.hypot(dx, dy);

  if (moved > 50) {
    if (Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0) next(); else prev();
    } else if (dx < 0) next(); else prev();
  } else if (dt < 220 && started) {
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width * 0.28) prev(); else next();
  } else {
    startedAt = performance.now();
    timer = requestAnimationFrame(tickTimer);
  }
  pointer = null;
});

stage.addEventListener('pointercancel', () => {
  holding = false;
  paused = false;
  pointer = null;
  stage.classList.remove('paused');
  startedAt = performance.now();
  timer = requestAnimationFrame(tickTimer);
});

stage.addEventListener('click', (e) => {
  if (e.target.closest('[data-start]')) {
    started = true;
    go(1);
  }
  if (e.target.closest('[data-replay]')) {
    started = true;
    go(0);
    started = false;
  }
  if (e.target.closest('[data-save]')) saveShareCard();
  if (e.target.closest('[data-shake]')) {
    interacting = true;
    shakeGlobe(slides[index]);
    setTimeout(() => { interacting = false; }, 50);
  }
  if (e.target.closest('[data-candy]')) {
    interacting = true;
    unwrapCandy(slides[index]);
    setTimeout(() => { interacting = false; }, 50);
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
    e.preventDefault();
    if (!started && index === 0) { started = true; go(1); }
    else next();
  }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault();
    prev();
  }
});

window.addEventListener('resize', () => fx.resize());

slides[0].classList.add('is-active');
playSlide(slides[0]);
fx.start('finale');
announce(story.slides[0]);
setProgress(0, 0);

// silence unused flag for future pause UI
void interacting;
