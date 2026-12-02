"""A bilingual literary/technical introduction; deliberately not a second app."""
import hashlib
import html
import json
import re

H = html.escape
PUBLISHER = 'https://www.ptpress.com.cn/publishing/book/90dd8191-c6e9-4627-85ff-b245aa986e60'
BASE = 'https://github.com/SonghaiFan/frankie-dictionary/blob/main/'


def apply(repo, out):
    story = json.loads((repo / 'site/story.json').read_text())
    config = json.loads((repo / 'site/project.json').read_text())
    css = (repo / 'site/landing.css').read_text()
    font_hash = hashlib.sha256((out / 'media/noto-intro.woff2').read_bytes()).hexdigest()[:12]
    css = css.replace('noto-intro.woff2', f'noto-intro.woff2?v={font_hash}')
    (out / 'landing.css').write_text(css)
    css_hash = hashlib.sha256(css.encode()).hexdigest()[:12]
    for page in (out / 'index.html', out / 'zh/index.html'):
        old = page.read_text()
        zh = page.parent.name == 'zh'
        pre = '../' if zh else './'
        s = story['zh' if zh else 'en']
        chapters = []
        for i, chapter in enumerate(s['chapters'], 1):
            paragraphs = ''.join(f'<p>{p}</p>' for p in chapter['paragraphs'])
            code = ''
            if chapter['id'] == 'use':
                code = '<figure class="code-note"><pre><code>new Fuse(data, {\n  keys: ["中文", "英文", "出处"],\n  threshold: 0.2\n})</code></pre><figcaption>' + s['codecaption'] + '</figcaption></figure>'
            chapters.append(f'<section class="chapter" id="{chapter["id"]}"><div class="margin-note"><span>{i:02}</span>{chapter["label"]}</div><div class="prose"><h2>{chapter["title"]}</h2>{paragraphs}{code}</div></section>')
        source_links = [
            f'<a href="{PUBLISHER}">{s["sourceLabels"][0]}</a>',
            f'<a href="{BASE}public/data/data.js">{s["sourceLabels"][1]}</a> · <a href="{BASE}components/Footer.jsx">Footer.jsx</a>',
            f'<a href="{BASE}hooks/useFuseSearch.js">{s["sourceLabels"][2].split(" · ")[0]}</a> · <a href="https://github.com/krisk/Fuse/blob/v7.0.0/src/search/bitap/index.js">Fuse 7.0</a>',
            f'<a href="{BASE}components/BlueCard.jsx">{s["sourceLabels"][3].split(" · ")[0]}</a> · <a href="https://html2canvas.hertzen.com/documentation">html2canvas</a>',
            f'<a href="{BASE}app/page.jsx">{s["sourceLabels"][4]}</a> · <a href="{BASE}components/BlueCard.jsx">BlueCard.jsx</a>'
        ]
        notes = ''.join(f'<li id="source-{i}">{link}</li>' for i, link in enumerate(source_links, 1))
        main = f'''<main id="main" class="shell">
<section class="opening"><div class="opening-copy"><p class="eyebrow">{'词语背后的故事' if zh else 'Behind the words'}</p><h1>{s['title']}</h1><p class="intro">{s['intro']}</p><a class="primary" href="{config['app_url']}">{s['open']}<span aria-hidden="true">↗</span></a></div><figure class="opening-visual"><div class="card-window"><img src="{pre}media/card-current.png" width="1468" height="1247" fetchpriority="high" alt="{'蓝色词典“晚安”真实卡片，包含重释与出处署名。' if zh else 'Actual Blue Dictionary Good night card, including its interpretation and credited source.'}"></div><figcaption>{s['caption']}</figcaption></figure></section>
<div class="article">{''.join(chapters)}<section class="chapter sources" id="start"><div class="margin-note">{'案头备注' if zh else 'Reading notes'}</div><div class="prose"><h2>{s['sourcesTitle']}</h2><p>{s['sourcesIntro']}</p><ol>{notes}</ol><p class="closing">{s['closing']}</p></div></section></div></main>'''
        text = re.sub(r'<main\b[^>]*>.*?</main>', lambda _: main, old, flags=re.S)
        text = re.sub(r'<link rel="stylesheet" href="[^\"]*style\.css">', '', text)
        text = re.sub(r'<script\b[^>]*>.*?</script>', '', text, flags=re.S)
        text = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*(">)', lambda m: m[1] + H(s['intro'], quote=True) + m[2], text)
        text = text.replace('</head>', f'<link rel="stylesheet" href="{pre}landing.css?v={css_hash}"></head>')
        for target, label in zip(('idea','use','screens'), s['nav']):
            new_target = 'start' if target == 'screens' else target
            text = re.sub(f'<a href="#{target}">.*?</a>', f'<a href="#{new_target}">{label}</a>', text)
        page.write_text(text)
