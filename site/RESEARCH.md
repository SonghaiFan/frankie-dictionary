# Blue Dictionary: sources and editorial decision

Research date: 2026-12-02. Scope: the introduction site only. No original creator account could be verified directly; no account URL or biography is inferred.

## Evidence ledger

| Claim | Status and primary evidence | Publication decision |
| --- | --- | --- |
| 上山养大猫 inspired the app | Confirmed by the user's explicit statement; the app's [Footer.jsx](https://github.com/SonghaiFan/frankie-dictionary/blob/main/components/Footer.jsx) independently acknowledges this name. The footer provides no creator profile URL. | Say “inspired by” and name the source. Do not imply collaboration, authorization or that every entry belongs to this creator. |
| This creator publishes 人类说明指南 on 小红书/抖音 | Confirmed by the [publisher's author introduction](https://www.ptpress.com.cn/publishing/book/90dd8191-c6e9-4627-85ff-b245aa986e60), loaded in the publisher's live browser UI. It names both platforms and @上山养大猫. | Describe this limited cultural context, attributed explicitly to the publisher. Do not invent a personal profile link, follower count or life story. |
| 《非典型词语释义》 is by 上山养大猫 | Confirmed by that publisher record: ISBN 978-7-115-67296-4, publication field 202509. The retailer lead says July 2025, so prefer publisher September. | Further reading only. The app footer says ©2023, which is not independently verified launch history. No evidence establishes the book as the app's earlier inspiration. |
| The collection contains multiple credited voices | Confirmed by [public/data/data.js](https://github.com/SonghaiFan/frankie-dictionary/blob/main/public/data/data.js): five fields 中文/英文/释义/英文释义/出处; 148 records / 141 distinct Chinese labels in the inspected snapshot. Raw 出处 strings include 上山养大猫 (114), 蓝色词典ai (13), 范松海 (5), and other names. | Explain credit as part of a record. Counts describe stored strings, not verified authorship, license or attribution accuracy. Avoid claims of complete provenance. Only one short example is quoted. |
| These are creative interpretations, not authoritative definitions | Editorial interpretation of the actual corpus: 晚安 → 每天聊天的存档点, credited 上山养大猫. | Frame as an editorial reading, not a scholarly claim about dictionaries or a new intellectual history. The English paraphrase is also stored data, not verified translation. |
| Search is local fuzzy matching | Confirmed by [useFuseSearch.js](https://github.com/SonghaiFan/frankie-dictionary/blob/main/hooks/useFuseSearch.js): Fuse on bundled data, keys 中文/英文/出处, threshold 0.2; [app/page.jsx](https://github.com/SonghaiFan/frankie-dictionary/blob/main/app/page.jsx) passes imported static data. Lockfile resolves Fuse 7.0.0. [Official version source](https://github.com/krisk/Fuse/blob/v7.0.0/src/search/bitap/index.js) confirms matching implementation. | Describe this search path as matching stored records, not generating meanings. Some stored AI-labeled records do not imply a live model call. Do not attribute the current Fuse 7.6 docs' Myers algorithm to installed version 7.0. |
| Export reconstructs the rendered card in the browser | Confirmed by [BlueCard.jsx](https://github.com/SonghaiFan/frankie-dictionary/blob/main/components/BlueCard.jsx): html2canvas with scale 2, PNG data URL/download; source credit rendered on card. [Official html2canvas docs](https://html2canvas.hertzen.com/documentation) distinguish DOM reconstruction from an actual screenshot. | Explain DOM → canvas → PNG and browser/font/CSS dependence. Do not promise perfect fidelity. |
| Share links identify a word, not a unique entry | Confirmed by BlueCard.jsx: encoded ?word=Chinese label; app/page.jsx resolves with data.find. Duplicate labels exist. Native navigator.share then clipboard fallback; favorites in localStorage. | State the first matching stored entry is opened; no promise of exact duplicate-record identity. Browser favorites are local, not a cloud account. |

## Unknowns and boundaries

- No verified direct public post/account URL was obtained for the creator. Publisher is primary for its own author description, not proof of every social post or corpus credit.
- No license, permission or official partnership was established. Acknowledgment is not authorization. Do not suggest otherwise.
- No comprehensive entry-by-entry provenance audit or translation validation was performed.
- No independently verified app launch date. A copyright year is insufficient to establish it.
- Existing genuine app capture is dated 2026-11-06 at 1468×1247; no new live-app session was needed.

## Pages value and composition

The app explains its own controls. Pages should supply what the interface cannot: the cultural source, the distinction between metaphor and definition, preserved credits, and the concrete browser implementation. Use one authentic opening card visual and one app link; follow with four generous editorial sections. No reading toy, screenshot gallery, repeated feature demonstrations or GIF. A compact actual Fuse snippet is useful as evidence, not as decoration. Bilingual prose and source notes remain accessible without JavaScript.

## Public source links

Publisher: https://www.ptpress.com.cn/publishing/book/90dd8191-c6e9-4627-85ff-b245aa986e60

Code: https://github.com/SonghaiFan/frankie-dictionary/tree/main

Fuse v7: https://github.com/krisk/Fuse/blob/v7.0.0/src/search/bitap/index.js

html2canvas: https://html2canvas.hertzen.com/documentation
