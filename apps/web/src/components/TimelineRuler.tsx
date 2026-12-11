import React, { useRef } from 'react';
import { useStore } from '../store/useStore';
import { TimelineUtils } from '@sargam/timeline';

export function TimelineRuler() {
  const { pixelsPerSecond, seek, playheadTime } = useStore();
  const rulerRef = useRef<HTMLDivElement>(null);

  const handleSeek = (e: React.MouseEvent) => {
    if (!rulerRef.current) return;
    const rect = rulerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left + rulerRef.current.scrollLeft;
    const time = TimelineUtils.pixelsToTime(x, pixelsPerSecond);
    seek(Math.max(0, time));
  };

  const playheadX = TimelineUtils.timeToPixels(playheadTime, pixelsPerSecond);

  return (
    <div className="h-8 border-b border-zinc-800 bg-zinc-900 relative cursor-pointer" onClick={handleSeek} ref={rulerRef}>
      {/* Playhead */}
      <div 
        className="absolute top-0 bottom-0 w-[1px] bg-red-500 z-50 pointer-events-none h-screen"
        style={{ left: playheadX }}
      >
        <div className="absolute top-0 -left-[4px] w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[6px] border-red-500" />
      </div>
      
      {/* Simple Ruler ticks (dummy implementation for Phase 1) */}
      <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjMyIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxwYXRoIGQ9Ik0wIDBWMzJNMjUgMTZWMzJNNTAgOFYzMk03NSAxNlYzMiIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiLz4=')]" style={{ backgroundSize: `${pixelsPerSecond}px 32px` }} />
    </div>
  );
}
