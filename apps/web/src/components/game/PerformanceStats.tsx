'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Activity, Eye, EyeOff, Gauge, HardDrive, Clock, ChevronUp, ChevronDown } from 'lucide-react';

const isDev = process.env.NODE_ENV === 'development';

export function PerformanceStats() {
  const [visible, setVisible] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [fps, setFps] = useState(0);
  const [memory, setMemory] = useState<string | null>(null);
  const [renderTime, setRenderTime] = useState(0);
  const frameTimesRef = useRef<number[]>([]);
  const lastFrameRef = useRef<number>(0);
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(0);
  const renderStartRef = useRef(0);

  useEffect(() => {
    if (!isDev) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        setVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isDev || !visible) return;
    let animFrame: number;

    const measureFps = (timestamp: number) => {
      if (!lastFrameRef.current) lastFrameRef.current = timestamp;
      const delta = timestamp - lastFrameRef.current;
      lastFrameRef.current = timestamp;

      frameTimesRef.current.push(delta);
      frameCountRef.current += 1;

      if (timestamp - lastFpsUpdateRef.current >= 500) {
        const recent = frameTimesRef.current.slice(-30);
        const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
        setFps(Math.round(1000 / avg));
        lastFpsUpdateRef.current = timestamp;
      }

      renderStartRef.current = performance.now();
      requestAnimationFrame(() => {
        setRenderTime(performance.now() - renderStartRef.current);
      });

      animFrame = requestAnimationFrame(measureFps);
    };

    animFrame = requestAnimationFrame(measureFps);

    const memInterval = setInterval(() => {
      const perf = (performance as any);
      if (perf.memory) {
        const used = (perf.memory.usedJSHeapSize / 1048576).toFixed(1);
        const total = (perf.memory.jsHeapSizeLimit / 1048576).toFixed(1);
        setMemory(`${used}MB / ${total}MB`);
      }
    }, 2000);

    return () => {
      cancelAnimationFrame(animFrame);
      clearInterval(memInterval);
    };
  }, [visible]);

  const fpsColor = fps >= 55 ? 'text-green-400' : fps >= 30 ? 'text-yellow-400' : 'text-red-400';
  const renderColor = renderTime < 16 ? 'text-green-400' : renderTime < 30 ? 'text-yellow-400' : 'text-red-400';

  if (!isDev) return null;
  if (!visible) return null;

  return (
    <div className="fixed top-2 right-2 z-50">
      <div className="rounded-xl border border-white/10 bg-black/80 backdrop-blur-md shadow-lg overflow-hidden" style={{ width: collapsed ? 'auto' : '220px' }}>
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/5">
          <div className="flex items-center gap-1.5">
            <Activity className="h-3 w-3 text-cyan-400" />
            <span className="text-xs font-bold text-white">Performance</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="rounded p-0.5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
            >
              {collapsed ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
            </button>
            <button
              onClick={() => setVisible(false)}
              className="rounded p-0.5 hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
            >
              <EyeOff className="h-3 w-3" />
            </button>
          </div>
        </div>

        {!collapsed && (
          <div className="p-3 space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Gauge className="h-3 w-3" /> FPS
              </span>
              <span className={`font-bold ${fpsColor}`}>{fps}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Clock className="h-3 w-3" /> Render
              </span>
              <span className={`font-bold ${renderColor}`}>{renderTime.toFixed(1)}ms</span>
            </div>
            {memory && (
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <HardDrive className="h-3 w-3" /> Memory
                </span>
                <span className="font-bold text-white">{memory}</span>
              </div>
            )}
            <div className="pt-1 border-t border-white/5">
              <p className="text-[10px] text-muted-foreground">Ctrl+Shift+P to toggle</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
