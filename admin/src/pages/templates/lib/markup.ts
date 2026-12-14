import { knownDocumentPlaceholders } from '@/mocks/templates/placeholders';
import { notificationPlaceholders } from '@/mocks/templates/placeholders';
import type {
  BuilderNode, BuilderSource, LocalizedTexts, Lang, NotificationChannel, Section,
} from '@/mocks/templates/types';
import { LANGS } from '@/mocks/templates/types';

/* ---------------- Document placeholders: {{name}} ---------------- */

const NAME = /^[A-Za-z][A-Za-z0-9_-]*(\.[A-Za-z0-9_*-]+)*$/;

export interface PlaceholderReport {
  declared: string[];
  unknown: string[];
  malformed: string[];
}

export function isKnownPlaceholder(name: string): boolean {
  return knownDocumentPlaceholders.includes(name) || (name.startsWith('form.') && name.length > 5);
}

/** Mirrors the backend placeholder analysis (`/placeholders` report) across all filled languages. */
export function analyzePlaceholders(body: LocalizedTexts): PlaceholderReport {
  const declared = new Set<string>();
  const malformed = new Set<string>();
  for (const lang of LANGS) {
    const text = body[lang];
    if (!text) continue;
    for (const match of text.matchAll(/\{\{([^{}]*)\}\}/g)) {
      const name = match[1]!.trim();
      if (NAME.test(name)) declared.add(name);
      else malformed.add(match[0]);
    }
    // Single-brace look-alikes such as "{applicant.fullName}" or an unclosed "{{applicant".
    const rest = text.replace(/\{\{[^{}]*\}\}/g, '');
    for (const match of rest.matchAll(/\{[A-Za-z][A-Za-z0-9_.]*\}|\{\{[A-Za-z0-9_. -]*(?=$|[\s<])/g)) malformed.add(match[0]);
  }
  const sorted = [...declared].sort();
  return { declared: sorted, unknown: sorted.filter((n) => !isKnownPlaceholder(n)), malformed: [...malformed] };
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Fill `{{name}}` with sample values; unresolved ones are highlighted and reported. */
export function renderDocument(markup: string, values: Record<string, string>): { html: string; unresolved: string[] } {
  const unresolved = new Set<string>();
  const filled = markup.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (_, name: string) => {
    if (values[name] !== undefined) return escapeHtml(values[name]!);
    unresolved.add(name);
    return `<mark class="unresolved">{{${escapeHtml(name)}}}</mark>`;
  });
  return { html: filled, unresolved: [...unresolved] };
}

/** Sandboxed srcDoc wrapper that imitates an A4 sheet. */
export function previewDocument(html: string, orientation: 'portrait' | 'landscape' = 'portrait'): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    html{background:#efefef}
    body{font:13px/1.5 "Times New Roman",serif;color:#1b1d20;background:#fff;margin:16px auto;padding:20mm 15mm;box-sizing:border-box;
      width:${orientation === 'portrait' ? '210mm' : '297mm'};min-height:${orientation === 'portrait' ? '297mm' : '210mm'};box-shadow:0 2px 8px rgb(0 0 0/8%)}
    h1{font-size:20px;text-align:center;margin:0 0 16px} h2{font-size:17px} h3{font-size:15px}
    mark.unresolved{background:#f7eed8;color:#855b00;padding:0 2px;border-radius:3px;font-family:"JetBrains Mono Variable",ui-monospace,monospace;font-size:11px}
    header,footer{color:#63676d;font-size:11px} footer{margin-top:24px;text-align:center}
    .signature{margin-top:40px;display:flex;justify-content:space-between;border-top:1px solid #ccc;padding-top:8px}
    .qr{width:72px;height:72px;margin-top:16px;background:repeating-conic-gradient(#1b1d20 0 25%,#fff 0 50%) 0 0/12px 12px;border:4px solid #fff;outline:1px solid #1b1d20}
    .page-break{border-top:1px dashed #c9cace;margin:24px 0;text-align:center;color:#90949a;font:11px sans-serif}
  </style></head><body>${html}</body></html>`;
}

/* ---------------- Builder (STRUCTURED_V1) compiler ---------------- */

function compileNode(node: BuilderNode): string {
  switch (node.kind) {
    case 'heading': {
      const level = Math.min(6, Math.max(1, node.level ?? 1));
      return `<h${level}>${escapeHtml(node.text ?? '')}</h${level}>`;
    }
    case 'paragraph':
      return `<p>${escapeHtml(node.text ?? '')}</p>`;
    case 'data':
      return `<p>{{${node.path ?? ''}}}</p>`;
    case 'pageBreak':
      return '<div class="page-break"></div>';
    case 'pageNumber':
      return `<p style="text-align:${node.align ?? 'center'}">${node.format === 'PAGE' ? '1' : '1 / 1'}</p>`;
    case 'signature':
      return `<div class="signature"><p>${escapeHtml(node.title ?? '')}</p><p>${node.namePath ? `{{${node.namePath}}}` : ''}</p></div>`;
    case 'verificationQr':
      return '<div class="qr" title="QR"></div>';
  }
}

const compileList = (nodes: BuilderNode[] | undefined) => (nodes ?? []).map(compileNode).join('\n');

/** Compile one language of a structured source to the stored HTML markup (what the template card shows). */
export function compileSource(source: BuilderSource, lang: Lang): string | null {
  const locale = source.locales[lang];
  if (!locale || !(['header', 'body', 'footer'] as Section[]).some((s) => (locale[s]?.length ?? 0) > 0)) return null;
  const m = source.page.marginsMm;
  const margin = `${m.top ?? 20}mm ${m.right ?? 15}mm ${m.bottom ?? 20}mm ${m.left ?? 15}mm`;
  const parts = [`<style>/*ekh-print:2*/@page{size:A4 ${source.page.orientation === 'LANDSCAPE' ? 'landscape' : 'portrait'};margin:${margin}}</style>`];
  if (locale.header?.length) parts.push(`<header>${compileList(locale.header)}</header>`);
  if (locale.body?.length) parts.push(compileList(locale.body));
  if (locale.footer?.length) parts.push(`<footer>${compileList(locale.footer)}</footer>`);
  return parts.join('\n');
}

export function compileAll(source: BuilderSource): LocalizedTexts {
  return { tg: compileSource(source, 'tg'), ru: compileSource(source, 'ru'), en: compileSource(source, 'en') };
}

/* ---------------- Notification placeholders: {name} ---------------- */

export interface NotificationPreview {
  rendered: LocalizedTexts;
  unknown: string[];
  neutralBlocked: string[];
  personalData: string[];
  missingLanguages: Lang[];
}

export function previewNotification(texts: LocalizedTexts, channel: NotificationChannel, sample: Record<string, unknown>): NotificationPreview {
  const unknown = new Set<string>();
  const blocked = new Set<string>();
  const personal = new Set<string>();
  const neutral = channel === 'SMS' || channel === 'PUSH';
  const rendered = {} as LocalizedTexts;
  for (const lang of LANGS) {
    const text = texts[lang];
    if (!text?.trim()) { rendered[lang] = null; continue; }
    rendered[lang] = text.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (whole, name: string) => {
      const meta = notificationPlaceholders.find((p) => p.name === name);
      if (!meta) { unknown.add(name); return whole; }
      if (meta.personal) { personal.add(name); if (neutral) blocked.add(name); }
      const value = sample[name];
      return value === undefined || value === null ? whole : String(value);
    });
  }
  return {
    rendered,
    unknown: [...unknown],
    neutralBlocked: [...blocked],
    personalData: [...personal],
    missingLanguages: LANGS.filter((l) => !texts[l]?.trim()),
  };
}
