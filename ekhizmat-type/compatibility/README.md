# NavJovid editor packages

Run `python -I compatibility/editors.py OUTPUT_FOLDER` with the release requirements installed. The two archives are optional companions to the 1.00 release.

NavJovid 1.00   /   Editor compatibility

Figma and other editors with variable font controls
Extract NavJovid-Variable-1.00.zip and choose NavJovid.ttf. This file contains Width (75–125%) and Weight (300–800). For a local installation, the same file is at the top level of the NavJovid folder. Choose one copy. If a team uses a shared font, confirm that the team copy is the same variable version.

Figma Design
Select a text layer, choose NavJovid, then open Type settings in Typography and select Variable. The two controls are separate from the list of named weights. If they are missing, check whether the font selected is a static file or an older shared version. Figma desktop can read installed fonts. In a browser, Figma Font Helper provides access to local fonts.
https://help.figma.com/hc/en-us/articles/5579502031511-Use-variable-fonts
https://help.figma.com/hc/en-us/articles/4403175325719-Manage-conflicting-fonts

Editors with fixed styles only
Extract NavJovid-Fixed-1.00.zip and choose the files for your desired width and weight. These families are named NavJovid Fixed plus a width percentage, so they can be distinguished from NavJovid. Fixed files do not have sliders.

Checks on this Mac
In 1.100, Figma Design desktop displayed both controls for the installed variable TTF. The sample used English, Russian and Tajik text. At size 80, Figma measured the layer at 350 pixels wide at 100% and weight 400, 264 pixels at 75% and weight 400, and 278 pixels at 75% and weight 800.

Chrome, Firefox and WebKit passed 2,250 layout measurements across five variable formats. These were local browser tests, separate from Figma's shared-font upload service. The tests varied weight and width independently using both CSS font properties and explicit axis values.

All 30 fixed fonts passed OpenType Sanitizer, character coverage and sample shaping comparisons. The Fontspector universal profile recorded 2,237 passes and no warnings or failures for the fixed set. Individual editor support varies.
