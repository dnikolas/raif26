import { copyFileSync, existsSync, mkdirSync } from 'node:fs';

mkdirSync('docs', { recursive: true });
copyFileSync('dist/index.html', 'docs/app.html');
copyFileSync('share/index.html', 'docs/index.html');

for (const file of ['og.jpg']) {
  const fromDist = `dist/${file}`;
  const fromPublic = `public/${file}`;
  if (existsSync(fromDist)) copyFileSync(fromDist, `docs/${file}`);
  else if (existsSync(fromPublic)) copyFileSync(fromPublic, `docs/${file}`);
}
