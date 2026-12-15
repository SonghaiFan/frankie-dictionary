<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/icon-dark.svg">
    <img src=".github/brand/icon-light.svg" width="56" height="56" alt="">
  </picture><br>
  蓝色词典
</h1>

<p align="center"><b>给日常的词，另一种解释。</b></p>

<p align="center">Everyday words, given another meaning: search, wander, listen, keep or share.</p>

<p align="center">
  <a href="https://dictionary.songhai.site">Open app / 打开应用</a> ·
  <a href="supabase/README.md">Community setup / 社区配置</a> ·
  <a href="https://github.com/SonghaiFan/frankie-dictionary/issues">Issues</a>
</p>

<p align="center"><img src="docs/readme/assets/demo.gif" width="760" alt="蓝色词典 — 搜索、翻阅与卡片导出动态演示"></p>

## What it does / 核心体验

打开 [dictionary.songhai.site](https://dictionary.songhai.site)，输入一个中文或英文词语查看它的蓝色卡片；留空直接按 `Enter` 会遇见一个随机词条。无需注册即可浏览、收藏、导出与分享。

**蓝色词典（Frankie Dictionary）** 是一场文字游戏，而非规范工具辞典。例如词集中把「晚安」写成「每天聊天的存档点」，把注意力从一个词通常表示什么，移向说出它时的感受。

- **灵感来处与署名**：源于博主 **上山养大猫** 在小红书、抖音发布的「人类说明指南」系列（已获得原作者同意，应用页脚亦明确致谢）。每条记录包含 `中文`、`英文`、`释义`、`英文释义` 与 `出处` 五个字段，每张卡片始终保留原出处署名。
- **本地模糊检索，非实时生成**：词库内置于 [`public/data/data.js`](public/data/data.js)，通过 [`hooks/useFuseSearch.js`](hooks/useFuseSearch.js) 使用 **Fuse.js 7.0**（`threshold: 0.2`）检索既有词条，不调用语言模型即兴生成。
- **翻阅、伴读与导出分享**：留空点击搜索或按 `Space` 邂逅随机词条；点击黑胶唱片播放循环 lo-fi 背景音乐（Purrple Cat）。打开卡片支持快捷键 `←`/`→` 切换、`Space` 随机、`H` 收藏、`E` 导出 2× PNG（[`BlueCard.jsx`](components/BlueCard.jsx)）、`S` 分享 `?word=` 链接、`Esc` 关闭（首页 `⌘K`/`Ctrl+K` 聚焦搜索）。
- **社区投稿（可选）**：配置 Supabase / Frankie One 后开放「社区」入口，支持登录投稿、状态追踪与审核员审批，由数据库 RLS 与审核函数强制执行（详见 [`supabase/README.md`](supabase/README.md)）。

### Screenshots / 界面截图

<table>
  <tr>
    <td width="33%"><img src="docs/readme/assets/home-current.png" alt="蓝色词典首页搜索与黑胶伴读"><br>Home / 首页</td>
    <td width="33%"><img src="docs/readme/assets/search-current.png" alt="模糊搜索词条列表"><br>Fuzzy search / 模糊检索</td>
    <td width="33%"><img src="docs/readme/assets/card-current.png" alt="蓝色词典“晚安”真实卡片"><br>Word card / 释义卡片</td>
  </tr>
</table>

## Quick Start / 本地运行

前置要求：Node.js 18+ 与 npm。词库随项目内置，不配置环境变量即可运行；如需本地调试社区功能，按 [`supabase/README.md`](supabase/README.md) 启动本地 Supabase 并填写 `.env.local`。

```sh
git clone https://github.com/SonghaiFan/frankie-dictionary.git
cd frankie-dictionary
npm ci
npm run dev
```

启动后打开 Next.js 输出的本地地址（默认 `http://localhost:3000`）。

## Architecture & Structure / 技术栈与目录结构

基于 **Next.js 15**（App Router）、**React 18**、**Tailwind CSS 3**、**Framer Motion**、**Fuse.js** 与 **html2canvas** 构建；社区功能使用 **Supabase**（Auth 与 Postgres）。

- `app/` — Next.js App Router 根布局、全局样式与主页面入口
- `components/` — 词条卡片（`BlueCard`）、社区面板（`CommunityPanel`）、键盘提示、黑胶播放、背景动效与页脚组件
- `hooks/` — 基于 Fuse.js 的模糊搜索、Toast 通知与社区数据（`useCommunity`）Hook
- `lib/` — Supabase / Frankie One 客户端（未配置时为空，社区功能隐藏）
- `supabase/` — 社区数据表、行级安全迁移与本地配置
- `contexts/` — 背景 lo-fi 音频播放状态上下文（`PlaybackContext`）
- `public/data/` — 内置词库数据（`data.js`）以及字体、音频等静态资源
- `docs/` — 品牌说明（`docs/branding.md`）与 README 素材

## Development & Testing / 开发与测试

| Command / 命令 | Description / 说明 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器（`next dev`） |
| `npm run lint` | 运行 ESLint 代码检查（`next lint`） |
| `npm run build` | 构建生产版本（`next build`） |
| `npm start` | 启动已构建的生产服务（`next start`） |

## Contributing / 参与贡献

1. Fork 本仓库并从 `main` 创建功能或修复分支。
2. 完成修改后运行 `npm run lint` 与 `npm run build` 确认通过。
3. 提交 Pull Request，说明改动背景与验证方式。

## License / 许可证

本仓库暂未包含独立的开源许可证文件；如需在外部项目中使用或再分发代码与词库素材，请先通过 Issue 或联系作者确认授权。

---

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/frankie-dictionary"><picture data-monochrome="frankie-dictionary"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-dictionary-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-dictionary.png" width="32" height="32" alt="Blue Dictionary" title="Blue Dictionary" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-mbti"><picture data-monochrome="frankie-mbti"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-mbti-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-mbti.png" width="32" height="32" alt="Frankie MBTI" title="Frankie MBTI" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-cards"><picture data-monochrome="frankie-cards"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-cards-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-cards.png" width="32" height="32" alt="Frankie Cards" title="Frankie Cards" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-onitama"><picture data-monochrome="frankie-onitama"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-onitama-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-onitama.png" width="32" height="32" alt="Frankie Onitama" title="Frankie Onitama" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-owspace-api"><picture data-monochrome="frankie-owspace-api"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-owspace-api-badge-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-owspace-api-badge.png" width="32" height="32" alt="OWSPACE Archive" title="OWSPACE Archive · API" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-poker"><picture data-monochrome="frankie-poker"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-poker-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-poker.png" width="32" height="32" alt="Frankie Poker" title="Frankie Poker" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-werewolf"><picture data-monochrome="frankie-werewolf"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-werewolf-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-werewolf.png" width="32" height="32" alt="Werewolf Local" title="Werewolf Local" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-guitar"><picture data-monochrome="frankie-guitar"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-guitar-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-guitar.png" width="32" height="32" alt="Frankie Guitar" title="Frankie Guitar" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-generative-art"><picture data-monochrome="frankie-generative-art"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-generative-art-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-generative-art.png" width="32" height="32" alt="Frankie Generative Art Gallery" title="Frankie Generative Art Gallery" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-brain"><picture data-monochrome="frankie-brain"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-brain-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-brain.png" width="32" height="32" alt="Frankie Brain" title="Frankie Brain" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-stocks"><picture data-monochrome="frankie-stocks"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-stocks-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-stocks.png" width="32" height="32" alt="Frankie Stocks" title="Frankie Stocks" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-tarot-api"><picture data-monochrome="frankie-tarot-api"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-api-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-api.png" width="32" height="32" alt="Frankie Tarot API" title="Frankie Tarot · API" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-goal"><picture data-monochrome="frankie-goal"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-goal-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-goal.png" width="32" height="32" alt="Frankie Goal" title="Frankie Goal" /></picture></a>
</p>

<p align="center"><sub>Frankie series · Made by <a href="https://github.com/SonghaiFan">Songhai Fan</a></sub></p>

<!-- series-footer:end -->

<p align="right"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/brand/signature-dark.svg"><img src=".github/brand/signature-light.svg" width="90" alt="Frankie"></picture></p>
