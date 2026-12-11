import React from 'react';
import { useStore } from '../store/useStore';
import { Track } from '@sargam/shared-types';
import { Sliders, Volume2, Mic, Settings } from 'lucide-react';

export function Mixer() {
  const { project, updateTrack } = useStore();
  
  if (!project) return null;

  return (
    <div className="flex-1 bg-zinc-950 p-6 flex flex-col h-full">
      <div className="flex items-center space-x-2 text-white font-bold mb-6 text-xl">
         <Sliders className="text-indigo-400" />
         <h2>SARGAM MIX CONSOLE</h2>
      </div>

      <div className="flex-1 flex overflow-x-auto space-x-4 pb-4">
         {project.tracks.map(track => (
            <ChannelStrip key={track.id} track={track} updateTrack={updateTrack} allTracks={project.tracks} />
         ))}
         {/* Master Fader */}
         <div className="w-48 bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col justify-end ml-10">
            <div className="text-center font-bold text-red-400 text-sm mb-2">MASTER</div>
            
            <div className="h-24 bg-zinc-950 border border-zinc-800 rounded mb-4 flex items-end overflow-hidden relative">
               <div className="absolute inset-0 flex items-end opacity-50 p-1">
                  <div className="flex-1 h-[20%] bg-green-500 mx-px"></div>
                  <div className="flex-1 h-[40%] bg-green-500 mx-px"></div>
                  <div className="flex-1 h-[70%] bg-yellow-500 mx-px"></div>
                  <div className="flex-1 h-[50%] bg-red-500 mx-px"></div>
               </div>
               <div className="absolute inset-0 flex items-center justify-center text-[10px] text-zinc-600 font-bold z-10 pointer-events-none">SPECTRUM</div>
            </div>

            <div className="flex-1 relative mx-auto w-8 bg-zinc-950 rounded-full border border-zinc-800 flex items-end">
               <div className="w-full bg-red-500 rounded-full" style={{ height: '80%' }} />
            </div>
            <div className="mt-4 text-center text-xs font-mono text-zinc-400">0.0 dB</div>
         </div>
      </div>
    </div>
  );
}

function ChannelStrip({ track, updateTrack, allTracks }: { track: Track, updateTrack: any, allTracks: Track[] }) {
   const handleGain = (e: any) => updateTrack(track.id, { volume: parseFloat(e.target.value) });
   const handlePan = (e: any) => updateTrack(track.id, { pan: parseFloat(e.target.value) });
   
   return (
      <div className="w-32 bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col shrink-0">
         <div className="text-center font-bold text-zinc-300 text-xs truncate mb-2" title={track.name}>{track.name}</div>
         <div className="text-center text-[10px] text-zinc-500 mb-4">{track.type.toUpperCase()}</div>
         
         <div className="mb-4">
            <label className="text-[10px] text-zinc-500 block mb-1">ROUTING</label>
            <select 
               className="w-full bg-zinc-950 border border-zinc-700 text-[10px] text-zinc-300 rounded"
               value={track.routingDestId || 'master'}
               onChange={e => updateTrack(track.id, { routingDestId: e.target.value })}
            >
               <option value="master">Master</option>
               {allTracks.filter(t => t.id !== track.id && (t.type === 'bus' || t.type === 'aux')).map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
               ))}
            </select>
         </div>

         <div className="mb-4">
            <label className="text-[10px] text-zinc-500 block mb-1 text-center">PAN</label>
            <input type="range" min="-1" max="1" step="0.01" value={track.pan} onChange={handlePan} className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer" />
            <div className="text-center text-[10px] text-zinc-400 mt-1">{Math.round(track.pan * 100)}</div>
         </div>

         <div className="flex-1 relative flex flex-col justify-end items-center mt-4">
            <input 
               type="range" 
               min="0" max="1.5" step="0.01" 
               value={track.volume} 
               onChange={handleGain} 
               className="w-full h-32 bg-zinc-800 rounded-lg appearance-none cursor-pointer [writing-mode:bt-lr] md:[appearance:slider-vertical]" 
               style={{ WebkitAppearance: 'slider-vertical' } as any}
            />
         </div>

         <div className="flex justify-between mt-4">
            <button onClick={() => updateTrack(track.id, { muted: !track.muted })} className={`flex-1 mr-1 py-1 rounded text-xs font-bold ${track.muted ? 'bg-orange-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}>M</button>
            <button onClick={() => updateTrack(track.id, { solo: !track.solo })} className={`flex-1 ml-1 py-1 rounded text-xs font-bold ${track.solo ? 'bg-yellow-400 text-black' : 'bg-zinc-800 text-zinc-400'}`}>S</button>
         </div>
      </div>
   );
}
