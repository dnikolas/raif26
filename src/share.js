import { story } from './data.js';
import { images } from './assets.js';

const FILE_NAME = 'reestr-itogi-2026.png';

let cachedFile = null;
let preparing = null;
let previewUrl = '';

function load(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

async function renderCardBlob() {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  const bg = await load(images.finale);

  ctx.fillStyle = '#c9daf6';
  ctx.fillRect(0, 0, 1080, 1920);

  const scale = Math.max(1080 / bg.width, 1100 / bg.height);
  const dw = bg.width * scale;
  const dh = bg.height * scale;
  ctx.drawImage(bg, (1080 - dw) / 2, 80, dw, dh);

  const grad = ctx.createLinearGradient(0, 980, 0, 1920);
  grad.addColorStop(0, 'rgba(20,12,8,0)');
  grad.addColorStop(0.28, 'rgba(20,12,8,.82)');
  grad.addColorStop(1, 'rgba(20,12,8,.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 900, 1080, 1020);

  ctx.fillStyle = '#f0c14a';
  ctx.font = '800 36px Nunito, sans-serif';
  ctx.fillText('ИТОГИ 2026', 72, 1120);

  ctx.fillStyle = '#fff8ee';
  ctx.font = '900 64px Nunito, sans-serif';
  wrap(ctx, story.title, 72, 1200, 936, 72);

  story.summary.forEach((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 72 + col * 480;
    const y = 1400 + row * 120;
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    roundRect(ctx, x, y, 450, 100, 24);
    ctx.fill();
    ctx.fillStyle = '#fff8ee';
    ctx.font = '900 40px Nunito, sans-serif';
    ctx.fillText(item.value, x + 24, y + 46);
    ctx.font = '700 24px Nunito, sans-serif';
    ctx.fillStyle = 'rgba(255,248,238,.86)';
    ctx.fillText(item.label, x + 24, y + 80);
  });

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export function prepareShareCard() {
  if (cachedFile) return Promise.resolve(cachedFile);
  if (!preparing) {
    preparing = renderCardBlob().then((blob) => {
      cachedFile = new File([blob], FILE_NAME, { type: 'image/png' });
      return cachedFile;
    });
  }
  return preparing;
}

function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function closePreview() {
  document.querySelector('.share-preview')?.remove();
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = '';
  }
}

function showPreview(file) {
  closePreview();
  previewUrl = URL.createObjectURL(file);
  const box = document.createElement('div');
  box.className = 'share-preview';
  box.innerHTML = `
    <button class="share-preview-close" type="button" aria-label="Закрыть">Закрыть</button>
    <img src="${previewUrl}" alt="Итоги года 2026">
    <p>Нажмите и удерживайте картинку, чтобы сохранить или отправить её.</p>
  `;
  box.querySelector('.share-preview-close').addEventListener('click', closePreview);
  document.body.appendChild(box);
}

async function shareOrDownload(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: story.title,
        text: 'Итоги года 2026 на Реестре владельцев ПИФ',
      });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }

  if (isIOS()) {
    showPreview(file);
    return;
  }

  downloadFile(file);
}

export function saveShareCard() {
  if (cachedFile) {
    shareOrDownload(cachedFile);
    return;
  }
  prepareShareCard().then(shareOrDownload);
}

function wrap(ctx, text, x, y, max, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > max) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lh;
    } else line = test;
  });
  if (line) ctx.fillText(line, x, yy);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
