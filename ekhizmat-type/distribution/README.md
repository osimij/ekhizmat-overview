# Studio delivery

Use the release build environment in BUILD.md for the font and editor kits. Add ReportLab 5.1.3 for the character map. Run these commands from ekhizmat-type with two fresh output paths.

```sh
python -I compatibility/editors.py /tmp/NavJovid-kits
python -I distribution/map.py
python -I distribution/package.py /tmp/NavJovid-output /tmp/NavJovid-kits
```

The packager refreshes release/SHA256SUMS, builds a new NavJovid folder and writes the complete ZIP beside it. On the studio Mac, place that ZIP in Share after packaging. Historical files and this outer ZIP are intentionally outside the manifest. The source build can be reproduced from a copy of Source following BUILD.md. The complete handoff contains production materials only. Keep retired studies and old versions separate.

Before changing the version, update the release notes, coverage totals, guide text, specimen, editor kit version, QA reports and package timestamps. Check both the unzipped guide and embedded tester offline. Confirm the three CSS files load with no fallback for the target scripts. Compare the installed TTF and the eKhizmat portal web font against the matching editions in Fonts.
