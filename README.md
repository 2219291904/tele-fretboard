# Tele 枫木指板学习对照工具

纯静态前端（HTML + CSS + 原生 ES Modules + SVG + Web Audio），零依赖、零构建，可直接部署在 **GitHub Pages** 上。采用经典 **Fender Telecaster 亮漆枫木指板 + 奶油黄舞台配色**。

## 功能概览

- **CAGED 系统（大调 + 小调）**：任意 12 调自动推算 C / A / G / E / D（及 Cm / Am / Gm / Em / Dm）五个形状位置，支持切换 **和弦按法 / 琶音 / 五声音阶 / 完整七声音阶**，支持按音级或按形状配色、把位扫弦与试听。
- **音名查找**：单选或多选音名、一键显示自然音、八度与跨弦定位口诀。
- **音阶对照**：大调、自然/和声/旋律小调、大小调五声、布鲁斯、教会七调式、对称音阶；支持限定品位范围。
- **和弦组成音**：三和弦、七和弦、挂留、六和弦与延伸和弦（9 / ♭9 / ♯9 / 13），可一键跳转到 CAGED 按法。
- **三和弦转位**：按弦组（1–3 / 2–4 / 3–5 / 4–6 弦）展示原位、第一转位、第二转位。
- **音程地图**：点击指板任意格作为参考音，直观观察周围各度音程的几何形状。
- **记忆练习**：找位置、找全部、认音名、认 CAGED 形状四种小测验，支持限定弦与品位范围、计时与连对统计。
- **全局能力**：Karplus–Strong 拨弦合成发声（无需外部音频文件）、音名 / 音级 / 空白切换、升降号自动判断、8 种常用调弦、12–24 品切换、左手琴镜像、设置自动持久化到 `localStorage`。

## 平时怎么打开预览（3 种方式任选）

1. **最简单：直接双击文件夹里的 `index.html` 秒开！**
   - 已内置 `file://` 本地协议自适应加载（`js/app.bundle.js`），无需开编辑器、无需黑框命令行，在资源管理器里直接双击 `index.html` 即可在浏览器中使用全部功能与电吉他音色。
2. **开发修改代码时**：双击 `启动本地预览.bat`（或 VS Code 右键 `Open with Live Server`），在 `http://127.0.0.1:8080` 下会自动加载 `js/` 里的原生 ES 模块源码。
3. **跨设备随时用**：推上 GitHub Pages 后直接存成浏览器书签。

## 部署到 GitHub Pages

无需 GitHub Actions 或任何打包步骤：

1. 在 GitHub 新建一个仓库（例如 `tele-fretboard`）。
2. 在项目目录推送代码：
   ```powershell
   git init
   git add .
   git commit -m "feat: initial Tele maple fretboard trainer"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```
3. 打开 GitHub 仓库页面 → **Settings** → 左侧 **Pages** → **Build and deployment** 下 Source 选择 **Deploy from a branch**，Branch 选 `main` / `/ (root)` → 点击 **Save**。
4. 等待约 1 分钟即可通过 `https://<你的用户名>.github.io/<仓库名>/` 访问（手机横屏也可使用）。

## 如何扩展新功能（插件式架构）

1. 在 `js/modes/` 下新建一个模块文件（参考 `js/modes/notes-mode.js`），导出包含 `id`、`name`、`renderControls(container, ctx)`、`getView(ctx)` 及可选 `onFretClick(pos, ctx)` 的对象。
2. 在 `js/registry.js` 的 `MODES` 数组中注册一行，顶部导航栏与状态持久化即自动生效。
