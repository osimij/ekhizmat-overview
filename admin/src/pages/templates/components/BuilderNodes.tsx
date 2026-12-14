// Figma 143:229 — DocumentBuilderNodes (block list of the structured blank)
import type { ReactNode } from 'react';
import { Checkbox, Icon, Input, Select, Textarea } from '@/components';
import { cn } from '@/lib/cn';
import { NODE_KINDS, type BuilderNode, type Formatter, type NodeKind, type Section } from '@/mocks/templates/types';
import { FormField } from './ui';

export const nodeLabel: Record<NodeKind, string> = {
  paragraph: 'Абзац', heading: 'Заголовок', data: 'Значение из данных', pageBreak: 'Разрыв страницы',
  pageNumber: 'Номер страницы', signature: 'Блок подписи', verificationQr: 'QR проверки',
};
const formatterLabel: Record<Formatter, string> = { text: 'Текст', date: 'Дата', number: 'Число', money: 'Денежная сумма' };
const builderSelect = '[&>select]:font-medium';

function newNode(kind: NodeKind): BuilderNode {
  const id = crypto.randomUUID();
  switch (kind) {
    case 'paragraph': return { id, kind, text: '' };
    case 'heading': return { id, kind, level: 1, text: '' };
    case 'data': return { id, kind, path: '', formatter: 'text', required: false };
    case 'pageNumber': return { id, kind, align: 'center', format: 'PAGE_OF_TOTAL' };
    case 'signature': return { id, kind, title: '', namePath: '' };
    default: return { id, kind };
  }
}

export type NodeIssue = { where: string; message: string };

/** Client-side mirror of the backend structural validation («Проверить»). */
export function validateNodes(nodes: BuilderNode[], paths: string[], where: string): NodeIssue[] {
  const issues: NodeIssue[] = [];
  nodes.forEach((n, i) => {
    const at = `${where} · ${i + 1}. ${nodeLabel[n.kind]}`;
    if ((n.kind === 'heading' || n.kind === 'paragraph') && !n.text?.trim()) issues.push({ where: at, message: 'Значение обязательно' });
    if (n.kind === 'heading' && (!n.level || n.level < 1 || n.level > 6)) issues.push({ where: at, message: 'Уровень заголовка: от 1 до 6' });
    if (n.kind === 'data' && !n.path) issues.push({ where: at, message: 'Выберите поле' });
    if (n.kind === 'data' && n.path && !paths.includes(n.path)) issues.push({ where: at, message: `Поле «${n.path}» отсутствует в контракте данных` });
    if (n.kind === 'signature' && !n.title?.trim()) issues.push({ where: at, message: 'Заголовок подписи: значение обязательно' });
  });
  return issues;
}

export function NodeList({
  nodes, onChange, paths, canAdd, section, hasQr,
}: { nodes: BuilderNode[]; onChange: (n: BuilderNode[]) => void; paths: string[]; canAdd: boolean; section: Section; hasQr: boolean }) {
  const kinds = NODE_KINDS.filter((k) => (k !== 'verificationQr' || hasQr) && (k !== 'pageBreak' || section === 'body'));
  const update = (i: number, node: BuilderNode) => onChange(nodes.map((n, k) => (k === i ? node : n)));
  const move = (i: number, d: number) => {
    const next = [...nodes];
    const [item] = next.splice(i, 1);
    next.splice(i + d, 0, item!);
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-4">
      {nodes.length === 0 && <p className="text-14 text-ink-3">В этом разделе пока нет элементов.</p>}
      {nodes.map((node, i) => (
        <fieldset key={node.id} className="flex min-w-0 flex-col gap-4 rounded-18 border border-line px-4 pb-4">
          <legend className="-ml-1 px-1 text-14 font-medium text-ink">{nodeLabel[node.kind]}</legend>
          <div className="-mt-2 flex items-center gap-3">
            <ToolButton label="Переместить вверх" disabled={i === 0} onClick={() => move(i, -1)}>↑</ToolButton>
            <ToolButton label="Переместить вниз" disabled={i === nodes.length - 1} onClick={() => move(i, 1)}>↓</ToolButton>
            <ToolButton onClick={() => onChange(nodes.filter((_, k) => k !== i))}>
              <Icon name="trash" size={16} />
              Удалить
            </ToolButton>
          </div>
          <NodeFields node={node} onChange={(n) => update(i, n)} paths={paths} />
        </fieldset>
      ))}
      {kinds.length > 0 && (
        <Select
          aria-label="Добавить элемент"
          value=""
          disabled={!canAdd}
          onChange={(e) => e.target.value && onChange([...nodes, newNode(e.target.value as NodeKind)])}
          className={builderSelect}
        >
          <option value="" disabled>Добавить элемент</option>
          {kinds.map((k) => <option key={k} value={k}>{nodeLabel[k]}</option>)}
        </Select>
      )}
    </div>
  );
}

function ToolButton({ children, label, disabled, onClick }: { children: ReactNode; label?: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-9 items-center gap-2 rounded-10 text-13 font-medium text-ink transition-opacity hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-45"
    >
      {children}
    </button>
  );
}

function PathSelect({ value, paths, onChange, label = 'Поле контракта данных' }: { value: string; paths: string[]; onChange: (v: string) => void; label?: string }) {
  // Keep an existing missing binding visible until the author explicitly replaces it.
  const choices = value && !paths.includes(value) ? [value, ...paths] : paths;
  return (
    <FormField label={label}>
      {(id) => (
        <Select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={builderSelect}>
          <option value="" disabled>Выберите поле</option>
          {choices.map((p) => <option key={p} value={p}>{p}</option>)}
        </Select>
      )}
    </FormField>
  );
}

function NodeFields({ node, onChange, paths }: { node: BuilderNode; onChange: (n: BuilderNode) => void; paths: string[] }) {
  const label = (s: string) => s;
  switch (node.kind) {
    case 'paragraph':
      return (
        <FormField label={label('Текст')}>
          {(id) => (
            <div className="flex flex-col gap-2">
              <Textarea id={id} value={node.text ?? ''} onChange={(e) => onChange({ ...node, text: e.target.value })} className="min-h-[96px] font-medium" />
              <InsertPlaceholder paths={paths} onInsert={(p) => onChange({ ...node, text: `${node.text ?? ''}{{${p}}}` })} />
            </div>
          )}
        </FormField>
      );
    case 'heading':
      return (
        <>
          <FormField label={label('Текст')}>
            {(id) => <Input id={id} value={node.text ?? ''} onChange={(e) => onChange({ ...node, text: e.target.value })} className="font-medium" />}
          </FormField>
          <FormField label={label('Уровень заголовка')}>
            {(id) => <Input id={id} type="number" min={1} max={6} step={1} value={node.level ?? ''} onChange={(e) => onChange({ ...node, level: Number(e.target.value) })} className="font-medium" />}
          </FormField>
        </>
      );
    case 'data':
      return (
        <>
          <PathSelect value={node.path ?? ''} paths={paths} onChange={(path) => onChange({ ...node, path })} />
          <FormField label={label('Формат значения')}>
            {(id) => (
              <Select id={id} value={node.formatter ?? 'text'} onChange={(e) => onChange({ ...node, formatter: e.target.value as Formatter })} className={builderSelect}>
                {(Object.keys(formatterLabel) as Formatter[]).map((f) => <option key={f} value={f}>{formatterLabel[f]}</option>)}
              </Select>
            )}
          </FormField>
          <Checkbox label="Значение обязательно" checked={node.required ?? false} onChange={(e) => onChange({ ...node, required: e.target.checked })} />
        </>
      );
    case 'signature':
      return (
        <>
          <FormField label={label('Заголовок подписи')} hint="Визуальный блок подписи. Электронную подпись этот элемент не создаёт.">
            {(id) => <Input id={id} value={node.title ?? ''} onChange={(e) => onChange({ ...node, title: e.target.value })} className="font-medium" />}
          </FormField>
          <PathSelect value={node.namePath ?? ''} paths={paths} onChange={(namePath) => onChange({ ...node, namePath })} />
        </>
      );
    case 'pageNumber':
      return (
        <div className="grid grid-cols-2 gap-4">
          <FormField label={label('Выравнивание')}>
            {(id) => (
              <Select id={id} value={node.align ?? 'center'} onChange={(e) => onChange({ ...node, align: e.target.value as BuilderNode['align'] })} className={builderSelect}>
                <option value="left">Слева</option>
                <option value="center">По центру</option>
                <option value="right">Справа</option>
              </Select>
            )}
          </FormField>
          <FormField label={label('Нумерация')}>
            {(id) => (
              <Select id={id} value={node.format ?? 'PAGE_OF_TOTAL'} onChange={(e) => onChange({ ...node, format: e.target.value as BuilderNode['format'] })} className={builderSelect}>
                <option value="PAGE">Номер страницы</option>
                <option value="PAGE_OF_TOTAL">Страница из общего числа</option>
              </Select>
            )}
          </FormField>
        </div>
      );
    case 'pageBreak':
      return <p className="text-14 text-ink-3">Следующий элемент начнётся с новой страницы.</p>;
    case 'verificationQr':
      return <p className="text-14 text-ink-3">QR-код использует адрес проверки из контракта документа.</p>;
  }
}

/** Inserts `{{path}}` at the end of a text block (builder placeholder picker). */
function InsertPlaceholder({ paths, onInsert }: { paths: string[]; onInsert: (p: string) => void }) {
  return (
    <Select
      size="sm"
      aria-label="Вставить подстановку"
      value=""
      onChange={(e) => e.target.value && onInsert(e.target.value)}
      className={cn('self-start [&>select]:bg-field-on-panel')}
    >
      <option value="" disabled>+ Подстановка</option>
      {paths.map((p) => <option key={p} value={p}>{`{{${p}}}`}</option>)}
    </Select>
  );
}
