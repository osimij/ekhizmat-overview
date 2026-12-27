// the woven atlas as one repeatable tile, plus its depth, for the 3D cloth
import { createCanvas } from '@napi-rs/canvas'; import { writeFileSync } from 'node:fs'; import * as A from '../atlas.mjs'; import { Q } from '../film.mjs';
const c = createCanvas(1920, 1920), x = c.getContext('2d'); const u = Q.cloth - Q.atlas; A.woven(x, A.flat(), 1, 420 + u * 46, 1920, 1); writeFileSync('build/atlas.png', c.toBuffer('image/png'));
