// Run with node scripts/render-wallet-emblem.mjs after changing the vector.
// Bake light and shadow once. All five cards share the same transparent plates.
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const art = new URL('../apps/mobile/art/', import.meta.url);
const source = await readFile(new URL('crown.svg', art), 'utf8');
const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' });
try {
  const page = await browser.newPage();
  const textures = await page.evaluate(render, source);
  for (const [name, data] of Object.entries(textures)) {
    await writeFile(new URL(name + '.webp', art), Buffer.from(data.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}

function render(source) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const textures = {};
  const svg = new DOMParser().parseFromString(source, 'image/svg+xml');
  const [, , width, height] = svg.documentElement.getAttribute('viewBox').split(' ').map(Number);
  const scale = Math.min(480 / width, 406 / height);
  const crown = new Path2D([...svg.querySelectorAll('path')].map(p => p.getAttribute('d')).join(' '));
  const clamp = n => Math.min(1, Math.max(0, n));
  let seed = 7;
  const noise = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296 - .5);

  function mask(blur, stroke = 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-width / 2, -height / 2);
    if (blur) ctx.filter = 'blur(' + blur + 'px)';
    ctx.lineJoin = 'round';
    if (stroke) { ctx.lineWidth = stroke / scale; ctx.stroke(crown); }
    else ctx.fill(crown);
    ctx.restore();
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data.filter((_, i) => i % 4 === 3);
  }

  function bake(name, width, height, shader) {
    canvas.width = width;
    canvas.height = height;
    const color = shader();
    const image = ctx.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      image.data.set(color(i, i % width - width / 2, Math.floor(i / width) - height / 2), i * 4);
    }
    ctx.putImageData(image, 0, 0);
    const plate = document.createElement('canvas');
    const scale = name === 'seal' ? .625 : 1;
    plate.width = width * scale;
    plate.height = height * scale;
    const output = plate.getContext('2d');
    output.imageSmoothingQuality = 'high';
    output.drawImage(canvas, 0, 0, plate.width, plate.height);
    textures[name] = plate.toDataURL('image/webp', .87);
  }

  // A narrow V-cut follows the outline. A broader bevel models a pressed die.
  for (const name of ['engraved', 'raised', 'recessed']) {
    bake(name, 520, 440, () => {
      const line = name === 'engraved';
      const direction = name === 'raised' ? 1 : -1;
      const edge = mask(line ? 1.3 : 1.15, line ? 3.6 : 0);
      const body = mask(6);
      return (i,x,y) => {
        if (Math.abs(y) > 217) return [0,0,0,0];
        const light = direction * (.57 * (edge[i+2] - edge[i-2]) + .83 * (edge[i+1040] - edge[i-1040]));
        const slope = direction * (body[i+520] - body[i-520] + body[i+1] - body[i-1]);
        const shade = line ? light * 1.15 - edge[i] * .32 - body[i] * .035
          : light * .88 + slope * 1.8 + direction * edge[i] * (direction > 0 ? .145 : .34);
        const tone = shade > 0 ? 255 : 0;
        const strength = line ? .95 : shade > 0 && direction > 0 ? .64 : shade < 0 && direction < 0 ? .72 : 1;
        return [tone, tone, tone, Math.abs(shade) * strength];
      };
    });
  }

  // Recessed silver. The slope of the cut reflects a strip light on the
  // lower lip and the dark surroundings on the upper lip. Render once at 12x
  // the displayed size so the smallest stars retain their bevel on a phone.
  bake('platinum', 520, 440, () => {
    const shape = mask(0), cut = mask(2), soft = mask(5);
    const bell = x => Math.exp(-x*x);
    const brush = Array.from({ length: 440 }, () => noise() * 10);
    return (i, x, y) => {
      if (!soft[i] && !shape[i]) return [0, 0, 0, 0];
      const dx = (cut[i+2] - cut[i-2]) / 150;
      const dy = (cut[i+1040] - cut[i-1040]) / 150;
      const nz = 1 / Math.hypot(dx, dy, 1);
      const reflection = -(dx*.56 + dy*.83) * nz;
      const rim = Math.min(1, (1 - nz)*4);
      const u = (x*.82 + y*.41)/240;
      const satin = 165 + 97*bell((u+.5)/.18) - 79*bell((u+.15)/.14)
        + 108*bell((u-.14)/.15) - 64*bell((u-.42)/.13) + 85*bell((u-.75)/.12);
      const light = 122 + 246*reflection + 80*bell((reflection-.42)/.17);
      const l = (1-rim)*satin + rim*light + brush[y+220] + noise()*11;
      if (shape[i]) return [l-6,l+1,l+9,shape[i]];
      const lip = reflection > 0 ? 255 : 0;
      return [lip,lip,lip,Math.min(190,cut[i]*1.4 + soft[i]*.45)];
    };
  });

  // The seal has a softly uneven poured lip and two circular tooling marks.
  bake('seal', 832, 832, () => {
    const fine = mask(1.25), broad = mask(5);
    const relief = new Float32Array(fine.length);
    const rim = new Float32Array(fine.length);
    const bell = x => Math.exp(-x*x);
    for (let i = 0; i < relief.length; i++) {
      const x = i % 832 - 416, y = Math.floor(i / 832) - 416;
      const r = Math.hypot(x,y), a = Math.atan2(y,x);
      const radius = 379 + 10*Math.sin(5*a+.8) + 5*Math.sin(8*a) + 4*Math.cos(13*a) + 2*Math.sin(17*a);
      rim[i] = radius - r;
      const lip = (r - 300) / (radius - 300);
      relief[i] = 5*fine[i]/255 + 8*broad[i]/255 + 9*bell((r-285)/5) - 3*bell((r-294)/4)
        + 6*bell((r-300)/5) + 35*bell((lip-.53)/.36) - 16*bell((lip-1.04)/.105);
    }
    return (i,x,y) => {
      if (rim[i] < 0) return [0,0,0,0];
      const dx = (relief[i+1] - relief[i-1]) / 2;
      const dy = (relief[i+832] - relief[i-832]) / 2;
      const nz = 1/Math.hypot(dx,dy,1);
      const facing = (.58*dx+.82*dy)*nz;
      const glint = Math.pow(clamp((.34*dx+.46*dy+.82)*nz), 20);
      const grain = (noise()+noise())*16;
      const ambient = (broad[i-3332] - broad[i]) / 255;
      const l = 158 + 99*facing + 89*glint + 32*fine[i]/255 - ambient*126 - 28*(1-nz)
        - .06*(x+y) + 11*Math.cos(.022*(x-y)) + grain;
      return [l+23, l-8, l*.78-28+glint*52, 255*clamp(rim[i])];
    };
  });

  // Blind stamping in the corner. The sign of the height field reverses
  // between dies. Each pixel contains only light or shadow, never a fill.
  // Two light positions let the card respond to touch without a live shader.
  for (const [name, sign] of [['emboss', 1], ['deboss', -1]]) {
    for (const side of [-1, 1]) {
      bake(name + (side < 0 ? '-left' : '-right'), 520, 440, () => {
        const crisp = mask(1.25), shoulder = mask(3.7), soft = mask(7);
        const height = Float32Array.from(crisp, (v,i) =>
          sign * (v*.38 + shoulder[i]*.49 + soft[i]*.13) / 255);
        return (i,x,y) => {
          if (Math.abs(y) > 206 || Math.abs(x) > 251 || !soft[i]) return [0,0,0,0];
          const dx = 3.8 * (height[i+1] - height[i-1]);
          const dy = 3.8 * (height[i+520] - height[i-520]);
          const nz = 1 / Math.hypot(dx, dy, 1);
          const toward = nz * (dy*.82 - side*dx*.57);
          const specular = Math.pow(clamp(.6*toward + .8*nz), 19);
          const surface = shoulder[i]/255;
          // The lip casts a shadow onto the lower plane. In a recess,
          // that plane is entirely inside the silhouette.
          const contact = sign > 0 ? (1-surface) : surface;
          const occlusion = contact * (sign > 0 ? soft[i] : 255-soft[i])/255;
          const cast = contact * (sign > 0 ? 1 : -1) *
            (shoulder[i-4*520+side*3] - shoulder[i])/255;
          const light = .42*toward + .48*specular - .29*Math.max(0,-toward)
            - .44*occlusion - .56*Math.max(0,cast) + (sign > 0 ? .06 : -.16)*surface;
          const tone = light > 0 ? 255 : 0;
          return [tone,tone,tone,255*clamp(Math.abs(light))];
        };
      });
    }
  }

  bake('grain', 128, 128, () => () => {
    const v = 128 + noise() * 220;
    return [v,v,v,255];
  });
  return textures;
}
