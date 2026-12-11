import React, { useRef, useEffect } from 'react';
import { Track, Clip as ClipType } from '@sargam/shared-types';
import { useStore } from '../store/useStore';
import { Volume2, Circle } from 'lucide-react';
import { engine } from '@sargam/audio-core';
import { TimelineUtils } from '@sargam/timeline';
import { WaveformRenderer } from '@sargam/waveform';

export function TrackLane({ track, headerOnly, timelineOnly }: { track: Track, headerOnly?: boolean, timelineOnly?: boolean }) {
  const { 
    updateTrackVolume, updateTrackPan, toggleTrackMute, toggleTrackSolo, toggleTrackArm,
    pixelsPerSecond, setSelectedTrackId, selectedTrackId
  } = useStore();

  const isSelected = selectedTrackId === track.id;

  if (headerOnly) {
    return (
      <div 
        onDoubleClick={() => {
           // MOCK logic: just assume any track could be vocal for POC, or check if name has vocal
           window.dispatchEvent(new CustomEvent('OPEN_VOCAL_STUDIO', { detail: track.id }));
        }}
        className={`w-64 h-full shrink-0 bg-zinc-900 border-b border-zinc-800 p-2 flex flex-col justify-between cursor-pointer ${isSelected ? 'border-l-2 border-l-indigo-500 bg-zinc-800' : 'border-l-2 border-l-transparent'}`}
        onClick={() => setSelectedTrackId(track.id)}
      >
        <div className="flex justify-between items-center">
          <span className="text-sm font-semibold text-zinc-300 truncate pointer-events-none">{track.name}</span>
          <div className="flex space-x-1">
            <button 
              onClick={(e) => { e.stopPropagation(); toggleTrackArm(track.id); }}
              className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${track.armed ? 'bg-red-500 text-white' : 'bg-zinc-800 text-zinc-500'}`}
            >
              <Circle size={10} fill={track.armed ? "currentColor" : "none"} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleTrackMute(track.id); }}
              className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${track.muted ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-500'}`}
            >
              M
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); toggleTrackSolo(track.id); }}
              className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${track.solo ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-500'}`}
            >
              S
            </button>
          </div>
        </div>
        <div className="flex items-center space-x-2 mt-2">
          <Volume2 size={14} className="text-zinc-500" />
          <input 
            type="range" 
            min="0" max="1" step="0.01" 
            value={track.volume}
            onChange={e => updateTrackVolume(track.id, parseFloat(e.target.value))}
            className="flex-1 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer"
            onClick={e => e.stopPropagation()}
          />
        </div>
        {track.type === 'midi' && (
          <div className="mt-2">
            <select 
              value={track.instrument || 'piano'}
              onChange={e => {
                e.stopPropagation();
                // updateTrack logic
                useStore.getState().saveState({
                  ...useStore.getState().project!,
                  tracks: useStore.getState().project!.tracks.map(t => t.id === track.id ? { ...t, instrument: e.target.value as any } : t)
                });
              }}
              onClick={e => e.stopPropagation()}
              className="w-full bg-zinc-800 text-xs text-zinc-300 p-1 rounded border border-zinc-700 outline-none"
            >
              <option value="piano">Piano</option>
              <option value="synth">Synth Lead</option>
              <option value="bass">Bass</option>
              <option value="pad">Pad</option>
            </select>
          </div>
        )}
      </div>
    );
  }

  if (timelineOnly) {
    return (
      <div 
        className={`absolute inset-0 w-full h-full bg-zinc-950 ${isSelected ? 'bg-zinc-900/30' : ''}`}
        onClick={() => setSelectedTrackId(track.id)}
        onDoubleClick={(e) => {
          if (track.type === 'midi') {
             const rect = e.currentTarget.getBoundingClientRect();
             const x = e.clientX - rect.left;
             const time = TimelineUtils.pixelsToTime(x, pixelsPerSecond);
             const newClip: ClipType = {
               id: crypto.randomUUID(),
               trackId: track.id,
               source: '',
               name: 'MIDI Clip',
               startTime: time,
               duration: 4, // 4 seconds by default
               offset: 0,
               volume: 1,
               fadeIn: 0,
               fadeOut: 0,
               isMidi: true,
               notes: []
             };
             useStore.getState().addClipToTrack(track.id, newClip);
          }
        }}
      >
        <div className="w-full h-full relative">
          {track.clips.map(clip => (
            <ClipView key={clip.id} clip={clip} pixelsPerSecond={pixelsPerSecond} trackId={track.id} />
          ))}
        </div>
      </div>
    );
  }

  return null;
}

function ClipView({ clip, pixelsPerSecond, trackId }: { clip: ClipType, pixelsPerSecond: number, trackId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const { updateClip, selectedClipIds, setSelectedClipIds } = useStore();
  const isSelected = selectedClipIds.includes(clip.id);

  const left = TimelineUtils.timeToPixels(clip.startTime, pixelsPerSecond);
  const width = TimelineUtils.timeToPixels(clip.duration, pixelsPerSecond);
  const fadeInW = TimelineUtils.timeToPixels(clip.fadeIn, pixelsPerSecond);
  const fadeOutW = TimelineUtils.timeToPixels(clip.fadeOut, pixelsPerSecond);

  useEffect(() => {
    const render = async () => {
      if (clip.isMidi && canvasRef.current) {
         // Draw MIDI block
         canvasRef.current.width = width;
         canvasRef.current.height = 96;
         const ctx = canvasRef.current.getContext('2d');
         if(ctx) {
            ctx.fillStyle = isSelected ? '#a5b4fc' : '#4f46e5';
            ctx.fillRect(0, 0, width, 96);
            // Draw small horizontal lines for notes
            if (clip.notes) {
              ctx.fillStyle = 'rgba(255,255,255,0.8)';
              const bpm = useStore.getState().project?.bpm || 120;
              const ppq = useStore.getState().project?.ppq || 96;
              const { MusicalTime } = await import('@sargam/midi-core');
              
              for (const note of clip.notes) {
                 const x = TimelineUtils.timeToPixels(MusicalTime.ticksToSeconds(note.startTick, bpm, ppq), pixelsPerSecond);
                 const w = Math.max(2, TimelineUtils.timeToPixels(MusicalTime.ticksToSeconds(note.durationTicks, bpm, ppq), pixelsPerSecond));
                 const y = (127 - note.pitch) * (96 / 128);
                 ctx.fillRect(x, y, w, 2);
              }
            }
         }
         return;
      }
      
      const buffer = engine.getAudioBuffer(clip.source);
      if (buffer && canvasRef.current) {
        const fullWidth = TimelineUtils.timeToPixels(buffer.duration, pixelsPerSecond);
        canvasRef.current.width = fullWidth;
        canvasRef.current.height = 96;
        WaveformRenderer.drawWaveform(canvasRef.current, buffer, isSelected ? '#a5b4fc' : '#6366f1');
      }
    };
    render();
  }, [clip.source, pixelsPerSecond, isSelected]);

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    setSelectedClipIds([clip.id]);
    
    const startX = e.clientX;
    const startStartTime = clip.startTime;
    
    const onPointerMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startX;
      const dTime = TimelineUtils.pixelsToTime(dx, pixelsPerSecond);
      const newTime = Math.max(0, startStartTime + dTime);
      updateClip(trackId, clip.id, { startTime: newTime });
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };
  
  const handleTrimLeft = (e: React.PointerEvent) => {
    e.stopPropagation();
    setSelectedClipIds([clip.id]);
    const startX = e.clientX;
    const startStartTime = clip.startTime;
    const startDuration = clip.duration;
    const startOffset = clip.offset;

    const onPointerMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startX;
      const dTime = TimelineUtils.pixelsToTime(dx, pixelsPerSecond);
      
      let newOffset = startOffset + dTime;
      let newStartTime = startStartTime + dTime;
      let newDuration = startDuration - dTime;
      
      if (newOffset < 0) {
        newStartTime += Math.abs(newOffset);
        newDuration -= Math.abs(newOffset);
        newOffset = 0;
      }
      
      if (newDuration > 0) {
        updateClip(trackId, clip.id, { startTime: newStartTime, duration: newDuration, offset: newOffset });
      }
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };
  
  const handleTrimRight = (e: React.PointerEvent) => {
    e.stopPropagation();
    setSelectedClipIds([clip.id]);
    const startX = e.clientX;
    const startDuration = clip.duration;
    
    const buffer = engine.getAudioBuffer(clip.source);
    const maxDuration = buffer ? buffer.duration - clip.offset : startDuration;

    const onPointerMove = (moveEv: PointerEvent) => {
      const dx = moveEv.clientX - startX;
      const dTime = TimelineUtils.pixelsToTime(dx, pixelsPerSecond);
      
      let newDuration = startDuration + dTime;
      if (newDuration > maxDuration) newDuration = maxDuration;
      if (newDuration > 0) {
        updateClip(trackId, clip.id, { duration: newDuration });
      }
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  return (
    <div 
      className={`absolute top-0 h-full bg-indigo-900/40 border cursor-grab active:cursor-grabbing rounded-sm overflow-hidden ${isSelected ? 'border-indigo-400 z-20' : 'border-indigo-500/50 z-10'}`}
      style={{ left, width }}
      onPointerDown={handlePointerDown}
    >
      <div className="text-[10px] text-indigo-200 px-2 py-0.5 truncate bg-indigo-950/70 absolute top-0 w-full z-10 flex justify-between pointer-events-none">
        <span>{clip.name}</span>
        {clip.volume !== 1.0 && <span>{Math.round(clip.volume * 100)}%</span>}
      </div>
      
      {fadeInW > 0 && <div className="absolute top-0 bottom-0 left-0 bg-black/40 z-10 pointer-events-none" style={{ width: fadeInW, clipPath: 'polygon(0 100%, 100% 100%, 100% 0)' }} />}
      {fadeOutW > 0 && <div className="absolute top-0 bottom-0 right-0 bg-black/40 z-10 pointer-events-none" style={{ width: fadeOutW, clipPath: 'polygon(0 100%, 100% 100%, 0 0)' }} />}
      
      {/* Handles */}
      <div className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20 z-20" onPointerDown={handleTrimLeft} />
      <div className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-white/20 z-20" onPointerDown={handleTrimRight} />
      
      {/* Canvas */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex" style={{ left: -TimelineUtils.timeToPixels(clip.offset, pixelsPerSecond) }}>
          <canvas ref={canvasRef} className="h-full opacity-80" />
      </div>
    </div>
  );
}
