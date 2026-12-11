import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { RemixEngine } from '@sargam/ai-core';
import { Scissors, Activity, CornerUpLeft, ArrowRight, X } from 'lucide-react';

export function PrecisionGenerationPanel({ onClose }: { onClose: () => void }) {
  const { project, loadProject } = useStore();
  const [command, setCommand] = useState('Change the drums in the chorus to be more energetic');
  const [loading, setLoading] = useState(false);
  const [parsedReq, setParsedReq] = useState<any>(null);
  
  const engine = new RemixEngine();

  const handleParse = async () => {
     if (!project) return;
     setLoading(true);
     try {
        const req = await engine.parseCommand(command, 120); // mock duration
        setParsedReq(req);
     } catch (e) {
        console.error(e);
     } finally {
        setLoading(false);
     }
  };

  const handleExecute = async () => {
     if (!project || !parsedReq) return;
     setLoading(true);
     
     // Save snapshot before mutating
     // Phase 12/13 uses store state for snapshotting natively, but we can do a quick manual one for this POC if we had a dedicated snapshot array.
     // We will just directly update the project.

     try {
        const newProj = await engine.executeInpainting(project, parsedReq);
        loadProject(newProj);
        setParsedReq(null);
        setCommand('');
     } catch (e) {
        console.error(e);
     } finally {
        setLoading(false);
     }
  };

  if (!project) return null;

  return (
    <div className="w-80 bg-zinc-950 border-l border-zinc-800 flex flex-col h-full z-10 absolute right-0 top-12 shadow-2xl">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
         <div className="flex items-center text-sm font-bold text-indigo-400">
            <Scissors size={16} className="mr-2" />
            PRECISION AI
         </div>
         <button onClick={onClose} className="text-zinc-500 hover:text-white"><X size={16}/></button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-6">
         <div>
            <label className="text-xs font-bold text-zinc-500 uppercase block mb-2">Natural Command</label>
            <textarea 
               className="w-full h-24 bg-zinc-900 border border-zinc-700 rounded p-2 text-sm text-zinc-300 resize-none outline-none focus:border-indigo-500"
               value={command}
               onChange={e => setCommand(e.target.value)}
               placeholder="e.g. Regenerate only the bass..."
            />
            <button onClick={handleParse} disabled={loading || !command} className="mt-2 w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded flex items-center justify-center">
               {loading ? <Activity size={14} className="animate-spin mr-2" /> : <ArrowRight size={14} className="mr-2" />}
               Analyze Context
            </button>
         </div>

         {parsedReq && (
            <div className="bg-indigo-900/20 border border-indigo-500/50 rounded-lg p-3">
               <div className="text-xs font-bold text-indigo-400 mb-2">UNDERSTOOD INTENT</div>
               <div className="space-y-1 mb-4">
                  <div className="text-xs text-zinc-300 flex justify-between"><span>Scope:</span> <span>{parsedReq.region.scope}</span></div>
                  <div className="text-xs text-zinc-300 flex justify-between"><span>Start:</span> <span>{parsedReq.region.startTime}s</span></div>
                  <div className="text-xs text-zinc-300 flex justify-between"><span>End:</span> <span>{parsedReq.region.endTime}s</span></div>
               </div>

               <div className="text-xs font-bold text-indigo-400 mb-2">PRESERVATION MASK</div>
               <div className="grid grid-cols-2 gap-2 mb-4">
                  {Object.entries(parsedReq.mask).map(([k, v]: any) => (
                     <div key={k} className={`text-[10px] p-1 text-center rounded border ${v === 'LOCKED' ? 'border-zinc-700 text-zinc-500 bg-zinc-900' : 'border-green-500/50 text-green-400 bg-green-900/20'}`}>
                        {k.toUpperCase()}: {v}
                     </div>
                  ))}
               </div>

               <button onClick={handleExecute} disabled={loading} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded flex items-center justify-center">
                  {loading ? <Activity size={14} className="animate-spin mr-2" /> : <Scissors size={14} className="mr-2" />}
                  Execute Inpainting
               </button>
            </div>
         )}
      </div>
    </div>
  );
}
