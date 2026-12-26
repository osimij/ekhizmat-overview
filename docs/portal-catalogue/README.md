# Portal catalogue: what services the new eKhizmat has

The one source for the services, categories, subcategories, document types and life situations of the new portal. Use it for any work that names, groups, counts, illustrates or searches services: icons, illustrations, UI, UX, copy, mock data, the admin registry.

It comes from the workbook «Категории услуг нового портала_4.xlsx», received from the user on 2026-12-23.

| File | What it is |
| --- | --- |
| [catalogue.md](catalogue.md) | Every category, subcategory, document type and life situation with its steps, in RU, TJ and EN, with service counts. Start here. |
| [catalogue.json](catalogue.json) | The same plus all 928 services. One record per line: `grep '"code": "000240"'` |
| [source.xlsx](source.xlsx) | The workbook as received. It also has the change log and the old and new form of every corrected service name. |
| [build.py](build.py) | Makes the first two from the workbook. Do not edit them by hand. |

## Rules

1. **A category says what the service is about.** There are 24, numbered 1–24. Use their exact names in all three languages; never invent, merge or rename one.
2. **A document type is a filter, not a category.** «Лицензии», «Справки и выписки» and «Справочные услуги» were categories on the old portal and are gone: each licence sits in its industry, each certificate in its subject. There is no «Прочее» and no «Ведомства» category.
3. **A service has one category and one subcategory, but may be in several life situations.** So situation counts add up to more than 928.
4. **Life situations have an audience:** 1–29 are for citizens, 30–62 for businesses and organisations. The workbook proposes the order of steps; the agencies have not confirmed it.
5. **Use the service names in this catalogue.** 175 of them correct typos and mistranslations in the old registry, so an old Russian name may not match. Match on the code.
6. **Take counts from here,** never from memory or an old screen. A subcategory holds from 1 service («Залог движимого имущества») to 40 («Судебная экспертиза»), and a category from 10 to 98, so check a design against both ends.

## What the workbook does not have

It has no Tajik or English service names (only categories, subcategories, types, situations and steps are translated), and no agency, recipient, fee or processing time.

The old registry has the Tajik name, agency, recipient, channel and fee: the three CSVs in `legacy/mvp2/услуги/categorized/`, joined on the service code (`Рамзи хизматрасонӣ`). All 927 codes match. One trap: the old registry uses `000730` twice, for «Мушоияти гумрукӣ» (customs escort) and «Хулоса барои гирифтани тамғаҳои аксизӣ» (excise stamps). Here `000730` is the excise one, and customs escort has the placeholder code `нужен новый`.

The citizen portal's data, `apps/citizen/services-data.js`, is made from `catalogue.json` and that registry by `python3 scripts/build-citizen-services.py`. Do not edit it by hand. A service's link comes from its Tajik name and agency, so it survives a move to another category.

The workbook has no English service names. [english-names.tsv](english-names.tsv) (928 services, by code) and [agencies.tsv](agencies.tsv) (143 agencies, with typos of the old registry fixed in Russian) are **drafts written on 2026-12-23, not approved by anyone yet**. Correct a name there and run the script again; the site shows it. `qa/functional/citizen-catalogue-complete.spec.js` checks that every category, subcategory, service, situation and document type is on the site in all three languages.

## Open questions for the agencies

28 services carry a `check` note in `catalogue.json`; about half suggest another category. Do not settle one silently. These are the ones where the service itself is unclear:

| Code | Question in the workbook | What the old Tajik registry says |
| --- | --- | --- |
| `000008`, `000010` | Is 8 import and 10 transit? | Yes: «воридот» (import) and «транзит» |
| `000409` | Mining or recovery of precious stones? | «рекуператсия»: recovery, so the Russian name looks wrong |
| `000804` | Meteorological or metrological service? | «меторологӣ», a typo that could be either; the issuer is the standards agency |
| `000024` | Which socio-economic decisions, for whom? | No more detail; issued by local authorities |
| `000365` | Which service, in which international field? | No more detail; issued by the transport regulator |
| `000496` | «Специальная информация»: what information? | No more detail; for legal entities, from the property registry |
| `000927` | Is this the National Library reader card? | Very likely: the National Library issues it, and «хонандагон» means readers as well as pupils |
| `нужен новый` | Which code for customs escort? | It shares `000730` with the excise service |

## When a new version arrives

Replace `source.xlsx`, set `VERSION` in `build.py`, run `python3 docs/portal-catalogue/build.py` and `python3 scripts/build-citizen-services.py`, and read the git diff. Then update the numbers and the open questions above. A new life situation also needs its card: [life-events-card-design-guide.md](../life-events-card-design-guide.md), sections 10 and 11.
