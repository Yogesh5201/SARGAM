import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { MusicGenerationEngine } from '@sargam/ai-core';
import { Sparkles, Activity, Check, X, Play } from 'lucide-react';
import { SongBlueprint, GenerationJob } from '@sargam/shared-types';

// Singleton for UI POC
const engine = new MusicGenerationEngine();

export function GenerationSidebar({ onClose }: { onClose: () => void }) {
  const { project, loadProject } = useStore();
  const [prompt, setPrompt] = useState('Epic orchestral climax with heavy percussion');
  const [loading, setLoading] = useState(false);
  const [blueprint, setBlueprint] = useState<SongBlueprint | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobState, setJobState] = useState<GenerationJob | null>(null);

  useEffect(() => {
     const h = (e: any) => {
        if (e.detail.id === activeJobId) {
           setJobState({ ...e.detail });
        }
     };
     window.addEventListener('JOB_UPDATE', h);
     return () => window.removeEventListener('JOB_UPDATE', h);
  }, [activeJobId]);

  const handleAnalyze = async () => {
     setLoading(true);
     try {
        const bp = await engine.createBlueprint(prompt);
        setBlueprint(bp);
     } catch (e) {
        console.error(e);
     } finally {
        setLoading(false);
     }
  };

  const handleGenerate = () => {
     if (!project || !blueprint) return;
     const job = engine.submitJob(project.id, blueprint, 'FullSong');
     setActiveJobId(job.id);
     setJobState(job);
  };

  const handleAccept = () => {
     if (jobState?.resultProject) {
        // Load the generated project (or merge it into current timeline in a real app)
        loadProject(jobState.resultProject);
        onClose();
     }
  };

  return (
    <div className="w-96 bg-zinc-950 border-l border-zinc-800 flex flex-col h-full z-30 absolute right-0 top-12 shadow-2xl">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
         <div className="flex items-center text-sm font-bold text-indigo-400">
            <Sparkles size={16} className="mr-2" />
            AI GENERATOR
         </div>
         <button onClick={onClose} className="text-zinc-500 hover:text-white"><X size={16}/></button>
      </div>

      <div className="p-4 flex-1 overflow-y-auto space-y-6">
         
         {!activeJobId && (
            <>
               <div>
                  <label className="text-xs font-bold text-zinc-500 uppercase block mb-2">Prompt</label>
                  <textarea 
                     className="w-full h-24 bg-zinc-900 border border-zinc-700 rounded p-2 text-sm text-zinc-300 resize-none outline-none focus:border-indigo-500"
                     value={prompt}
                     onChange={e => setPrompt(e.target.value)}
                  />
                  <button onClick={handleAnalyze} disabled={loading || !prompt} className="mt-2 w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded flex items-center justify-center">
                     {loading && !blueprint ? <Activity size={14} className="animate-spin mr-2" /> : null}
                     Analyze Intent
                  </button>
               </div>

               {blueprint && (
                  <div className="bg-indigo-900/20 border border-indigo-500/50 rounded-lg p-3">
                     <div className="text-xs font-bold text-indigo-400 mb-4 uppercase">Song Blueprint</div>
                     
                     <div className="space-y-2 mb-4">
                        <div className="text-xs text-zinc-300 flex justify-between"><span>Genre:</span> <span>{blueprint.genre}</span></div>
                        <div className="text-xs text-zinc-300 flex justify-between"><span>Mood:</span> <span>{blueprint.mood}</span></div>
                        <div className="text-xs text-zinc-300 flex justify-between"><span>BPM:</span> <span>{blueprint.bpm}</span></div>
                        <div className="text-xs text-zinc-300 flex justify-between"><span>Key:</span> <span>{blueprint.key}</span></div>
                     </div>

                     <div className="text-xs font-bold text-zinc-500 uppercase mb-2">Instrumentation</div>
                     <div className="flex flex-wrap gap-1 mb-4">
                        {blueprint.instrumentation.map((inst, i) => (
                           <div key={i} className="text-[10px] bg-zinc-800 text-zinc-300 px-2 py-1 rounded">{inst}</div>
                        ))}
                     </div>

                     <button onClick={handleGenerate} className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded flex items-center justify-center">
                        <Play size={14} className="mr-2" />
                        Generate Audio
                     </button>
                  </div>
               )}
            </>
         )}

         {activeJobId && jobState && (
            <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-4 flex flex-col items-center text-center space-y-4">
               
               <div className="w-16 h-16 rounded-full border-4 border-indigo-900 flex items-center justify-center relative">
                  {jobState.status !== 'Complete' && jobState.status !== 'Failed' && (
                     <div className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
                  )}
                  {jobState.status === 'Complete' ? <Check className="text-green-500" /> : <Activity className="text-indigo-400 animate-pulse" />}
               </div>
               
               <div>
                  <div className="text-sm font-bold text-white">{jobState.status}</div>
                  <div className="text-xs text-zinc-500 mt-1">{jobState.progress}%</div>
               </div>

               {jobState.status === 'Complete' && (
                  <div className="w-full space-y-2 mt-4">
                     <button className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold rounded flex items-center justify-center">
                        <Play size={14} className="mr-2" /> Preview Audio
                     </button>
                     <div className="flex space-x-2">
                        <button onClick={handleAccept} className="flex-1 py-2 bg-green-600 hover:bg-green-500 text-white text-xs font-bold rounded">Accept</button>
                        <button onClick={() => { setActiveJobId(null); setJobState(null); }} className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded">Reject</button>
                     </div>
                  </div>
               )}
               {jobState.status === 'Failed' && (
                  <div className="text-xs text-red-400 mt-2">{jobState.error}</div>
               )}
            </div>
         )}
      </div>
    </div>
  );
}
