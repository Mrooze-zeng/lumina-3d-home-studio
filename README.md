# Lumina 3D Studio — 多平台高仿真 3D 装修设计 App

> **在线预览（GitHub Pages / 多平台 PWA）**：[https://mrooze-zeng.github.io/lumina-3d-home-studio/](https://mrooze-zeng.github.io/lumina-3d-home-studio/)  
> **GitHub 仓库**：[https://github.com/Mrooze-zeng/lumina-3d-home-studio](https://github.com/Mrooze-zeng/lumina-3d-home-studio)  
> 支持 Windows / macOS / Android / iOS 浏览器直接打开体验，并可点击「添加到主屏幕 / 安装应用」作为离线 PWA 使用。

基于 **React + TypeScript + Three.js (React Three Fiber) + Vite PWA + Tauri v2** 构建的零服务端（Local-First）室内装修设计应用，支持一套代码同时发布 **Web PWA / Windows / macOS / Android / iOS**。

## 核心功能

- **2D 户型编辑器**：网格与墙角自动吸附画墙、实时米制尺寸与面积估算、一键开房门/普通窗/落地窗、多套经典户型模板。
- **高仿真 3D 实时 PBR 渲染**：程序化木地板/大理石/水磨石/微水泥 PBR 纹理、离线程序化 HDRI 环境反射、软阴影 + 接触阴影、ACES 电影级色调映射、桌面/移动端自适应画质档位。
- **风格一键切换**：内置「奶油原木风」「现代极简风」「意式轻奢风」「日式侘寂风」「北欧清新风」及独立地面/墙面材质调节。
- **家具与室内软装**：内置 16 类多部件 PBR 家具/灯具/绿植/挂画，支持 3D 空间内拖拽吸附、旋转、缩放、改色、复制、撤销/重做，并支持**直接导入本地高精度 `.glb` / `.gltf` 模型**。
- **360° 全景浏览**：支持 360° 鸟瞰环绕视角 + 360° 室内第一人称全景漫游（点击地面瞬移走动，移动端支持陀螺仪体感环顾）+ 一键高清渲染截图导出。
- **零服务端离线可用**：方案自动保存在本地 IndexedDB，支持 `.lumina.json` 导出/导入分享。

## 本地运行

```bash
# 1. 安装依赖
npm install

# 2. 启动 Web / PWA 开发预览
npm run dev

# 3. 生产构建（产出 PWA 静态包至 dist/）
npm run build
```

## Tauri v2 多平台打包

> 本地运行 Tauri 需要先安装 [Rust 工具链](https://rustup.rs/)。若使用 GitHub 仓库，直接推送至 `main` 或打 `v*` 标签即可通过 `.github/workflows/` 自动构建。

```bash
# Windows / macOS 桌面端打包
npm run tauri:build

# Android 打包（需 Android SDK/NDK）
npx tauri android init
npx tauri android build

# iOS 打包（需 macOS + Xcode）
npx tauri ios init
npx tauri ios build
```
