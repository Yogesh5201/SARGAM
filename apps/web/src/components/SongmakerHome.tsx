import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { MusicGenerationEngine } from '@sargam/ai-core';
import { Music, Play, Pause, Library, Sparkles, Activity, Heart, ArrowRight, Check } from 'lucide-react';
import { GenerationJob } from '@sargam/shared-types';

const engine = new MusicGenerationEngine();

export function SongmakerHome() {
  const { setAppMode, loadProject, generations, addGeneration, updateGeneration } = useStore();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [activePlayId, setActivePlayId] = useState<string | null>(null);

  useEffect(() => {
     const h = (e: any) => { updateGeneration(e.detail); };
     window.addEventListener('JOB_UPDATE', h);
     return () => window.removeEventListener('JOB_UPDATE', h);
  }, []);

  const handleGenerate = async () => {
     if (!prompt) return;
     setLoading(true);
     try {
        const bp = await engine.createBlueprint(prompt);
        const job = engine.submitJob('proj_new', bp, 'FullSong');
        addGeneration(job);
     } catch(e) {
        console.error(e);
     } finally {
        setLoading(false);
        setPrompt('');
     }
  };

  const handleOpenStudio = (job: GenerationJob) => {
     if (job.resultProject) {
        loadProject(job.resultProject);
        setAppMode('studio');
     }
  };

  const activeJob = generations.find(g => g.id === activePlayId);

  return (
    <div className="flex-1 flex flex-col h-screen bg-zinc-950 overflow-hidden text-zinc-100">
      
      {/* Top Nav */}
      <div className="h-16 border-b border-zinc-800 flex items-center justify-between px-8 bg-zinc-950/80 backdrop-blur sticky top-0 z-10">
         <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
               <Music size={16} className="text-white" />
            </div>
            <span className="font-black text-xl tracking-tight text-white">SARGAM</span>
         </div>
         <div className="flex items-center space-x-6">
            <button className="text-sm font-bold text-zinc-400 hover:text-white transition-colors">Library</button>
            <button className="text-sm font-bold text-zinc-400 hover:text-white transition-colors">Projects</button>
            <button onClick={() => setAppMode('studio')} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-bold rounded-full transition-colors">
               Go to Studio
            </button>
         </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
         {/* Main Content */}
         <div className="flex-1 overflow-y-auto px-8 py-12">
            
            {/* Prompt Input */}
            <div className="max-w-3xl mx-auto mb-16">
               <h1 className="text-4xl font-black mb-8 text-center bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-500">
                  What do you want to create?
               </h1>
               
               <div className="relative group shadow-2xl">
                  <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                  <div className="relative bg-zinc-900 border border-zinc-800 rounded-2xl p-2 flex items-end">
                     <textarea 
                        className="w-full bg-transparent p-4 text-lg text-white placeholder-zinc-500 resize-none outline-none min-h-[120px]"
                        placeholder="Describe your song (e.g. 'A cinematic pop ballad about space travel with a huge drop')"
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                     />
                     <button 
                        onClick={handleGenerate}
                        disabled={loading || !prompt}
                        className="absolute bottom-4 right-4 px-6 py-3 bg-white hover:bg-indigo-50 text-indigo-900 font-bold rounded-xl flex items-center shadow-lg transition-all disabled:opacity-50"
                     >
                        {loading ? <Activity className="animate-spin mr-2" size={18}/> : <Sparkles className="mr-2" size={18}/>}
                        Create
                     </button>
                  </div>
               </div>
            </div>

            {/* Library Grid */}
            <div className="max-w-6xl mx-auto">
               <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold flex items-center">
                     <Library size={20} className="mr-2 text-indigo-400" />
                     Recent Generations
                  </h2>
               </div>
               
               {generations.length === 0 ? (
                  <div className="py-24 text-center text-zinc-500">
                     No songs created yet. Enter a prompt above to start!
                  </div>
               ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-32">
                     {generations.map(job => (
                        <div key={job.id} className="bg-zinc-900 border border-zinc-800 hover:border-indigo-500/50 rounded-xl p-5 group transition-all">
                           <div className="flex justify-between items-start mb-4">
                              <div className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center relative overflow-hidden group/play cursor-pointer" onClick={() => setActivePlayId(job.id)}>
                                 {job.status === 'Complete' ? (
                                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/play:opacity-100 transition-opacity">
                                       {activePlayId === job.id ? <Pause size={20} className="text-white"/> : <Play size={20} className="text-white translate-x-0.5"/>}
                                    </div>
                                 ) : (
                                    <Activity size={20} className="text-indigo-400 animate-spin" />
                                 )}
                              </div>
                              <button className="text-zinc-600 hover:text-white"><Heart size={16}/></button>
                           </div>
                           
                           <h3 className="font-bold text-white mb-1 truncate">{job.inputBlueprint.theme || 'Untitled Idea'}</h3>
                           <p className="text-xs text-zinc-400 mb-4 line-clamp-2">{job.inputBlueprint.genre} • {job.inputBlueprint.mood}</p>
                           
                           <div className="flex items-center justify-between mt-auto">
                              <div className="text-[10px] font-bold uppercase text-zinc-500 flex items-center">
                                 {job.status === 'Complete' ? <span className="text-green-400 flex items-center"><Check size={12} className="mr-1"/> Ready</span> : <span>{job.status} {job.progress}%</span>}
                              </div>
                              <button 
                                 disabled={job.status !== 'Complete'}
                                 onClick={() => handleOpenStudio(job)}
                                 className="px-3 py-1.5 bg-zinc-800 hover:bg-indigo-600 text-white text-xs font-bold rounded-lg transition-colors disabled:opacity-50 flex items-center"
                              >
                                 Open in Studio <ArrowRight size={12} className="ml-1" />
                              </button>
                           </div>
                        </div>
                     ))}
                  </div>
               )}
            </div>

         </div>
      </div>

      {/* Persistent Player */}
      {activePlayId && activeJob && (
         <div className="h-20 bg-zinc-900 border-t border-zinc-800 flex items-center px-6 absolute bottom-0 inset-x-0 z-50">
            <div className="flex items-center space-x-4 w-1/3">
               <div className="w-12 h-12 bg-zinc-800 rounded flex items-center justify-center">
                  <Music size={20} className="text-indigo-400" />
               </div>
               <div>
                  <div className="font-bold text-sm text-white">{activeJob.inputBlueprint.theme}</div>
                  <div className="text-xs text-zinc-400">{activeJob.inputBlueprint.genre}</div>
               </div>
            </div>
            
            <div className="flex-1 flex flex-col items-center justify-center">
               <div className="flex items-center space-x-6 mb-2">
                  <button className="text-zinc-400 hover:text-white"><Play size={24}/></button>
               </div>
               <div className="w-full max-w-md h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                  <div className="w-1/3 h-full bg-indigo-500 rounded-full"></div>
               </div>
            </div>
            
            <div className="w-1/3 flex justify-end">
               <button onClick={() => handleOpenStudio(activeJob)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold rounded-lg shadow-lg">
                  Open in Studio
               </button>
            </div>
         </div>
      )}

    </div>
  );
}
