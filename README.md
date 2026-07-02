# 📄 PDF Editor

基于 Web 的 PDF 编辑器，支持文字/图片/水印添加、拖拽移动、缩放调整、页面删除旋转等操作。

## 功能

- **PDF 渲染** — 基于 pdfjs-dist 的 Canvas 渲染，支持缩放和页面导航
- **文字工具** — 添加文字、双击编辑、颜色/字号/粗体/背景色设置
- **图片工具** — 插入 PNG/JPG 图片，拖拽移动和四角缩放
- **水印工具** — 添加文字水印，支持透明度、旋转角度调节
- **页面操作** — 翻页、删除页面、旋转页面
- **显示模式** — 自适应屏幕 / 原尺寸（96 DPI 实际大小）一键切换
- **导出保存** — 将编辑后的 PDF（含所有添加元素）下载到本地
- **中文支持** — 中文文字通过 Canvas 渲染为图片嵌入 PDF

## 技术栈

| 层 | 技术 |
|---|------|
| 框架 | Vue 3 + TypeScript |
| 构建 | Vite 6 |
| 样式 | Tailwind CSS 3 |
| PDF 渲染 | pdfjs-dist 4 |
| PDF 编辑 | pdf-lib |
| 状态管理 | Vue 3 Composables (reactive/readonly) |

## 项目结构

```
src/
├── engines/
│   ├── pdfRenderer.ts    # pdfjs-dist 封装（加载/渲染/缓存）
│   └── pdfEditor.ts      # pdf-lib 封装（编辑/保存/水印）
├── composables/
│   ├── usePdfStore.ts    # PDF 文档状态
│   ├── useEditorStore.ts # 编辑元素状态
│   ├── useCanvasStore.ts # 画布渲染状态
│   └── useFileStore.ts   # 文件加载/保存/合并/拆分
├── components/
│   ├── TopMenu.vue       # 顶部工具栏
│   ├── LeftToolbar.vue   # 左侧工具面板
│   ├── CanvasArea.vue    # 画布主区域
│   ├── PdfCanvas.vue     # PDF 渲染画布
│   ├── OverlayLayer.vue  # 交互覆盖层（拖拽/缩放/双击）
│   ├── ElementBox.vue    # 元素渲染（文字/图片/水印）
│   ├── PropertyPanel.vue # 右侧属性编辑面板
│   ├── Paginator.vue     # 翻页器
│   └── ...
└── types/
    └── index.ts          # 类型定义
```

## 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 类型检查 + 构建
npm run build

# 预览构建结果
npm run preview

# 运行测试
npm test
```

## 部署到 Netlify

项目根目录已包含 `netlify.toml` 配置文件：

1. 将代码推送到 GitHub
2. 在 Netlify 中导入仓库
3. Netlify 自动读取配置并部署

或手动部署：运行 `npm run build`，将 `dist/` 目录拖入 Netlify。

## 浏览器支持

支持所有现代浏览器（Chrome、Firefox、Edge、Safari）。
