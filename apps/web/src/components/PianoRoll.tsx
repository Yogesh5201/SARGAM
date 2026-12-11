import React, { useRef, useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { MidiNote, Clip } from '@sargam/shared-types';

interface Props {
  clip: Clip;
  trackId: string;
}

const KEYS = 128;
const KEY_HEIGHT = 16;
const PPQ = 96;

export function PianoRoll({ clip, trackId }: Props) {
  const { project, updateClip } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const bpm = project?.bpm || 120;
  const timeSig = project?.timeSignature || [4, 4];
  const ticksPerBeat = PPQ;
  const ticksPerBar = PPQ * timeSig[0];

  const [scrollX, setScrollX] = useState(0);
  const [scrollY, setScrollY] = useState((127 - 60) * KEY_HEIGHT); // Center around C4 (60)
  const [zoomX, setZoomX] = useState(1.0);
  
  const notes = clip.notes || [];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth;
    let height = canvas.clientHeight;
    
    // Setup HiDPI
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const draw = () => {
      ctx.fillStyle = '#18181b'; // zinc-950
      ctx.fillRect(0, 0, width, height);
      
      const keyWidth = 60;
      
      ctx.save();
      
      // Draw grid
      ctx.translate(keyWidth - scrollX, -scrollY);
      
      const startTick = Math.max(0, scrollX / zoomX);
      const endTick = startTick + (width / zoomX);
      
      // Vertical grid lines (beats)
      const startBeat = Math.floor(startTick / ticksPerBeat);
      const endBeat = Math.ceil(endTick / ticksPerBeat);
      
      for (let i = startBeat; i <= endBeat; i++) {
        const x = i * ticksPerBeat * zoomX;
        ctx.beginPath();
        if (i % timeSig[0] === 0) {
           ctx.strokeStyle = '#3f3f46'; // bar line
           ctx.lineWidth = 1;
        } else {
           ctx.strokeStyle = '#27272a'; // beat line
           ctx.lineWidth = 1;
        }
        ctx.moveTo(x, scrollY);
        ctx.lineTo(x, scrollY + height);
        ctx.stroke();
      }
      
      // Horizontal lines (keys)
      const startKey = Math.max(0, Math.floor(scrollY / KEY_HEIGHT));
      const endKey = Math.min(KEYS - 1, Math.ceil((scrollY + height) / KEY_HEIGHT));
      
      for (let i = startKey; i <= endKey; i++) {
        const y = (127 - i) * KEY_HEIGHT;
        ctx.beginPath();
        
        const isBlack = [1, 3, 6, 8, 10].includes(i % 12);
        
        ctx.fillStyle = isBlack ? '#09090b' : '#18181b';
        ctx.fillRect(scrollX, y, width, KEY_HEIGHT);
        
        ctx.strokeStyle = '#27272a';
        ctx.moveTo(scrollX, y);
        ctx.lineTo(scrollX + width, y);
        ctx.stroke();
      }
      
      // Draw notes
      for (const note of notes) {
        const x = note.startTick * zoomX;
        const w = note.durationTicks * zoomX;
        const y = (127 - note.pitch) * KEY_HEIGHT;
        
        // Culling
        if (x + w < startTick * zoomX || x > endTick * zoomX) continue;
        if (y + KEY_HEIGHT < scrollY || y > scrollY + height) continue;
        
        ctx.fillStyle = '#6366f1'; // indigo-500
        ctx.fillRect(x, y, w, KEY_HEIGHT - 1);
        
        // Highlight velocity
        ctx.fillStyle = `rgba(255, 255, 255, ${note.velocity / 255})`;
        ctx.fillRect(x, y, w, KEY_HEIGHT - 1);
        
        ctx.strokeStyle = '#4f46e5';
        ctx.strokeRect(x, y, w, KEY_HEIGHT - 1);
      }
      
      ctx.restore();
      
      // Draw Piano Keys (fixed on left)
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, keyWidth, height);
      
      for (let i = startKey; i <= endKey; i++) {
        const y = (127 - i) * KEY_HEIGHT - scrollY;
        const isBlack = [1, 3, 6, 8, 10].includes(i % 12);
        
        ctx.fillStyle = isBlack ? '#18181b' : '#fafafa';
        ctx.fillRect(0, y, keyWidth, KEY_HEIGHT);
        
        ctx.strokeStyle = '#27272a';
        ctx.strokeRect(0, y, keyWidth, KEY_HEIGHT);
        
        if (i % 12 === 0) { // C
           ctx.fillStyle = '#52525b';
           ctx.font = '10px sans-serif';
           ctx.fillText(`C${Math.floor(i / 12) - 1}`, 30, y + 12);
        }
      }
    };
    
    draw();
    
    const handleResize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      draw();
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [notes, scrollX, scrollY, zoomX, bpm, timeSig]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      setZoomX(z => Math.max(0.1, z - e.deltaY * 0.01));
    } else {
      setScrollX(x => Math.max(0, x + e.deltaX));
      setScrollY(y => Math.max(0, Math.min(y + e.deltaY, KEYS * KEY_HEIGHT - 100)));
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const ex = e.clientX - rect.left;
    const ey = e.clientY - rect.top;
    
    const keyWidth = 60;
    
    if (ex < keyWidth) {
       // Clicked on a key, could audition
       return;
    }
    
    const worldX = ex - keyWidth + scrollX;
    const worldY = ey + scrollY;
    
    const pitch = 127 - Math.floor(worldY / KEY_HEIGHT);
    const tick = worldX / zoomX;
    
    // Check if clicked on existing note
    const clickedNoteIndex = notes.findIndex(n => {
       const nx = n.startTick * zoomX;
       const ny = (127 - n.pitch) * KEY_HEIGHT;
       const nw = n.durationTicks * zoomX;
       return worldX >= nx && worldX <= nx + nw && worldY >= ny && worldY <= ny + KEY_HEIGHT;
    });

    if (e.button === 2) {
       // Right click: delete note
       if (clickedNoteIndex !== -1) {
          const newNotes = [...notes];
          newNotes.splice(clickedNoteIndex, 1);
          updateClip(trackId, clip.id, { notes: newNotes });
       }
       return;
    }

    if (clickedNoteIndex !== -1) {
       // Drag note logic could go here
       return;
    }
    
    // Create new note
    // Snap to grid
    const snapGrid = ticksPerBeat / 4; // 16th notes
    const snappedTick = Math.floor(tick / snapGrid) * snapGrid;
    
    const newNote: MidiNote = {
      id: crypto.randomUUID(),
      pitch,
      velocity: 100,
      startTick: snappedTick,
      durationTicks: snapGrid
    };
    
    updateClip(trackId, clip.id, { notes: [...notes, newNote] });
  };

  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    try {
      const { SargamAIClient } = await import('@sargam/ai-core');
      const melody = await SargamAIClient.generateMelody(prompt, 'C', bpm, PPQ);
      
      // Add generated notes to clip
      const newNotes = [...notes];
      melody.notes.forEach((n: any) => {
        newNotes.push({
           id: crypto.randomUUID(),
           pitch: n.pitch,
           velocity: n.velocity,
           startTick: n.startTick,
           durationTicks: n.durationTicks
        });
      });
      updateClip(trackId, clip.id, { notes: newNotes });
      setPrompt('');
    } catch (e) {
      alert("Failed to generate melody: " + e);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="w-full h-full relative" onWheel={handleWheel}>
      <div className="absolute top-4 right-4 z-10 flex space-x-2 bg-zinc-900 p-2 rounded-lg border border-zinc-800 shadow-xl">
        <input 
          type="text" 
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="Describe a melody..." 
          className="bg-zinc-950 text-white text-xs px-3 py-1.5 rounded outline-none w-64 border border-zinc-800 focus:border-indigo-500"
          onKeyDown={e => e.key === 'Enter' && handleGenerate()}
        />
        <button 
          onClick={handleGenerate}
          disabled={isGenerating}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-3 py-1.5 rounded text-xs font-medium transition-colors"
        >
          {isGenerating ? 'Generating...' : 'Generate'}
        </button>
      </div>
      <canvas 
        ref={canvasRef} 
        onPointerDown={handlePointerDown}
        onContextMenu={e => e.preventDefault()}
        className="w-full h-full block cursor-crosshair"
      />
    </div>
  );
}
