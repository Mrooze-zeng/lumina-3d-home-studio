import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Compass,
  PenSquare,
  Undo2,
  Redo2,
  Camera,
  Download,
  FolderOpen,
  PanelLeft,
  Smartphone,
  X,
} from 'lucide-react';
import { useDesignStore } from './store/useDesignStore';
import { Scene3DCanvas } from './components/scene3d/Scene3DCanvas';
import { FloorPlan2DEditor } from './components/FloorPlan2DEditor';
import { StudioSidebar } from './components/StudioSidebar';
import { SelectedItemBar } from './components/SelectedItemBar';
import {
  detectPlatform,
  downloadDataUrl,
  exportSceneJson,
  isTauriEnv,
} from './platform/storage';
import type { ProjectScene } from './types/design';

export default function App() {
  const {
    scene,
    history,
    future,
    viewMode,
    gyroEnabled,
    hydrate,
    setViewMode,
    setGyroEnabled,
    importScene,
    undo,
    redo,
  } = useDesignStore();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const screenshotFnRef = useRef<(() => string | null) | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const platform = detectPlatform();
  const inTauri = isTauriEnv();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Desktop keyboard shortcuts (Ctrl/Cmd+Z, Ctrl/Cmd+Y)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleCapture = () => {
    if (viewMode === '2d_plan') {
      showToast('请先切换到 3D 视图或 360° 漫游再导出渲染截图');
      return;
    }
    const dataUrl = screenshotFnRef.current?.();
    if (dataUrl) {
      downloadDataUrl(dataUrl, `${scene.name}_3D渲染_${Date.now()}.png`);
      showToast('高清 3D 渲染图已导出');
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectScene;
        if (parsed && Array.isArray(parsed.walls)) {
          importScene(parsed);
          showToast(`已导入方案：${parsed.name}`);
        }
      } catch {
        showToast('无效的方案 JSON 文件');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleToggleGyro = async () => {
    if (!gyroEnabled) {
      const DeviceOrientationEvt = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof DeviceOrientationEvt?.requestPermission === 'function') {
        try {
          const res = await DeviceOrientationEvt.requestPermission();
          if (res !== 'granted') {
            showToast('未获得陀螺仪权限');
            return;
          }
        } catch {
          showToast('当前环境不支持陀螺仪');
          return;
        }
      }
      setGyroEnabled(true);
      showToast('已开启 360° 陀螺仪体感环顾');
    } else {
      setGyroEnabled(false);
    }
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-surface-900 text-slate-100 overflow-hidden">
      {/* Top Studio Header */}
      <header className="h-14 shrink-0 px-3 flex items-center justify-between gap-2 bg-surface-900/95 border-b border-slate-800/80 z-30">
        {/* Left: Brand & Mobile Drawer Button */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setMobileDrawerOpen(true)}
            className="lg:hidden p-2 rounded-xl bg-surface-800 hover:bg-surface-700 text-slate-200"
            title="打开素材与设置面板"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-sky-500/20 shrink-0">
              <Box className="w-4 h-4 text-slate-950" />
            </div>
            <div className="hidden sm:block truncate">
              <div className="text-sm font-bold tracking-tight leading-none">
                Lumina 3D
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {inTauri ? `Tauri 原生 · ${platform.toUpperCase()}` : '多平台 PWA 工作室'}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Mode Switcher (2D / 3D / 360° Tour) */}
        <div className="flex items-center bg-surface-800/90 p-1 rounded-xl border border-slate-700/60">
          <button
            onClick={() => setViewMode('2d_plan')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === '2d_plan'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <PenSquare className="w-3.5 h-3.5" />
            <span>2D 户型</span>
          </button>
          <button
            onClick={() => setViewMode('3d_orbit')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === '3d_orbit'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D 装修</span>
          </button>
          <button
            onClick={() => setViewMode('3d_tour360')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
              viewMode === '3d_tour360'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>360° 全景</span>
          </button>
        </div>

        {/* Right: Quick Actions */}
        <div className="flex items-center gap-1.5">
          {viewMode === '3d_tour360' && (platform === 'ios' || platform === 'android') && (
            <button
              onClick={handleToggleGyro}
              className={`p-2 rounded-xl border text-xs transition ${
                gyroEnabled
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-surface-800 border-slate-700 text-slate-300'
              }`}
              title="陀螺仪 360°"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={undo}
            disabled={history.length === 0}
            className="p-2 rounded-xl bg-surface-800 hover:bg-surface-700 disabled:opacity-35 text-slate-200 transition"
            title="撤销 (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={redo}
            disabled={future.length === 0}
            className="hidden sm:flex p-2 rounded-xl bg-surface-800 hover:bg-surface-700 disabled:opacity-35 text-slate-200 transition"
            title="重做 (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            onClick={handleCapture}
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition"
            title="导出 3D 渲染图"
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="hidden md:inline">渲染出图</span>
          </button>
          <button
            onClick={() => {
              exportSceneJson(scene);
              showToast('装修方案 JSON 已导出');
            }}
            className="hidden md:flex p-2 rounded-xl bg-surface-800 hover:bg-surface-700 text-slate-200"
            title="导出方案文件"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => importInputRef.current?.click()}
            className="hidden md:flex p-2 rounded-xl bg-surface-800 hover:bg-surface-700 text-slate-200"
            title="导入方案文件"
          >
            <FolderOpen className="w-4 h-4" />
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportJson}
          />
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:block w-80 shrink-0 h-full">
          <StudioSidebar />
        </aside>

        {/* Mobile Slide-Over Drawer */}
        {mobileDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-40 flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <div className="relative w-[82vw] max-w-xs h-full z-50 flex flex-col">
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="absolute top-2 right-2 z-50 p-1.5 rounded-lg bg-surface-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
              <StudioSidebar onCloseMobile={() => setMobileDrawerOpen(false)} />
            </div>
          </div>
        )}

        {/* Viewport Area */}
        <main className="flex-1 relative min-w-0 h-full">
          {viewMode === '2d_plan' ? (
            <FloorPlan2DEditor />
          ) : (
            <>
              <Scene3DCanvas
                onRegisterScreenshot={(fn) => {
                  screenshotFnRef.current = fn;
                }}
              />
              <SelectedItemBar />
            </>
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-surface-800/95 border border-sky-500/40 text-xs text-sky-200 shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
