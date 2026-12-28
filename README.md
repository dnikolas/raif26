# Итоги года 2026 на Реестре владельцев ПИФ

Вертикальная история из восьми экранов. Готовый файл для публикации: `docs/index.html`. Он самодостаточный, его можно открыть локально или выложить на GitHub Pages.

## Как открыть

Откройте `docs/index.html` в браузере. Либо:

```bash
npm install
npm run dev
```

## Как выложить на GitHub Pages

1. Залейте репозиторий на GitHub.
2. Settings → Pages → Deploy from a branch.
3. Branch: `main`, folder: `/docs`.

## Как выложить в Timeweb App Platform

Фреймворк: Vite (или другой frontend на Vite).

- Команда сборки: `npm run build`
- Директория сборки: `dist`

Если выбран режим HTML/CSS/JS без сборки, укажите директорию проекта `docs`.

Цифры и тексты правятся в `src/data.js`. После правок:

```bash
npm run build
```

Управление: кнопка «Распаковать», тап справа или слева, свайп, стрелки. Удержание ставит историю на паузу.

Превью для Telegram и других чатов берётся из `docs/og.jpg` и метатегов Open Graph в `index.html`.
