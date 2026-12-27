---
name: ekhizmat-icons
description: Draw new eKhizmat service icons in the hero's style (pack 3, two-tone cut paper) from a list of subjects. Use when the user pastes or points to a list of categories or services that need icons, asks for variations of an icon, or wants a chosen icon put in the app.
---

# Draw eKhizmat service icons

1. Read `ekhizmat-icons/ICON-GUIDE.md` in full. It is the contract; this skill only sequences it.
2. Save the list as `ekhizmat-icons/requests/<yyyy-mm>-<name>.md` (`_TEMPLATE.md` shows the form). Pasted lists are often unlabelled lines: match each name with its translation, slug and hint, and keep the user's wording.
3. Draw two or three ideas per subject in `ekhizmat-icons/studies/<yyyy-mm>-<name>.mjs`, using `shapes.mjs`. Start each from one outline (`curve`, `sym`), not from circles and boxes. Set `pick` to the one you recommend.
4. Run `node ekhizmat-icons/study.mjs <yyyy-mm>-<name> --png <scratch dir>`. Open every PNG, compare with the existing icons, fix and repeat until nothing stands out and the checks pass.
5. Have a separate agent critique the PNGs ("The critique" in the guide). Redraw or drop everything under 7 out of 10, then have it look again.
6. Show the user the study page and name your pick for each subject in a few words. Stop there.
7. Only when the user has chosen, follow "Put a chosen icon in the app" in the guide.
