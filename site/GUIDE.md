# Blue Dictionary editorial introduction

English: https://songhaifan.github.io/frankie-dictionary/

中文: https://songhaifan.github.io/frankie-dictionary/zh/

Actual app: https://blue-dictionary.vercel.app

## Role and content

This page introduces the collection's cultural source and actual browser implementation. The app explains its own controls. Publish exactly one authentic opening app image and one primary app link; follow with generous editorial reading space. Do not reintroduce the old sample dictionary, screenshot tabs, feature tour or GIF sections.

- `site/RESEARCH.md`: claim ledger, primary references, unknowns and attribution boundaries. Recheck before changing factual copy.
- `site/story.json`: all current EN/ZH editorial text. Update both languages together. HTML is repository-authored, not user input.
- `site/redesign.py`: replaces the legacy renderer's main with the editorial article; preserves canonical/alternate URLs, OG banner, signature and family navigation. Removes all scripts and sample data from the published HTML. Navigation targets `#idea`, `#use`, `#start`; `#screens` remains the fourth section's legacy anchor.
- `site/landing.css`: typography, reading measure, single screenshot crop, responsive/dark/reduced-motion styles.
- `site/content.json`, `sample.js`, `style.css`: legacy build inputs retained for compatibility; their UI is not published. Do not edit them to change the article.

The creator's inspiration is confirmed by the owner and app acknowledgment. The publisher is a primary source for its author description. Do not infer a book-to-app chronology, official collaboration, permission, or independently verified authorship from a stored `出处` field. Keep later publication as further reading. The collection contains multiple credits and some AI-labelled records. Search itself matches stored data.

## Evidence and assets

`site/assets/card-current.png` is the only published app visual, captured from the live app on 2026-11-06 at 1468×1247. Its unchanged screenshot is cropped with CSS; source credit stays visible. Replace after relevant UI changes, waiting for fonts and animation. Use public bundled data only. The other screenshots and `demo.gif` remain collected source assets, not article sections. See `ASSET-INVENTORY.md`.

`site/assets/noto-intro.woff2` is subset from the app's licensed `public/font/Noto_Serif_SC/NotoSerifSC-Regular.otf`. Original OFL is copied into media. No external font request. After changing Chinese prose, regenerate on the maintenance machine; CI only copies the result:

```sh
cat site/story.json site/redesign.py public/data/data.js > /tmp/blue-intro-font-text.txt
pyftsubset public/font/Noto_Serif_SC/NotoSerifSC-Regular.otf \
  --text-file=/tmp/blue-intro-font-text.txt --flavor=woff2 \
  --output-file=site/assets/noto-intro.woff2
```

## Build and verification

```sh
python3 site/build.py --out _site
python3 -m http.server 8358 --directory _site --bind 127.0.0.1
```

No Node build, env files, model calls or app runtime required. The Python standard-library workflow remains unchanged. CSS/font URLs are content-hashed. Generated `_site/` is ignored.

Check EN at 1440/390 and 中文 at 320/dark/reduced motion, no horizontal overflow, exactly one `main img`, all images loaded, source anchors resolving, original external sources, keyboard focus, and working language/app links. Both articles must remain fully readable without JavaScript (published page has zero scripts). Source details should agree with `hooks/useFuseSearch.js`, `components/BlueCard.jsx`, `app/page.jsx` and `public/data/data.js`.

GitHub Pages and the Vercel app are separate. This work is local and uncommitted. Do not publish or change app behavior as part of introduction maintenance without the relevant instruction.
