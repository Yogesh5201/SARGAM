import React, { useRef, useEffect, useState } from 'react';
import { useStore } from '../store/useStore';
import { engine } from '@sargam/audio-core';
import { EffectsPanel } from './EffectsPanel';
import { StemSeparationModal } from './StemSeparationModal';
import { PianoRoll } from './PianoRoll';
import { VocalEditor } from './VocalEditor';
import { VocalAssistantPanel } from './VocalAssistantPanel';

export function BottomPanel() {
  const { project, selectedTrackId, selectedClipIds, updateClip, updateTrackVolume, updateTrackPan, updateTrackAutoTune } = useStore();
  const [activeTab, setActiveTab] = useState<'inspector' | 'autotune' | 'effects' | 'editor' | 'ai'>('inspector');
  const [showStemModal, setShowStemModal] = useState(false);

  const selectedTrack = project?.tracks.find(t => t.id === selectedTrackId);
  const selectedClip = selectedTrack?.clips.find(c => selectedClipIds.includes(c.id));

  return (
    <div className="h-64 bg-zinc-900 border-t border-zinc-800 shrink-0 flex flex-col z-40 relative">
      <div className="flex border-b border-zinc-800 px-4">
        <button 
          className={`px-4 py-3 text-xs font-medium border-b-2 transition-colors ${activeTab === 'inspector' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          onClick={() => setActiveTab('inspector')}
        >
          INSPECTOR
        </button>
        <button 
          className={`px-4 py-3 text-xs font-medium border-b-2 transition-colors ${activeTab === 'autotune' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          onClick={() => setActiveTab('autotune')}
        >
          AUTO-TUNE
        </button>
        <button 
          className={`px-4 py-3 text-xs font-medium border-b-2 transition-colors ${activeTab === 'effects' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          onClick={() => setActiveTab('effects')}
        >
          EFFECTS
        </button>
        <button 
          className={`px-4 py-3 text-xs font-medium border-b-2 transition-colors ${activeTab === 'editor' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          onClick={() => setActiveTab('editor')}
        >
          EDITOR
        </button>
        <button 
          className={`px-4 py-3 text-xs font-medium border-b-2 transition-colors ${activeTab === 'ai' ? 'border-indigo-500 text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
          onClick={() => setActiveTab('ai')}
        >
          AI ASSISTANT
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'inspector' && (
          <div className="p-4 flex space-x-8">
            {selectedTrack ? (
              <div className="flex space-x-8 w-full">
                <div className="w-64 space-y-4">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Track: {selectedTrack.name}</h3>
                  <div>
                    <label className="text-xs text-zinc-500 flex justify-between">Volume <span>{Math.round(selectedTrack.volume * 100)}%</span></label>
                    <input type="range" min="0" max="1" step="0.01" value={selectedTrack.volume} onChange={e => updateTrackVolume(selectedTrack.id, parseFloat(e.target.value))} className="w-full accent-indigo-500" />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-500 flex justify-between">Pan <span>{Math.round(selectedTrack.pan * 100)}%</span></label>
                    <input type="range" min="-1" max="1" step="0.01" value={selectedTrack.pan} onChange={e => updateTrackPan(selectedTrack.id, parseFloat(e.target.value))} className="w-full accent-indigo-500" />
                  </div>
                </div>
                
                {selectedClip ? (
                  <div className="w-64 space-y-4 border-l border-zinc-800 pl-8">
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Clip: {selectedClip.name}</h3>
                    <div>
                      <label className="text-xs text-zinc-500 flex justify-between">Clip Gain <span>{Math.round(selectedClip.volume * 100)}%</span></label>
                      <input type="range" min="0" max="2" step="0.01" value={selectedClip.volume} onChange={e => updateClip(selectedTrack.id, selectedClip.id, { volume: parseFloat(e.target.value) })} className="w-full accent-indigo-500" />
                    </div>
                    <div className="flex space-x-4">
                      <div className="flex-1">
                        <label className="text-xs text-zinc-500">Fade In (s)</label>
                        <input type="number" min="0" step="0.1" value={selectedClip.fadeIn} onChange={e => updateClip(selectedTrack.id, selectedClip.id, { fadeIn: parseFloat(e.target.value) || 0 })} className="w-full bg-zinc-800 rounded px-2 py-1 text-xs" />
                      </div>
                      <div className="flex-1">
                        <label className="text-xs text-zinc-500">Fade Out (s)</label>
                        <input type="number" min="0" step="0.1" value={selectedClip.fadeOut} onChange={e => updateClip(selectedTrack.id, selectedClip.id, { fadeOut: parseFloat(e.target.value) || 0 })} className="w-full bg-zinc-800 rounded px-2 py-1 text-xs" />
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-zinc-800">
                      <button
                        onClick={() => setShowStemModal(true)}
                        className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded text-xs font-semibold flex items-center space-x-2"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                        <span>Separate Stems</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="w-64 text-zinc-600 text-sm border-l border-zinc-800 pl-8">Select a clip to edit fades/gain</div>
                )}
              </div>
            ) : (
              <div className="text-zinc-600 text-sm h-full flex items-center justify-center w-full">
                Select a track to inspect properties.
              </div>
            )}
          </div>
        )}

        {activeTab === 'autotune' && (
          <div className="h-full flex">
            {selectedTrack && selectedTrack.autoTune ? (
              <div className="flex w-full">
                <div className="w-1/3 p-4 border-r border-zinc-800 flex flex-col space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-300">Auto-Tune</span>
                    <button 
                      onClick={() => updateTrackAutoTune(selectedTrack.id, { enabled: !selectedTrack.autoTune!.enabled })}
                      className={`w-8 h-4 rounded-full flex items-center transition-colors ${selectedTrack.autoTune.enabled ? 'bg-indigo-500' : 'bg-zinc-700'}`}
                    >
                      <div className={`w-3 h-3 bg-white rounded-full mx-0.5 transition-transform ${selectedTrack.autoTune.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col space-y-1">
                      <label className="text-[10px] uppercase text-zinc-500">Key</label>
                      <select 
                        value={selectedTrack.autoTune.key}
                        onChange={(e) => updateTrackAutoTune(selectedTrack.id, { key: e.target.value })}
                        className="bg-zinc-800 text-xs text-zinc-300 p-1 rounded border border-zinc-700"
                      >
                        {['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'].map(k => <option key={k} value={k}>{k}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col space-y-1">
                      <label className="text-[10px] uppercase text-zinc-500">Scale</label>
                      <select 
                        value={selectedTrack.autoTune.scale}
                        onChange={(e) => updateTrackAutoTune(selectedTrack.id, { scale: e.target.value as any })}
                        className="bg-zinc-800 text-xs text-zinc-300 p-1 rounded border border-zinc-700"
                      >
                        {['Major', 'Minor', 'Chromatic'].map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col space-y-1 mt-2">
                    <label className="text-[10px] uppercase text-zinc-500 flex justify-between">
                      <span>Retune Speed</span>
                      <span>{selectedTrack.autoTune.retuneSpeed}</span>
                    </label>
                    <input 
                      type="range" min="0" max="100" 
                      value={selectedTrack.autoTune.retuneSpeed}
                      onChange={(e) => updateTrackAutoTune(selectedTrack.id, { retuneSpeed: parseInt(e.target.value) })}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </div>
                
                <div className="flex-1 bg-black relative">
                   {selectedTrack.autoTune.enabled ? (
                     <AutoTuneVisualizer trackId={selectedTrack.id} />
                   ) : (
                     <div className="absolute inset-0 flex items-center justify-center text-zinc-600 text-sm">
                       Enable Auto-Tune to view pitch visualization.
                     </div>
                   )}
                </div>
              </div>
            ) : (
              <div className="p-4 text-zinc-600 text-sm h-full flex items-center justify-center w-full">Select a track to configure Auto-Tune.</div>
            )}
          </div>
        )}
        
        {activeTab === 'editor' && (
          <div className="h-full bg-black flex">
             {selectedTrack?.type === 'audio' && (
               <div className="w-64 space-y-4 p-4 border-r border-zinc-800">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Vocal Practice Link</h3>
                  <div>
                     <label className="text-xs text-zinc-500 flex flex-col space-y-1">
                        <span>Target Melody Track</span>
                        <select
                           value={selectedTrack.melodyTrackId || ''}
                           onChange={e => useStore.getState().updateTrack(selectedTrack.id, { melodyTrackId: e.target.value })}
                           className="bg-zinc-800 border border-zinc-700 text-zinc-300 rounded p-1 outline-none w-full"
                        >
                           <option value="">None</option>
                           {project?.tracks.filter(t => t.type === 'midi').map(t => (
                              <option key={t.id} value={t.id}>{t.name}</option>
                           ))}
                        </select>
                     </label>
                     <p className="text-[10px] text-zinc-600 mt-2">
                        Link this track to a MIDI melody. When you record and open the Editor, you will see your pitch compared against the target notes.
                     </p>
                  </div>
               </div>
             )}
             <div className="flex-1 h-full">
               {selectedClip && selectedTrackId ? (
                 selectedClip.isMidi ? (
                   <PianoRoll clip={selectedClip} trackId={selectedTrackId} />
                 ) : (
                   <VocalEditor clip={selectedClip} trackId={selectedTrackId} />
                 )
               ) : (
                 <div className="p-4 text-zinc-600 text-sm h-full flex items-center justify-center w-full">Select a clip to edit.</div>
               )}
             </div>
          </div>
        )}
        
        {activeTab === 'ai' && (
          <div className="h-full bg-zinc-900 p-4">
             {selectedTrack ? (
                <VocalAssistantPanel trackId={selectedTrack.id} />
             ) : (
                <div className="text-zinc-600 text-sm h-full flex items-center justify-center w-full">Select a track to consult the AI Assistant.</div>
             )}
          </div>
        )}
      </div>

      {showStemModal && selectedClip && selectedTrackId && (
        <StemSeparationModal 
          clip={selectedClip} 
          trackId={selectedTrackId}
          onClose={() => setShowStemModal(false)} 
        />
      )}
    </div>
  );
}

function AutoTuneVisualizer({ trackId }: { trackId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Auto-resize
    const resize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    
    let points: { x: number, detected: number, target: number, prob: number }[] = [];
    let animationFrame: number;
    let lastMsgTime = 0;
    
    const node = engine.getTrackAutoTune(trackId);
    
    const handleMessage = (e: MessageEvent) => {
      if (e.data.type === 'pitch') {
        points.push({
          x: canvas.width,
          detected: e.data.detectedHz,
          target: e.data.targetHz,
          prob: e.data.probability
        });
        lastMsgTime = performance.now();
      }
    };

    if (node) {
      node.port.addEventListener('message', handleMessage);
      node.port.start(); // required when using addEventListener instead of onmessage
    }
    
    const draw = () => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw grid
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 1;
      const centerY = canvas.height / 2;
      for (let i = -5; i <= 5; i++) {
        const y = centerY + (i * 20);
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }
      
      // Move points left
      for (let i = 0; i < points.length; i++) {
        points[i].x -= 2;
      }
      points = points.filter(p => p.x > 0);
      
      if (points.length > 0) {
        // Draw Target Line
        ctx.beginPath();
        ctx.strokeStyle = '#3b82f6'; // Blue
        ctx.lineWidth = 2;
        let lastTargetY = -1;
        for (const p of points) {
          if (p.prob > 0.6) {
             // Map frequency to Y. Rough log scale.
             const midi = 12 * Math.log2(p.target / 440) + 69;
             // Let's center around the average midi of the current view
             const y = canvas.height - ((midi - 40) * 8); // arbitrary scaling
             if (lastTargetY === -1) ctx.moveTo(p.x, y);
             else ctx.lineTo(p.x, y);
             lastTargetY = y;
          } else {
             lastTargetY = -1;
          }
        }
        ctx.stroke();

        // Draw Detected Line
        ctx.beginPath();
        ctx.strokeStyle = '#ef4444'; // Red
        ctx.lineWidth = 2;
        let lastDetY = -1;
        for (const p of points) {
          if (p.prob > 0.6) {
             const midi = 12 * Math.log2(p.detected / 440) + 69;
             const y = canvas.height - ((midi - 40) * 8);
             if (lastDetY === -1) ctx.moveTo(p.x, y);
             else ctx.lineTo(p.x, y);
             lastDetY = y;
          } else {
             lastDetY = -1;
          }
        }
        ctx.stroke();
      }
      
      if (performance.now() - lastMsgTime > 100) {
         // fade out or show "No Audio"
         ctx.fillStyle = '#71717a';
         ctx.font = '12px sans-serif';
         ctx.fillText('Waiting for audio...', 20, 20);
      } else {
         const last = points[points.length-1];
         if (last && last.prob > 0.6) {
           ctx.fillStyle = '#ef4444';
           ctx.font = '12px sans-serif';
           ctx.fillText(`Detected: ${Math.round(last.detected)}Hz`, 20, 20);
           
           ctx.fillStyle = '#3b82f6';
           ctx.fillText(`Target: ${Math.round(last.target)}Hz`, 20, 40);
         }
      }

      animationFrame = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animationFrame);
      window.removeEventListener('resize', resize);
      if (node) {
        node.port.removeEventListener('message', handleMessage);
      }
    };
  }, [trackId]);

  return <canvas ref={canvasRef} className="w-full h-full" />;
}
