# 码上启程 · 新手编程工具导航

面向编程新手的轻量静态导航站，集合学习平台入口、常用命令速查、四阶段学习路线与本地收藏。

## 运行

项目不依赖后端或打包工具，直接运行：

```powershell
npm run preview
```

然后访问 `http://127.0.0.1:4173`。

也可以使用任意静态文件服务器，例如：

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

## 测试

```powershell
npm test
```

浏览器端到端检查：

```powershell
npm install
npm run check
```

## 文件说明

- `index.html`：语义化页面结构
- `styles.css`：视觉系统、深色主题与响应式布局
- `data.js`：平台、命令与学习路线数据
- `app.js`：筛选、搜索、复制、收藏、进度保存等交互逻辑
- `assets/favicon.svg`：站点图标
- `tests/`：数据完整性单元测试
- `scripts/check.mjs`：浏览器端到端检查与截图

## 数据存储

收藏、主题偏好和学习路线进度保存在浏览器 `localStorage`：

- `devstart:favorites`
- `devstart:theme`
- `devstart:roadmap`

清除浏览器站点数据即可恢复初始状态。
