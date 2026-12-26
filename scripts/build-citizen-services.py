#!/usr/bin/env python3
"""Write apps/citizen/services-data.js: the citizen portal's service catalogue.

    python3 scripts/build-citizen-services.py

The categories, subcategories, document types, life situations and Russian names
come from docs/portal-catalogue. The Tajik names, agencies, recipients and fees come
from the old state registry, matched on the service code. The English names of
services and agencies are drafts: english-names.tsv and agencies.tsv, next to the
catalogue. Standard library only.

An item is [tg, agency tg, flags, ru, agency ru, 0, en, agency en, document type].
Position 5 belongs to the guest sections, which put an action there.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOGUE = ROOT / 'docs/portal-catalogue'
sys.dont_write_bytecode = True
sys.path.insert(0, str(CATALOGUE))
from build import read_workbook  # noqa: E402

# Catalogue number -> the portal's id, and a short name for the home tile where the full one runs past two lines.
CATEGORIES = {
    1: ('docs', None),
    2: ('family', None),
    3: ('visas', None),
    4: ('transport', ('Автомобил ва ронандагӣ', 'Авто и права', 'Cars and licences')),
    5: ('roads', ('Ҳамлу нақл ва роҳҳо', 'Перевозки и дороги', 'Transport and roads')),
    6: ('land', ('Амвол ва замин', 'Недвижимость и земля', 'Property and land')),
    7: ('building', None),
    8: ('utilities', ('Хизмати коммуналӣ', 'Коммунальные услуги', 'Utilities')),
    9: ('health', None),
    10: ('edu', None),
    11: ('labor', ('Меҳнат ва нафақа', 'Труд и пенсии', 'Work and pensions')),
    12: ('tax', None),
    13: ('trade', None),
    14: ('finance', None),
    15: ('customs', ('Гумрук ва содирот', 'Таможня и экспорт', 'Customs and export')),
    16: ('justice', ('Нотариат ва ҳуқуқ', 'Нотариат и право', 'Notary and law')),
    17: ('ip', None),
    18: ('telecom', None),
    19: ('culture', ('Фарҳанг ва варзиш', 'Культура и спорт', 'Culture and sport')),
    20: ('agro', None),
    21: ('ecology', None),
    22: ('subsoil', None),
    23: ('safety', None),
    24: ('standards', None),
}
# The document types in the catalogue's order. The id goes into the category page's URL.
TYPES = ['licence', 'opinion', 'registration-certificate', 'permit', 'statement', 'registration', 'conformity',
         'approval', 'decision', 'notarial', 'visa', 'report', 'coupon', 'diploma', 'id-card', 'plate', 'form', 'patent',
         'apostille', 'notification', 'contract', 'other', 'passport', 'technical', 'copy']
NO_CODE = 'нужен новый'
ELECTRONIC, PAPER, PAID = 1, 2, 4


def registry():
    """{code: {tg, org_tg, org_ru, person, biz, flags}}"""
    sheet = next(iter(read_workbook(next((ROOT / 'legacy/mvp2/услуги').glob('*.xlsx'))).values()))
    rows = [[' '.join((c or '').split()) for c in r[:8]] for r in sheet if r[1] and re.fullmatch(r'\d+', r[1])]
    # The sheet lists every service in Tajik, then starts again from 1 in Russian.
    half = next(i for i in range(1, len(rows)) if int(rows[i][1]) == 1)
    # The row number is the code without its zeros. Some codes themselves are mistyped, so read the number.
    agency_ru = {n.zfill(6): agency for n, _code, _name, _who, agency, *_ in rows[half:]}
    out = {}
    for n, _code, name, who, agency, _desk, form, fee in rows[:half]:
        code = n.zfill(6)
        entry = {
            'tg': name, 'org_tg': agency, 'org_ru': agency_ru[code],
            'person': 'воқе' in who, 'biz': 'ҳуқуқ' in who,
            'flags': ELECTRONIC * ('электрон' in form.lower()) + PAPER * ('коғаз' in form.lower()) + PAID * (fee == 'Музднок'),
        }
        # Two services share 000730. The catalogue keeps it for excise stamps; customs escort waits for a code.
        out[NO_CODE if code == '000730' and name.startswith('Мушоият') else code] = entry
    return out


def table(name):
    """The rows of a tab-separated file beside the catalogue, without its heading."""
    return [line.split('\t') for line in (CATALOGUE / name).read_text(encoding='utf-8').splitlines()[1:]]


def key(service):
    """The service's id in a link: svcKey() in service-page.js, FNV-1a over its Tajik name and agency."""
    h = 2166136261
    for ch in service['tg'] + '|' + service['org_tg']:
        h = (h ^ ord(ch)) * 16777619 & 0xffffffff
    out = ''
    while h:
        h, digit = divmod(h, 36)
        out = '0123456789abcdefghijklmnopqrstuvwxyz'[digit] + out
    return out


def build():
    catalogue = json.loads((CATALOGUE / 'catalogue.json').read_text(encoding='utf-8'))
    old = registry()
    assert set(old) == {s['code'] for s in catalogue['services']}, 'the registry and the catalogue list different codes'
    english = dict(table('english-names.tsv'))
    agencies = {ru: (fixed, en) for ru, fixed, en in table('agencies.tsv')}
    assert set(english) == set(old) and all(english.values()), 'english-names.tsv must name every service'
    assert {r['org_ru'] for r in old.values()} <= set(agencies), 'agencies.tsv must name every agency'
    keys = {code: key(r) for code, r in old.items()}
    assert len(set(keys.values())) == len(keys), 'two services share a link'
    text = lambda names: {k: names[k] for k in ('tg', 'ru', 'en')}
    types = [t['ru'] for t in catalogue['documentTypes']]
    assert len(types) == len(TYPES), 'name the new document type in TYPES'

    def item(s):
        r = old[s['code']]
        agency_ru, agency_en = agencies[r['org_ru']]
        return [r['tg'], r['org_tg'], r['flags'], s['name'], agency_ru, 0, english[s['code']], agency_en, types.index(s['documentType'])]

    data = {}
    for audience in ('person', 'biz'):
        groups = data[audience] = []
        for c in catalogue['categories']:
            slug, short = CATEGORIES[c['n']]
            subs = []
            for sub in c['subcategories']:
                items = [item(s) for s in catalogue['services']
                         if (s['category'], s['subcategory']) == (c['ru'], sub['ru']) and old[s['code']][audience]]
                if items:
                    subs.append({'label': text(sub), 'items': items})
            assert subs, f'{slug} is empty for {audience}'
            groups.append({'id': slug, 'label': text(c), **({'chip': dict(zip(('tg', 'ru', 'en'), short))} if short else {}),
                           'lead': text(c['description']), 'subs': subs})
    situations = [{'n': s['n'], 'audience': 'biz' if s['audience'] == 'business' else 'person', **text(s),
                   'steps': [{**text(step), 'services': [keys[code] for code in step['services']]} for step in s['steps']]}
                  for s in catalogue['situations']]
    return data, [{'id': i, **text(t)} for i, t in zip(TYPES, catalogue['documentTypes'])], situations


if __name__ == '__main__':
    data, types, situations = build()
    dump = lambda value: json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'apps/citizen/services-data.js').write_text(
        '/* Generated by scripts/build-citizen-services.py from docs/portal-catalogue. Do not edit. */\n'
        f'window.EKHIZMAT_DATA={dump(data)};\nwindow.EKHIZMAT_TYPES={dump(types)};\nwindow.EKHIZMAT_SITUATIONS={dump(situations)};\n',
        encoding='utf-8')
    for audience, groups in data.items():
        print(audience, len(groups), 'categories', sum(len(s['items']) for g in groups for s in g['subs']), 'services')
    print(len(types), 'document types', len(situations), 'life situations')
