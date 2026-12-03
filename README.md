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
  <a href="https://blue-dictionary.vercel.app">打开应用 / Open app</a> ·
  <a href="docs/guide.md">项目指南 / Guide</a>
</p>

<p align="center"><img src="docs/readme/assets/card-current.png" width="600" alt="蓝色词典“晚安”真实卡片，包含重释与出处署名"></p>

## 快速开始 / Quick start

打开 [blue-dictionary.vercel.app](https://blue-dictionary.vercel.app)，输入一个中文或英文词语查看它的蓝色卡片；留空直接按 `Enter` 会遇见一个随机词条。无需注册即可浏览、收藏、导出与分享。启用社区功能后，登录即可投稿词条（见下文「社区投稿」）。

## 可以做什么 / What it does

**蓝色词典（Frankie Dictionary）** 是一场文字游戏，而非规范工具辞典。例如词集中把「晚安」写成「每天聊天的存档点」，把注意力从一个词通常表示什么，移向说出它时的感受。

- **灵感来处**：源于博主 **上山养大猫**在小红书、抖音发布的“人类说明指南”系列，应用页脚亦明确向其致谢（已获得原作者的同意）。
- **字段与署名**：每条记录包含五个字段——`中文`、`英文`、`释义`、`英文释义`与`出处`。词集中除上山养大猫外，也包含其他署名的条目；每张蓝色卡片始终保留原出处署名，让不同声音保有各自位置（出处与英文转述均按词集原数据呈现）。

### 体验与实现机制

- **本地模糊检索，非实时生成**：词库随项目内置在 [`public/data/data.js`](public/data/data.js) 中。搜索通过 [`hooks/useFuseSearch.js`](hooks/useFuseSearch.js) 使用 **Fuse.js 7.0** 对 `中文`、`英文`、`出处` 三个字段做近似匹配（`threshold: 0.2`），只检索既有记录，不调用语言模型即兴生成释义。
- **翻阅、伴读与快捷键**：留空点击搜索或按 `Space` 可邂逅随机词条；点击首页黑胶唱片可播放循环 lo-fi 背景音乐（音乐：Purrple Cat）。打开卡片后支持滑动或按键操作：`←`/`→` 切换词条、`Space` 随机、`H` 收藏、`E` 导出、`S` 分享、`Esc` 关闭（首页可用 `⌘K`/`Ctrl+K` 聚焦搜索）。
- **导出、分享与本地收藏**：
  - **导出 PNG**：[`components/BlueCard.jsx`](components/BlueCard.jsx) 使用 **html2canvas** 按 2 倍缩放从卡片 DOM 重建画布并导出 PNG，导出图保留卡片上的出处署名（受浏览器字体与 CSS 支持影响）。
  - **词名分享链接**：链接携带 `?word=<中文词名>` 参数，打开时在 [`app/page.jsx`](app/page.jsx) 中定位词库内首个同名词条；支持时调用浏览器原生分享面板，否则回退为复制链接。
  - **本地收藏**：收藏记录保存在当前浏览器的 `localStorage` 中，不依赖云端账户。

### 社区投稿

配置 Supabase 后，右上角出现「社区」入口：访客可浏览已公开的社区词条；注册登录后可投稿，在「我的投稿」查看待审核、已退回（附原因）、已公开状态，并修改、撤回或重新提交；审核员在「待审」中批准或退回，也可下线已公开词条。社区词条与内置词条一起参与搜索与翻阅，卡片标注「社区投稿」，分享链接为 `?entry=<id>`。

审核与权限由数据库行级安全与审核函数强制执行，不依赖界面隐藏。未配置时应用即为原有的内置词典，内置词条、收藏与 `?word=` 分享链接保持不变。部署与审核员设置见 [`supabase/README.md`](supabase/README.md)。

## 开发 / Development

### 本地运行

前置要求：Node.js 18+ 与 npm。词库随项目内置，不配置环境变量即可运行；如需本地调试社区功能，按 [`supabase/README.md`](supabase/README.md) 启动本地 Supabase 并填写 `.env.local`。

```sh
git clone https://github.com/SonghaiFan/frankie-dictionary.git
cd frankie-dictionary
npm ci
npm run dev
```

启动后打开 Next.js 输出的本地地址（默认 `http://localhost:3000`）。

### 技术栈与目录结构

基于 **Next.js 15**（App Router）、**React 18**、**Tailwind CSS 3**、**Framer Motion**、**Fuse.js** 与 **html2canvas** 构建；社区功能使用 **Supabase**（Auth 与 Postgres）。

- `app/` — Next.js App Router 根布局、全局样式与主页面入口
- `components/` — 词条卡片（`BlueCard`）、社区面板（`CommunityPanel`）、键盘提示、黑胶播放、背景动效与页脚组件
- `hooks/` — 基于 Fuse.js 的模糊搜索、Toast 通知与社区数据（`useCommunity`）Hook
- `lib/` — Supabase 客户端（未配置时为空，社区功能隐藏）
- `supabase/` — 社区数据表、行级安全迁移与本地配置
- `contexts/` — 背景 lo-fi 音频播放状态上下文（`PlaybackContext`）
- `public/data/` — 内置词库数据（`data.js`）以及字体、音频等静态资源
- `docs/` — [项目指南](docs/guide.md)与视觉素材维护文档

### 命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动本地开发服务器（`next dev`） |
| `npm run lint` | 运行 ESLint 代码检查（`next lint`） |
| `npm run build` | 构建生产版本（`next build`） |
| `npm start` | 启动已构建的生产服务（`next start`） |

更多目录约定与维护细节见 [项目指南](docs/guide.md)。

### 参与贡献

1. Fork 本仓库并从 `main` 创建功能或修复分支。
2. 完成修改后运行 `npm run lint` 与 `npm run build` 确认通过。
3. 提交 Pull Request，说明改动背景与验证方式。

### 许可证

本仓库暂未包含独立的开源许可证文件；如需在外部项目中使用或再分发代码与词库素材，请先通过 Issue 或联系作者确认授权。

---

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/frankie-dictionary"><picture data-monochrome="frankie-dictionary"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-dictionary-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-dictionary.png" width="32" height="32" alt="Blue Dictionary" title="Blue Dictionary" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-mbti"><picture data-monochrome="frankie-mbti"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-mbti-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-mbti.png" width="32" height="32" alt="Frankie MBTI" title="Frankie MBTI" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-cards"><picture data-monochrome="frankie-cards"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-cards-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-cards.png" width="32" height="32" alt="Frankie Cards" title="Frankie Cards" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-onitama"><picture data-monochrome="frankie-onitama"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-onitama-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-onitama.png" width="32" height="32" alt="Frankie Onitama" title="Frankie Onitama" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-tarot"><picture data-monochrome="frankie-tarot"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot.png" width="32" height="32" alt="Frankie Tarot" title="Frankie Tarot" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-owspace-api"><picture data-monochrome="frankie-owspace-api"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-owspace-api-badge-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-owspace-api-badge.png" width="32" height="32" alt="OWSPACE Archive" title="OWSPACE Archive · API" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-poker"><picture data-monochrome="frankie-poker"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-poker-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-poker.png" width="32" height="32" alt="Frankie Poker" title="Frankie Poker" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-werewolf"><picture data-monochrome="frankie-werewolf"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-werewolf-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-werewolf.png" width="32" height="32" alt="Werewolf Local" title="Werewolf Local" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-guitar"><picture data-monochrome="frankie-guitar"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-guitar-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-guitar.png" width="32" height="32" alt="Frankie Guitar" title="Frankie Guitar" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-generative-art"><picture data-monochrome="frankie-generative-art"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-generative-art-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-generative-art.png" width="32" height="32" alt="Frankie Generative Art Gallery" title="Frankie Generative Art Gallery" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-brain"><picture data-monochrome="frankie-brain"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-brain-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-brain.png" width="32" height="32" alt="Frankie Brain" title="Frankie Brain" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-list"><picture data-monochrome="frankie-list"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-list-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-list.png" width="32" height="32" alt="Frank’s Life List" title="Frank’s Life List" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-stocks"><picture data-monochrome="frankie-stocks"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-stocks-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-stocks.png" width="32" height="32" alt="Frankie Stocks" title="Frankie Stocks" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-tarot-api"><picture data-monochrome="frankie-tarot-api"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-api-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-tarot-api.png" width="32" height="32" alt="Frankie Tarot API" title="Frankie Tarot · API" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/frankie-goal"><picture data-monochrome="frankie-goal"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-goal-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/frankie-goal.png" width="32" height="32" alt="Frankie Goal" title="Frankie Goal" /></picture></a>
</p>

<p align="center"><sub>Frankie series · Made by <a href="https://github.com/SonghaiFan">Songhai Fan</a></sub></p>

<!-- series-footer:end -->

<p align="right"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/brand/signature-dark.svg"><img src=".github/brand/signature-light.svg" width="90" alt="Frankie"></picture></p>
