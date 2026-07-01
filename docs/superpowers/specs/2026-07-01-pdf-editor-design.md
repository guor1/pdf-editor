# PDF 编辑器设计规格书

**日期**: 2026-07-01
**状态**: 已确认

---

## 1. 概述

纯前端 PDF 编辑器，基于 pdf-lib 进行 PDF 操作，pdf.js 渲染显示。所有文件处理在浏览器本地完成，无服务器上传。Vue 3 + TypeScript + Tailwind CSS + Vite 构建。

## 2. 功能范围

### 核心编辑
- **添加文字**: 自定义内容、位置、字号（8-72pt）、颜色、加粗、旋转角度
- **添加图片**: 上传 PNG/JPG，指定位置，保持宽高比缩放
- **水印**: 文字水印（自定义文本、角度、透明度）和图片水印
- **页面管理**: 旋转页面（90°/180°/270°）、删除页面、重排页面顺序

### 文件操作
- **合并 PDF**: 选取多个 PDF 文件，按顺序合并为一个
- **拆分 PDF**: 提取指定页码范围生成新 PDF
- **密码保护**: 设置用户/所有者密码，控制权限

### 文件处理
- 输入: FileReader → ArrayBuffer，支持拖拽上传
- 输出: Blob → download 属性触发下载
- 完全本地，无网络请求

## 3. 技术栈

| 层 | 选型 | 版本 |
|----|------|------|
| 框架 | Vue 3 (Composition API) | ^3.5 |
| 语言 | TypeScript | ^5.6 |
| 样式 | Tailwind CSS | ^4.x |
| 构建 | Vite | ^6.x |
| PDF 渲染 | pdfjs-dist | ^4.x |
| PDF 编辑 | pdf-lib | ^1.17 |
| UI 组件 | 无组件库，纯手写 | - |

## 4. 架构

```
┌──────────────────────────────────────────────┐
│  UI Layer (Vue Components)                    │
│  LeftToolbar │ CanvasArea │ PropertyPanel     │
├──────────────────────────────────────────────┤
│  Composables (State & Logic)                  │
│  usePdfStore │ useEditorStore │ useCanvasStore│
│                              useFileStore     │
├──────────────────────────────────────────────┤
│  Render Engine          │  Edit Engine        │
│  pdfjs-dist (display)   │  pdf-lib (modify)   │
├──────────────────────────────────────────────┤
│  Browser APIs                                │
│  FileReader │ Canvas │ Blob/Download          │
└──────────────────────────────────────────────┘
```

### 双引擎策略

pdf-lib 和 pdfjs-dist 各自维护一份 ArrayBuffer。编辑操作修改 pdf-lib 的 PDFDocument 后，调用 `doc.save()` 生成新 ArrayBuffer，传给 pdfjs-dist 重新渲染 Canvas。

```
打开: File → ArrayBuffer ─┬─→ pdf-lib PDFDocument.load()    (编辑用)
                          └─→ pdfjs-dist getDocument()       (渲染用)

编辑: 用户操作 → PDFDocument 内存修改 → doc.save()
      → 新 ArrayBuffer → pdfjs-dist 重新渲染当前页

导出: PDFDocument.save() → Uint8Array → Blob → download
```

## 5. 组件树

```
App.vue
├── TopMenu.vue                # 文件操作栏
│   ├── 打开 (FileReader)
│   ├── 保存 (触发下载)
│   ├── 合并 (→ MergeDialog)
│   ├── 拆分 (→ SplitDialog)
│   └── 密码 (→ PasswordDialog)
├── MainLayout.vue             # 三栏布局容器
│   ├── LeftToolbar.vue        # 工具选择
│   │   ├── 选择/光标 (默认)
│   │   ├── 文字工具
│   │   ├── 图片工具
│   │   ├── 水印工具
│   │   ├── 分隔线
│   │   ├── 旋转页面
│   │   └── 删除页面
│   ├── CanvasArea.vue         # 中央画布区
│   │   ├── DropZone.vue       # 空状态·拖拽上传
│   │   ├── PdfCanvas.vue      # pdf.js 渲染 <canvas>
│   │   ├── OverlayLayer.vue   # 编辑覆盖层(透明)
│   │   │   ├── 处理 drop 事件 (文字/图片/水印放置)
│   │   │   └── 处理 click/mousemove 事件 (元素选中/拖拽)
│   │   ├── ElementBox.vue     # 已放置元素 + 选中框 + 控制手柄
│   │   └── Paginator.vue      # ◀ 3/8 ▶
│   └── PropertyPanel.vue      # 右侧属性编辑
│       ├── 文字属性: 内容/字号/颜色/旋转/粗体
│       ├── 图片属性: 缩放/替换
│       └── 水印属性: 透明度/角度
└── dialogs/
    ├── MergeDialog.vue        # 多文件上传 + 拖拽排序 + 合并
    ├── SplitDialog.vue        # 页码范围输入 + 拆分
    └── PasswordDialog.vue     # 用户密码/所有者密码设置
```

## 6. 状态管理 (Composables)

### usePdfStore

```ts
{
  pdfDoc: PDFDocument | null       // pdf-lib 文档实例
  pdfJsDoc: PDFDocumentProxy | null // pdfjs-dist 文档实例
  pageCount: number
  currentPage: number
  fileName: string
  isLoaded: boolean
}
```

### useEditorStore

```ts
{
  activeTool: 'cursor' | 'text' | 'image' | 'watermark'
  elements: PlacedElement[]       // 当前页已放置元素列表
  selectedElementId: string | null
  zoom: number                    // 画布缩放比例 25%-200%
}

type PlacedElement =
  | { id, type:'text', x, y, text, fontSize, color, bold, rotation }
  | { id, type:'image', x, y, dataUrl, width, height, rotation }
  | { id, type:'watermark', text?, dataUrl?, opacity, rotation, isGlobal }
```

### useCanvasStore

```ts
{
  canvasRef: Ref<HTMLCanvasElement>
  canvasWidth: number
  canvasHeight: number
  isRendering: boolean
  renderError: string | null
}
```

### useFileStore

```ts
{
  isProcessing: boolean
  error: string | null
  loadPdf(file: File): Promise<void>
  savePdf(): Promise<void>
  mergePdfs(files: File[]): Promise<void>
  splitPdf(ranges: string): Promise<void>
  setPassword(userPwd?, ownerPwd?): Promise<void>
}
```

## 7. 交互流程

### 添加元素流程
```
1. 用户点击左侧工具按钮 (文字/图片/水印)
2. activeTool 切换, 光标样式改变
3. 用户在 Canvas 上点击或拖拽
4. 创建 PlacedElement, 加入 elements[]
5. pdf-lib 执行对应操作 (drawText/drawImage/...)
6. doc.save() → 刷新 Canvas 渲染
7. PropertyPanel 显示新元素属性
```

### 选中/编辑元素流程
```
1. 用户点击 OverlayLayer 上已有元素的渲染位置
2. 根据坐标匹配 elements[] 中的元素
3. selectedElementId 更新
4. 元素显示选中框 + 控制手柄
5. PropertyPanel 绑定该元素属性
6. 属性修改 → pdf-lib 更新 → doc.save() → 重新渲染
```

### 合并 PDF 流程
```
1. 打开 MergeDialog
2. 用户添加多个 PDF 文件
3. 拖拽排序合并顺序
4. 点击合并
5. pdfDoc.copyPages()/insertPage() 逐文件逐页追加
6. doc.save() → 新 PDF → 加载到编辑器
```

## 8. 文件结构

```
pdf-editor/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── src/
│   ├── main.ts
│   ├── App.vue
│   ├── types/
│   │   └── index.ts            # 所有 TS 类型/接口
│   ├── composables/
│   │   ├── usePdfStore.ts
│   │   ├── useEditorStore.ts
│   │   ├── useCanvasStore.ts
│   │   └── useFileStore.ts
│   ├── engines/
│   │   ├── pdfRenderer.ts      # pdf.js 渲染封装
│   │   └── pdfEditor.ts        # pdf-lib 编辑封装
│   ├── components/
│   │   ├── TopMenu.vue
│   │   ├── MainLayout.vue
│   │   ├── LeftToolbar.vue
│   │   ├── CanvasArea.vue
│   │   ├── DropZone.vue
│   │   ├── PdfCanvas.vue
│   │   ├── OverlayLayer.vue
│   │   ├── ElementBox.vue
│   │   ├── Paginator.vue
│   │   ├── PropertyPanel.vue
│   │   ├── MergeDialog.vue
│   │   ├── SplitDialog.vue
│   │   └── PasswordDialog.vue
│   └── styles/
│       └── main.css            # Tailwind 入口 + 全局样式
```

## 9. 非功能约束

- **性能**: 单页渲染 < 200ms，编辑操作后重渲染 < 500ms
- **文件大小**: 支持 ≤ 50MB 的 PDF 文件
- **浏览器兼容**: Chrome 100+, Edge 100+, Firefox 100+ (均需支持 Web Worker + Canvas)
- **包体积**: 生产 build 目标 < 800KB (gzip)，pdfjs-dist worker 单独加载
- **无外部依赖**: 零网络请求，不带 Google Fonts 等 CDN 资源

## 10. 设计决策记录

| 决策点 | 选择 | 原因 |
|--------|------|------|
| 布局 | 左侧工具栏 + 中央画布 + 右侧属性面板 | 设计工具风格，空间利用好 |
| 交互 | 拖拽放置 + 属性面板 | 直观，符合设计工具用户习惯 |
| 翻页 | 数字分页器 | 简洁，不与左侧工具栏冲突 |
| 样式方案 | Tailwind CSS 无组件库 | 灵活控制设计，包体积小 |
| 框架 | Vue 3 | 用户偏好 |
| 文件处理 | 完全本地 | 安全诉求，无需服务器 |
| 功能级别 | A 级 + 合并/拆分/密码 | 实用但不臃肿 |
| PDF 渲染 | pdf.js Canvas | 所见即所得编辑体验 |
