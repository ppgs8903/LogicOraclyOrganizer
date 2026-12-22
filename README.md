# 玄知国学官网（TanStack Start）

官网用 TanStack Start + React，GitHub Actions 构建并部署到 GitHub Pages。

- 路由：`/` 首页轮播、`/daily` 今日运势、`/draw` 每日一签、`/blog` 命理博客、`/faq` 常见问题
- `public/console.html` PC 控制台（shadcn，app 仓库 `npm run build:console` 构建后同步）
- `public/privacy.html` / `terms.html` / `support.html` 协议与支持（App Store Connect 用）
- 字体：LXGW WenKai 霞鹜文楷（标题/正文）+ JetBrains Mono（干支数字）
- iOS：https://apps.apple.com/app/id6796499456（二维码 `public/assets/ios-qr.png`）
- 部署：`.github/workflows/deploy.yml`，push main 自动构建 `dist/client` 并发布 Pages（Pages Source 需选 GitHub Actions）

# 玄知国学官网（LogicOraclyOrganizer）

PC 官网 + 协议/支持页，GitHub Pages 部署（main 分支根目录）。

- `index.html` 官网首页
- `console.html` PC 控制台（桌面宽屏工作台，shadcn/ui React 组件 + 同一套排盘引擎，web 仓库 npm run build:console 构建，不嵌 H5）
- `use.html` 移动版使用页（H5 单文件包）
- `app.html` App H5 单文件包（源自私有项目 LogicOracly 构建产物，对外版）
- `privacy.html` 隐私政策（App Store Connect 隐私政策 URL）
- `terms.html` 服务条款与免责声明
- `support.html` 支持页（App Store Connect 支持 URL）

纯静态 HTML/CSS，无构建步骤。素材来自 LogicOracly 项目的生肖/祥云/山水图（WebP）。
