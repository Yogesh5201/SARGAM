import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { ArrangementEngine } from '@sargam/ai-core';
import { Layers, Activity, ArrowRight, Check } from 'lucide-react';
import { ArrangementPlan } from '@sargam/shared-types';

export function ArrangementPanel({ onClose }: { onClose: () => void }) {
  const { project, loadProject } = useStore();
  const [command, setCommand] = useState('Strip down the second verse and add a drum fill before the chorus');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<ArrangementPlan | null>(null);
  
  const engine = new ArrangementEngine();

  const handleAnalyze = async () => {
     if (!project) return;
     setLoading(true);
     try {
        const p = await engine.buildPlan(command, project);
        setPlan(p);
     } catch (e) {
        console.error(e);
     } finally {
        setLoading(false);
     }
  };

  const handleExecute = async () => {
     if (!project || !plan) return;
     setLoading(true);
     try {
        const newProj = await engine.executePlan(project, plan);
        loadProject(newProj);
        setPlan(null);
        setCommand('');
     } catch (e) {
        console.error(e);
     } finally {
        setLoading(false);
     }
  };

  if (!project) return null;

  return (
    <div className="absolute inset-x-0 bottom-0 h-96 bg-zinc-950 border-t border-zinc-800 z-30 flex flex-col shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
      <div className="h-10 border-b border-zinc-800 flex items-center justify-between px-4">
         <div className="flex items-center text-sm font-bold text-indigo-400">
            <Layers size={16} className="mr-2" />
            AI ARRANGER
         </div>
         <button onClick={onClose} className="text-zinc-500 hover:text-white">Close</button>
      </div>

      <div className="flex-1 flex overflow-hidden">
         {/* Left: Heatmap & Energy */}
         <div className="flex-1 p-6 flex flex-col space-y-8 overflow-y-auto">
            
            <div>
               <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4">Energy Curve</h3>
               <div className="h-24 flex items-end space-x-2">
                  {/* Mock Energy Bars */}
                  {[20, 30, 40, 80, 50, 90, 30].map((v, i) => (
                     <div key={i} className="flex-1 bg-indigo-500/20 hover:bg-indigo-500/40 rounded-t transition-all group relative" style={{ height: v + '%' }}>
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-zinc-500 opacity-0 group-hover:opacity-100">{v}%</div>
                     </div>
                  ))}
               </div>
               <div className="flex justify-between mt-2 text-[10px] text-zinc-500 uppercase font-bold">
                  <span>Intro</span>
                  <span>Verse 1</span>
                  <span>Pre</span>
                  <span>Chorus</span>
                  <span>Verse 2</span>
                  <span>Final Chorus</span>
                  <span>Outro</span>
               </div>
            </div>

            <div>
               <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4">Arrangement Heatmap (Roles)</h3>
               <div className="grid grid-cols-7 gap-1">
                  {/* Mock Heatmap Grid (Roles x Sections) */}
                  {['Lead', 'Bass', 'Drums', 'Pad', 'Vocal'].map(role => (
                     <React.Fragment key={role}>
                        <div className="col-span-7 text-[10px] font-bold text-zinc-400 mt-2">{role}</div>
                        {[20, 40, 50, 90, 40, 100, 20].map((v, i) => (
                           <div key={i} className="h-6 rounded" style={{ backgroundColor: 'rgba(99, 102, 241, ' + (v / 100) + ')' }}></div>
                        ))}
                     </React.Fragment>
                  ))}
               </div>
            </div>
         </div>

         {/* Right: AI Plan */}
         <div className="w-96 bg-zinc-900 border-l border-zinc-800 p-6 flex flex-col">
            <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4">Arrangement Intent</h3>
            <textarea 
               className="w-full h-24 bg-zinc-950 border border-zinc-800 rounded p-3 text-sm text-zinc-300 resize-none outline-none focus:border-indigo-500 mb-4"
               value={command}
               onChange={e => setCommand(e.target.value)}
            />
            <button onClick={handleAnalyze} disabled={loading || !command} className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded flex items-center justify-center">
               {loading && !plan ? <Activity size={14} className="animate-spin mr-2" /> : <ArrowRight size={14} className="mr-2" />}
               Analyze Structure
            </button>

            {plan && (
               <div className="mt-6 flex-1 overflow-y-auto">
                  <div className="p-3 bg-indigo-900/20 border border-indigo-500/30 rounded-lg space-y-4">
                     <div className="text-sm text-indigo-100">{plan.summary}</div>
                     
                     <div className="space-y-2">
                        <div className="text-xs font-bold text-indigo-400 uppercase">Proposed Actions</div>
                        {plan.actions.map((act, i) => (
                           <div key={i} className="text-xs text-zinc-300 flex items-start">
                              <span className="text-indigo-400 mr-2 mt-0.5">�</span>
                              <span>[{act.sectionId}] {act.description}</span>
                           </div>
                        ))}
                     </div>

                     <button onClick={handleExecute} disabled={loading} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded flex items-center justify-center mt-4">
                        {loading ? <Activity size={14} className="animate-spin mr-2" /> : <Check size={14} className="mr-2" />}
                        Apply Arrangement
                     </button>
                  </div>
               </div>
            )}
         </div>
      </div>
    </div>
  );
}
