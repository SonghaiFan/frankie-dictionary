# Blue Dictionary: a literary and technical introduction

## Final direction

A small web publication about words and the people behind their readings. The owner corrected the earlier UI-led draft: the introduction should supply the story and implementation that the self-explanatory app cannot. `RESEARCH.md` was written before the final prose, with a publisher primary record and source-code evidence.

The opening pairs a large genuine blue card with a quiet serif claim and one app link. After it, the page becomes a reading layout: 710px measure, small numbered margin notes, four widely spaced sections. Paper white, deep blue, Georgia and the app's licensed Noto Serif SC provide a restrained literary character. The only technical figure is the actual four-line Fuse configuration. No visual mockups, interactive dictionary, screenshot gallery, GIF, feature grid, fabricated metrics or testimonials.

## What the prose adds

1. Blogger 上山养大猫 as inspiration, the publisher's documented 人类说明指南 context, and one brief example of metaphorical reinterpretation. The later book is further reading, without a claimed causal chronology.
2. Five fields and the collection-supplied source credits, including multiple voices and AI-labelled records. A stored attribution is not an independently verified quotation or permission.
3. Static data through Fuse's actual three search keys and threshold; retrieval rather than live generation.
4. Rendered DOM → html2canvas → canvas → PNG; word-based sharing and first-match duplicates; browser-local favorites.

## Implementation and boundaries

`story.json` is the maintained bilingual article; `redesign.py` composes static HTML after the existing Python builder. SEO canonical/alternate/OG metadata, original signature, source repository and family footer remain. Description metadata now reflects the article. The published page has zero scripts and exactly one main image. All reading and references work without JavaScript. The old interaction runtime was removed from this dedicated pass. Collected screenshots/GIF remain provenance assets rather than published content.

The original screenshot is cropped with CSS while retaining the credit. Font subset is local and content-hashed with CSS; no external font network dependency. Dark mode preserves real screenshot color while adjusting paper and text. Reduced motion removes smooth anchor scrolling.

## Verification: 2026-12-02

- `python3 site/build.py`: passes.
- Real-browser 1440 desktop and 390 mobile EN: exactly one app image; no overflow; no broken images; all source anchors resolve.
- Real-browser 320 中文, dark and reduced motion: same image/anchor/overflow checks pass; local BlueSerif reports loaded.
- Published script count: zero. All prose remains available with scripting absent.
- Original publisher book record opened directly in browser and author introduction inspected; no creator personal account URL invented.
- Review screenshots: `/Users/songhaifan/Developer/frankie/visual-review/2026-12-02/dictionary-story-{desktop,mobile,zh-dark-320,article}.png`.

No application behavior, credentials, deployment, commits or pushes changed.
