import React, { useRef, useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { Clip, DetectedNote, MidiNote, VocalTake } from '@sargam/shared-types';
import { engine, PitchAnalyzer, VocalAligner } from '@sargam/audio-core';
import { MusicalTime } from '@sargam/midi-core';

interface Props {
  clip: Clip;
  trackId: string;
}

export function VocalEditor({ clip, trackId }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { project, updateClip } = useStore();
  const [analyzing, setAnalyzing] = useState(false);
  const [activeTake, setActiveTake] = useState<VocalTake | null>(clip.takes?.find(t => t.id === clip.activeTakeId) || clip.takes?.[0] || null);

  const [zoomX, setZoomX] = useState(100); // pixels per second
  const [scrollY, setScrollY] = useState(40 * 12); // start around C4
  const KEY_HEIGHT = 12;

  // Analysis
  const handleAnalyze = async () => {
     if (!activeTake) return;
     setAnalyzing(true);
     try {
       const buffer = await engine.loadAudio(activeTake.source);
       const analyzer = new PitchAnalyzer(buffer.sampleRate);
       const detected = analyzer.analyzeBuffer(buffer, 0.6);
       
       // If there's a target melody track, try to align
       let aligned = detected;
       if (project) {
          const track = project.tracks.find(t => t.id === trackId);
          if (track && track.melodyTrackId) {
             const melodyTrack = project.tracks.find(t => t.id === track.melodyTrackId);
             if (melodyTrack && melodyTrack.clips.length > 0) {
                const targetNotes = melodyTrack.clips.flatMap(c => c.notes || []);
                aligned = VocalAligner.alignNotes(detected, targetNotes, project.bpm, project.ppq);
             }
          }
       }
       
       const newTakes = [...(clip.takes || [])];
       const tIdx = newTakes.findIndex(t => t.id === activeTake.id);
       if (tIdx > -1) {
          newTakes[tIdx] = { ...newTakes[tIdx], detectedNotes: aligned };
          updateClip(trackId, clip.id, { takes: newTakes });
          setActiveTake(newTakes[tIdx]);
       }
     } catch (e) {
       alert("Analysis failed: " + e);
     } finally {
       setAnalyzing(false);
     }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeTake) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.parentElement?.clientWidth || 800;
    let height = canvas.parentElement?.clientHeight || 400;
    canvas.width = width;
    canvas.height = height;

    const draw = async () => {
      ctx.clearRect(0, 0, width, height);
      
      // Draw Grid
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, width, height);
      
      const startKey = Math.floor(scrollY / KEY_HEIGHT);
      const endKey = Math.min(127, startKey + Math.ceil(height / KEY_HEIGHT));
      
      for (let i = startKey; i <= endKey; i++) {
        const y = (127 - i) * KEY_HEIGHT - scrollY;
        const isBlack = [1, 3, 6, 8, 10].includes(i % 12);
        ctx.fillStyle = isBlack ? '#18181b' : '#27272a';
        ctx.fillRect(0, y, width, KEY_HEIGHT);
        ctx.strokeStyle = '#3f3f46';
        ctx.strokeRect(0, y, width, KEY_HEIGHT);
      }

      // Draw Waveform background lightly
      const buffer = engine.getAudioBuffer(activeTake.source);
      if (buffer) {
         ctx.fillStyle = 'rgba(99, 102, 241, 0.2)';
         const data = buffer.getChannelData(0);
         const step = Math.ceil(data.length / width);
         const mid = height / 2;
         for (let i = 0; i < width; i++) {
           let min = 1, max = -1;
           for (let j = 0; j < step; j++) {
             const datum = data[i * step + j];
             if (datum < min) min = datum;
             if (datum > max) max = datum;
           }
           ctx.fillRect(i, mid + min * mid, 1, Math.max(1, (max - min) * mid));
         }
      }

      // Draw Detected Notes
      if (activeTake.detectedNotes) {
         activeTake.detectedNotes.forEach(note => {
            const x = note.start * zoomX;
            const w = (note.end - note.start) * zoomX;
            
            // Draw Target Box
            if (note.targetPitch) {
               const ty = (127 - note.targetPitch) * KEY_HEIGHT - scrollY;
               ctx.fillStyle = 'rgba(74, 222, 128, 0.2)';
               ctx.strokeStyle = '#4ade80';
               ctx.fillRect(x, ty, w, KEY_HEIGHT);
               ctx.strokeRect(x, ty, w, KEY_HEIGHT);
            }

            // Draw Actual Pitch Line
            const midiPitch = 12 * Math.log2(note.pitch / 440) + 69;
            const py = (127 - midiPitch) * KEY_HEIGHT - scrollY + (KEY_HEIGHT/2);
            
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(x + w/2, py, 3, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, py);
            ctx.lineTo(x + w, py);
            ctx.stroke();
         });
      }
    };

    draw();
  }, [activeTake, zoomX, scrollY, project]);

  return (
    <div className="flex flex-col w-full h-full bg-zinc-950 text-white">
      <div className="p-2 border-b border-zinc-800 flex justify-between items-center bg-zinc-900">
        <div className="flex space-x-2 items-center">
          <span className="font-bold text-sm">Vocal Editor: {clip.name}</span>
          <select 
             className="bg-zinc-800 text-xs p-1 rounded outline-none"
             value={activeTake?.id || ''}
             onChange={e => {
                const take = clip.takes?.find(t => t.id === e.target.value);
                if (take) {
                   setActiveTake(take);
                   updateClip(trackId, clip.id, { activeTakeId: take.id, source: take.source });
                }
             }}
          >
             {clip.takes?.map(t => (
                <option key={t.id} value={t.id}>{t.name}</option>
             ))}
          </select>
        </div>
        <div>
          <button 
             onClick={handleAnalyze}
             disabled={analyzing}
             className="bg-indigo-600 hover:bg-indigo-500 text-xs px-3 py-1 rounded disabled:opacity-50"
          >
             {analyzing ? 'Analyzing...' : 'Analyze Pitch'}
          </button>
        </div>
      </div>
      <div className="flex-1 relative overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 block cursor-crosshair" />
      </div>
    </div>
  );
}
