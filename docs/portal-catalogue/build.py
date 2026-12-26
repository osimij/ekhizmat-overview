#!/usr/bin/env python3
"""Turn source.xlsx into catalogue.json and catalogue.md. Standard library only.

New version of the workbook: replace source.xlsx, set VERSION, run
    python3 docs/portal-catalogue/build.py
and read the git diff.
"""
import json
import re
import zipfile
from collections import Counter
from pathlib import Path
from xml.etree import ElementTree as ET

VERSION = 4
HERE = Path(__file__).resolve().parent
NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'
AUDIENCE = {'Гражданам': 'citizens', 'Бизнесу и организациям': 'business'}


def read_workbook(path):
    """{sheet title: [[cell text or None, ...], ...]}"""
    z = zipfile.ZipFile(path)
    xml = lambda name: ET.fromstring(z.read(name))
    # Phonetic runs (rPh) repeat the text, so only t and r/t count.
    text = lambda el: ''.join(t.text or '' for t in el.findall('m:t', NS) + el.findall('m:r/m:t', NS))
    shared = [text(si) for si in xml('xl/sharedStrings.xml')] if 'xl/sharedStrings.xml' in z.namelist() else []
    targets = {r.get('Id'): r.get('Target').lstrip('/') for r in xml('xl/_rels/workbook.xml.rels')}
    sheets = {}
    for s in xml('xl/workbook.xml').find('m:sheets', NS):
        target = targets[s.get(REL)]
        rows = []
        for row in xml(target if target.startswith('xl/') else 'xl/' + target).iterfind('.//m:sheetData/m:row', NS):
            cells = {}
            for c in row.findall('m:c', NS):
                col = 0
                for ch in re.match('[A-Z]+', c.get('r')).group():
                    col = col * 26 + ord(ch) - 64
                v, inline = c.find('m:v', NS), c.find('m:is', NS)
                if inline is not None:
                    value = text(inline)
                elif v is not None and v.text:
                    value = shared[int(v.text)] if c.get('t') == 's' else v.text
                else:
                    continue
                if value.strip():
                    cells[col - 1] = value.strip()
            rows.append([cells.get(i) for i in range(max(cells, default=-1) + 1)] + [None] * 8)
        sheets[s.get('name')] = rows
    return sheets


def build(sheets):
    names = {}
    for section, parent, ru, tg, en, *_ in sheets['Переводы'][1:]:
        if section:
            names[section, parent, ru] = {'ru': ru, 'tg': tg, 'en': en}

    services = [
        {'code': code, 'name': name, 'category': cat, 'subcategory': sub, 'documentType': kind,
         'situations': [], **({'check': check} if check else {})}
        for code, cat, sub, kind, name, check, *_ in sheets['Реестр'][1:] if code
    ]
    by_code = {s['code']: s for s in services}
    assert len(by_code) == len(services), 'duplicate service codes'
    per_cat = Counter(s['category'] for s in services)
    per_sub = Counter((s['category'], s['subcategory']) for s in services)

    categories = []
    for n, ru, _tg, _en, about, subs, *_ in sheets['Категории']:
        if not (n and n.isdigit()):
            continue
        categories.append({
            'n': int(n), **names['Категория', None, ru], 'services': per_cat[ru],
            'description': names['Описание категории', ru, about],
            'subcategories': [{'n': f'{n}.{i}', **names['Подкатегория', ru, sub], 'services': per_sub[ru, sub]}
                              for i, sub in enumerate(subs.split('; '), 1)],
        })
    assert {(c['ru'], s['ru']) for c in categories for s in c['subcategories']} == set(per_sub), 'subcategories differ'

    steps = {}
    for group, situation, _n, step, code, *_ in sheets['Связи ситуаций'][1:]:
        if code:
            steps.setdefault((group, situation), {}).setdefault(step, []).append(code)
            if situation not in by_code[code]['situations']:
                by_code[code]['situations'].append(situation)
    situations, group = [], None
    for n, ru, _tg, _en, chain, *_ in sheets['Жизненные ситуации']:
        if n in AUDIENCE:
            group = n
        elif n and n.isdigit():
            own = steps[group, ru]
            assert list(own) == chain.split(' → '), f'steps differ: {ru}'
            situations.append({
                'n': int(n), 'audience': AUDIENCE[group], **names['Жизненная ситуация', group, ru],
                'services': len({c for codes in own.values() for c in codes}),
                'steps': [{**names['Шаг ситуации', ru, s], 'services': codes} for s, codes in own.items()],
            })
    assert len(situations) == len(steps), 'situations differ'

    kinds = Counter(s['documentType'] for s in services)
    return {
        'version': VERSION,
        'categories': categories,
        'documentTypes': [{**names['Тип документа', None, k], 'services': n} for k, n in kinds.most_common()],
        'situations': situations,
        'services': services,
    }


def to_json(data):
    """One record per line, so grep and git diff stay readable."""
    parts = []
    for key, value in data.items():
        if isinstance(value, list):
            lines = ',\n'.join(json.dumps(v, ensure_ascii=False) for v in value)
            parts.append(f'"{key}": [\n{lines}\n]')
        else:
            parts.append(f'"{key}": {json.dumps(value)}')
    return '{\n' + ',\n'.join(parts) + '\n}\n'


def to_markdown(d):
    out = [
        f'<!-- Generated by build.py from source.xlsx (version {d["version"]}). Do not edit. -->',
        '# Portal catalogue: categories and life situations', '',
        f'{len(d["services"])} services, {len(d["categories"])} categories, '
        f'{sum(len(c["subcategories"]) for c in d["categories"])} subcategories, '
        f'{len(d["documentTypes"])} document types, {len(d["situations"])} life situations. '
        'Service counts are in brackets. The services themselves are in [catalogue.json](catalogue.json).', '',
        '## Categories', '',
    ]
    for c in d['categories']:
        out += [f'### {c["n"]}. {c["ru"]} ({c["services"]})', '',
                f'{c["tg"]} · {c["en"]}', '', f'Card text: {c["description"]["ru"]}', '']
        out += [f'- {s["n"]} {s["ru"]} ({s["services"]}) · {s["tg"]} · {s["en"]}' for s in c['subcategories']] + ['']
    out += ['## Document types (a filter, never a category)', '', '| RU | TJ | EN | Services |', '| --- | --- | --- | --- |']
    out += [f'| {k["ru"]} | {k["tg"]} | {k["en"]} | {k["services"]} |' for k in d['documentTypes']] + ['']
    for key, title in (('citizens', 'Life situations: citizens'), ('business', 'Life situations: businesses and organisations')):
        out += [f'## {title}', '']
        for s in d['situations']:
            if s['audience'] == key:
                out += [f'{s["n"]}. **{s["ru"]}** ({s["services"]}) · {s["tg"]} · {s["en"]}<br>',
                        '   ' + ' → '.join(f'{x["ru"]} ({len(x["services"])})' for x in s['steps'])]
        out.append('')
    return '\n'.join(out)


if __name__ == '__main__':
    data = build(read_workbook(HERE / 'source.xlsx'))
    (HERE / 'catalogue.json').write_text(to_json(data), encoding='utf-8')
    (HERE / 'catalogue.md').write_text(to_markdown(data), encoding='utf-8')
    print({k: len(v) for k, v in data.items() if isinstance(v, list)})
