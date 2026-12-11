import React from 'react';
import { useStore } from '../store/useStore';

export function EffectsPanel() {
  const { project, selectedTrackId, updateTrack } = useStore();
  const selectedTrack = project?.tracks.find(t => t.id === selectedTrackId);

  if (!selectedTrack) {
    return (
      <div className="h-full flex items-center justify-center text-zinc-600 text-sm">
        Select a track to edit its effect chain.
      </div>
    );
  }

  const effects = selectedTrack.effects || [];

  return (
    <div className="h-full flex overflow-x-auto p-4 space-x-4 bg-black">
      {effects.map((effect, idx) => (
        <div key={effect.id} className="w-64 flex-shrink-0 bg-zinc-900 border border-zinc-800 rounded flex flex-col">
          <div className="p-2 border-b border-zinc-800 flex justify-between items-center bg-zinc-950">
            <span className="text-xs font-semibold text-zinc-300 uppercase tracking-widest">{effect.type}</span>
            <button 
              onClick={() => {
                const newEffects = [...effects];
                newEffects[idx].enabled = !newEffects[idx].enabled;
                updateTrack(selectedTrack.id, { effects: newEffects });
              }}
              className={`w-8 h-4 rounded-full flex items-center transition-colors ${effect.enabled ? 'bg-indigo-500' : 'bg-zinc-700'}`}
            >
               <div className={`w-3 h-3 bg-white rounded-full mx-0.5 transition-transform ${effect.enabled ? 'translate-x-4' : 'translate-x-0'}`} />
            </button>
          </div>
          <div className="p-4 flex-1 space-y-4">
             {effect.type === 'reverb' && (
               <>
                 <div className="flex flex-col space-y-1">
                   <label className="text-xs text-zinc-500 flex justify-between">Wet Mix <span>{Math.round(effect.wet * 100)}%</span></label>
                   <input type="range" min="0" max="1" step="0.01" value={effect.wet} onChange={(e) => {
                     const newEffects = [...effects];
                     (newEffects[idx] as any).wet = parseFloat(e.target.value);
                     updateTrack(selectedTrack.id, { effects: newEffects });
                   }} className="w-full accent-indigo-500" />
                 </div>
               </>
             )}
             {effect.type === 'delay' && (
               <>
                 <div className="flex flex-col space-y-1">
                   <label className="text-xs text-zinc-500 flex justify-between">Delay Time <span>{effect.time}s</span></label>
                   <input type="range" min="0" max="2" step="0.01" value={effect.time} onChange={(e) => {
                     const newEffects = [...effects];
                     (newEffects[idx] as any).time = parseFloat(e.target.value);
                     updateTrack(selectedTrack.id, { effects: newEffects });
                   }} className="w-full accent-indigo-500" />
                 </div>
                 <div className="flex flex-col space-y-1">
                   <label className="text-xs text-zinc-500 flex justify-between">Feedback <span>{Math.round(effect.feedback * 100)}%</span></label>
                   <input type="range" min="0" max="0.9" step="0.01" value={effect.feedback} onChange={(e) => {
                     const newEffects = [...effects];
                     (newEffects[idx] as any).feedback = parseFloat(e.target.value);
                     updateTrack(selectedTrack.id, { effects: newEffects });
                   }} className="w-full accent-indigo-500" />
                 </div>
               </>
             )}
             {/* TODO: Add EQ and Comp UI */}
             {effect.type === 'eq' && <div className="text-xs text-zinc-500">EQ configuration coming soon</div>}
             {effect.type === 'compressor' && <div className="text-xs text-zinc-500">Compressor configuration coming soon</div>}
          </div>
        </div>
      ))}
      <div className="w-64 flex-shrink-0 border border-dashed border-zinc-700 rounded flex items-center justify-center cursor-pointer hover:bg-zinc-900 transition-colors"
           onClick={() => {
             const newEffects = [...effects, {
               id: Date.now().toString(),
               type: 'reverb',
               enabled: true,
               roomSize: 0.5,
               damping: 0.5,
               wet: 0.3,
               dry: 1.0
             } as any];
             updateTrack(selectedTrack.id, { effects: newEffects });
           }}>
         <span className="text-zinc-500 text-sm font-semibold">+ Add Reverb</span>
      </div>
      <div className="w-64 flex-shrink-0 border border-dashed border-zinc-700 rounded flex items-center justify-center cursor-pointer hover:bg-zinc-900 transition-colors"
           onClick={() => {
             const newEffects = [...effects, {
               id: Date.now().toString(),
               type: 'delay',
               enabled: true,
               time: 0.3,
               feedback: 0.4,
               wet: 0.3,
               dry: 1.0
             } as any];
             updateTrack(selectedTrack.id, { effects: newEffects });
           }}>
         <span className="text-zinc-500 text-sm font-semibold">+ Add Delay</span>
      </div>
    </div>
  );
}
