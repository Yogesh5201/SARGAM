import React, { useRef } from 'react';
import { useStore } from '../store/useStore';
import { TimelineRuler } from './TimelineRuler';
import { TrackLane } from './TrackLane';
import { createDefaultTrack } from '@sargam/project-core';

export function MainWorkspace() {
  const project = useStore(s => s.project);
  const { setPixelsPerSecond, pixelsPerSecond } = useStore();
  const timelineRef = useRef<HTMLDivElement>(null);

  if (!project) return null;

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const zoomDelta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(10, Math.min(1000, pixelsPerSecond * zoomDelta));
      setPixelsPerSecond(newZoom);
    }
  };

  if (project.tracks.length === 0) {
     return (
       <div className="flex-1 flex flex-col items-center justify-center bg-zinc-950 text-white relative">
         <div className="absolute inset-0 bg-gradient-to-b from-indigo-900/10 to-zinc-950 pointer-events-none" />
         
         <div className="z-10 flex flex-col items-center max-w-lg text-center space-y-6 p-8 border border-zinc-800/50 bg-zinc-900/30 rounded-2xl backdrop-blur-sm">
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-fuchsia-400">
               Welcome to SARGAM Studio
            </h1>
            <p className="text-zinc-400 text-sm">
               Your project is empty. You can write and generate an AI song from scratch, or drop in your own audio to begin mixing and arranging.
            </p>
            
            <div className="grid grid-cols-2 gap-4 w-full pt-4">
               <button 
                  onClick={() => window.dispatchEvent(new CustomEvent('TOGGLE_GENERATION_PANEL'))}
                  className="p-4 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 rounded-xl flex flex-col items-center transition-colors"
               >
                  <span className="font-bold text-indigo-300 mb-1">Generate AI Song</span>
                  <span className="text-[10px] text-indigo-400/70">Prompt to full song</span>
               </button>
               
               <button 
                  onClick={() => {
                     const t = { ...createDefaultTrack(`Audio Track 1`, 'audio'), id: crypto.randomUUID() };
                     useStore.getState().addTrack(t);
                  }}
                  className="p-4 bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-700/50 rounded-xl flex flex-col items-center transition-colors"
               >
                  <span className="font-bold text-zinc-300 mb-1">Add Audio Track</span>
                  <span className="text-[10px] text-zinc-500">Empty stem for dragging</span>
               </button>
            </div>
         </div>
       </div>
     );
  }

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 overflow-hidden select-none">
      <div className="flex flex-1 overflow-hidden">
        
        {/* Sticky Headers Column */}
        <div className="w-64 shrink-0 border-r border-zinc-800 bg-zinc-900 flex flex-col overflow-y-hidden z-30">
           <div className="h-8 border-b border-zinc-800 shrink-0" /> {/* Ruler spacer */}
           <div className="flex-1 overflow-hidden" ref={el => {
              if (el && timelineRef.current) {
                // Sync vertical scrolling (Hack for Phase 2 simplicity without a complex virtualized grid)
                timelineRef.current.addEventListener('scroll', () => {
                  el.scrollTop = timelineRef.current!.scrollTop;
                });
              }
           }}>
             {project.tracks.map(track => (
                <div key={track.id} className="h-24">
                  <TrackLane track={track} headerOnly />
                </div>
             ))}
           </div>
        </div>

        {/* Scrollable Timeline Column */}
        <div 
          className="flex-1 overflow-auto relative" 
          ref={timelineRef} 
          onWheel={handleWheel}
        >
          <div className="sticky top-0 z-20">
             <TimelineRuler />
          </div>
          
          <div className="flex flex-col relative" style={{ width: Math.max(2000, project.tracks.reduce((max, t) => Math.max(max, ...t.clips.map(c => (c.startTime + c.duration) * pixelsPerSecond)), 0) + 1000) }}>
             {project.tracks.map(track => (
                <div key={track.id} className="h-24 relative border-b border-zinc-800/50">
                  <TrackLane track={track} timelineOnly />
                </div>
             ))}
          </div>
        </div>
      </div>
    </div>
  );
}
