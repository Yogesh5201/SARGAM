import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { PitchEngine } from '@sargam/audio-core';
import { PitchDataPoint } from '@sargam/shared-types';
import { Mic, ArrowLeft, Sliders, Waves } from 'lucide-react';

export function VocalStudio({ trackId, onClose }: { trackId: string, onClose: () => void }) {
  const { project } = useStore();
  const track = project?.tracks.find(t => t.id === trackId);
  
  const [tuneAmount, setTuneAmount] = useState(100);
  const [pitchData, setPitchData] = useState<PitchDataPoint[]>([]);

  useEffect(() => {
     // Mock extracting pitch for a 10 second clip
     const raw = PitchEngine.extractPitch(10);
     setPitchData(PitchEngine.applyTuning(raw, tuneAmount, 100));
  }, [tuneAmount]);

  if (!track) return null;

  return (
    <div className="absolute inset-0 bg-zinc-950 z-40 flex flex-col">
      {/* Header */}
      <div className="h-14 border-b border-zinc-800 bg-zinc-900 flex items-center px-4 justify-between">
         <div className="flex items-center text-white">
            <button onClick={onClose} className="mr-4 hover:text-indigo-400"><ArrowLeft size={20}/></button>
            <Mic className="text-indigo-400 mr-2" size={20}/>
            <h2 className="font-bold text-lg">Vocal Studio: {track.name}</h2>
         </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
         {/* Main Editor */}
         <div className="flex-1 flex flex-col relative bg-zinc-900 overflow-hidden">
            <div className="p-2 bg-zinc-950 border-b border-zinc-800 text-xs font-bold text-zinc-500 uppercase flex items-center"><Waves size={14} className="mr-2"/> Takes & Comping</div>
            <div className="h-48 border-b border-zinc-800 p-4 space-y-2 overflow-y-auto bg-zinc-900">
               {/* Mock Take Lanes */}
               <TakeLane name="Take 1" active={false} />
               <TakeLane name="Take 2" active={true} />
               <TakeLane name="Take 3" active={false} />
               <TakeLane name="Comp" active={false} isComp />
            </div>

            <div className="p-2 bg-zinc-950 border-b border-zinc-800 text-xs font-bold text-zinc-500 uppercase">Pitch Editor (Auto-Tune)</div>
            <div className="flex-1 relative overflow-hidden bg-zinc-950">
               <PitchEditorCanvas data={pitchData} />
            </div>
         </div>

         {/* Right Sidebar: Processing Chain */}
         <div className="w-80 bg-zinc-900 border-l border-zinc-800 p-6 overflow-y-auto flex flex-col space-y-6">
            <div className="flex items-center font-bold text-white mb-2"><Sliders size={16} className="mr-2"/> VOCAL CHAIN</div>
            
            <div className="space-y-4">
               <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase flex justify-between">Tune Amount <span>{tuneAmount}%</span></label>
                  <input type="range" min="0" max="100" value={tuneAmount} onChange={e => setTuneAmount(parseInt(e.target.value))} className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer mt-2" />
               </div>
               
               <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase">Compression</label>
                  <select className="w-full mt-2 bg-zinc-950 border border-zinc-700 rounded text-sm text-zinc-300 p-1">
                     <option>Gentle</option>
                     <option>Modern</option>
                     <option>Aggressive</option>
                  </select>
               </div>

               <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase flex justify-between">De-Esser <span>40%</span></label>
                  <input type="range" min="0" max="100" defaultValue="40" className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer mt-2" />
               </div>

               <div>
                  <label className="text-xs font-bold text-zinc-400 uppercase flex justify-between">Reverb Send <span>25%</span></label>
                  <input type="range" min="0" max="100" defaultValue="25" className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer mt-2" />
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}

function TakeLane({ name, active, isComp }: { name: string, active: boolean, isComp?: boolean }) {
   return (
      <div className={`h-10 rounded-lg flex items-center px-4 ${isComp ? 'bg-indigo-900/40 border border-indigo-500/50' : 'bg-zinc-800'}`}>
         <div className="w-24 text-xs font-bold text-zinc-300 truncate">{name}</div>
         <div className="flex-1 flex space-x-1 items-center h-full py-1">
            {/* Mock Waveform Block */}
            <div className={`h-full rounded-md flex-1 ${active ? 'bg-indigo-500/50' : 'bg-zinc-700/50'}`}></div>
            <div className={`h-full rounded-md flex-1 ${isComp ? 'bg-indigo-500/50' : 'bg-zinc-700/50'}`}></div>
         </div>
      </div>
   );
}

function PitchEditorCanvas({ data }: { data: PitchDataPoint[] }) {
   // A simple CSS/SVG visualization of the pitch curve
   if (!data.length) return null;
   
   return (
      <div className="absolute inset-0 p-8">
         {/* Background Grid */}
         <div className="absolute inset-0 flex flex-col justify-between opacity-10 pointer-events-none">
            {Array.from({length: 12}).map((_, i) => <div key={i} className="w-full h-px bg-white border-b border-white"></div>)}
         </div>
         <svg className="w-full h-full preserve-3d" preserveAspectRatio="none" viewBox="0 0 100 100">
            <polyline 
               fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5"
               points={data.map(d => `${(d.time / 10) * 100},${100 - ((d.frequency - 200) / 40) * 100}`).join(' ')}
            />
            <polyline 
               fill="none" stroke="#818cf8" strokeWidth="1"
               points={data.map(d => `${(d.time / 10) * 100},${100 - ((d.correctedFrequency - 200) / 40) * 100}`).join(' ')}
            />
         </svg>
      </div>
   );
}
