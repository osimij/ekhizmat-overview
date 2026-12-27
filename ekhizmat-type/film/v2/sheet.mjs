import { createCanvas } from '@napi-rs/canvas'; import { writeFileSync } from 'node:fs'; import { draw, prepare, DUR } from './film.mjs';
const a = process.argv[2], at = a.includes('-') ? (([x, y, n]) => Array.from({ length: n }, (_, i) => x + (y - x) * i / (n - 1)))(a.split('-').map(Number)) : a.split(',').map(Number), cols = +(process.argv[3] || 4), w = +(process.argv[4] || 480), out = process.argv[5] || 'build/sheet.jpg';
const h = w * 9 / 16, s = createCanvas(cols * w, Math.ceil(at.length / cols) * h), x = s.getContext('2d'), c = createCanvas(1920, 1080), y = c.getContext('2d'); x.fillStyle = '#666'; x.fillRect(0, 0, s.width, s.height);
for (let i = 0; i < at.length; i++) { await prepare(at[i]); y.setTransform(1, 0, 0, 1, 0, 0); draw(y, at[i]); x.drawImage(c, (i % cols) * w, Math.floor(i / cols) * h, w - 3, h - 3); }
writeFileSync(out, s.toBuffer('image/jpeg', 90));
