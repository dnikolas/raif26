import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('docs', { recursive: true });
copyFileSync('dist/index.html', 'docs/index.html');
