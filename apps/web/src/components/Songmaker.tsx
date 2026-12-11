import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { SongGenerationOrchestrator } from '@sargam/ai-core';
import { SongBrief, LyricSection } from '@sargam/shared-types';
import { Sparkles, Edit2, Lock, Unlock, Play, X, ArrowRight, Activity, Check } from 'lucide-react';

export function Songmaker({ onClose }: { onClose: () => void }) {
  const [prompt, setPrompt] = useState('Create an emotional Punjabi pop song about missing someone, male vocal, huge chorus.');
  
  const [step, setStep] = useState<'prompt' | 'brief' | 'lyrics' | 'audio'>('prompt');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [brief, setBrief] = useState<SongBrief | null>(null);
  const [lyrics, setLyrics] = useState<LyricSection[]>([]);
  
  const { loadProject } = useStore();
  const orchestrator = new SongGenerationOrchestrator();

  const handleGenerateBrief = async () => {
     setLoading(true); setError('');
     try {
        const b = await orchestrator.generateBrief(prompt);
        setBrief(b);
        setStep('brief');
     } catch (e: any) {
        setError(e.message || String(e));
     } finally {
        setLoading(false);
     }
  };

  const handleGenerateLyrics = async () => {
     setLoading(true); setError('');
     try {
        const l = await orchestrator.generateLyrics(prompt, lyrics);
        setLyrics(l);
        setStep('lyrics');
     } catch (e: any) {
        setError(e.message || String(e));
     } finally {
        setLoading(false);
     }
  };

  const toggleLock = (idx: number) => {
     const newL = [...lyrics];
     newL[idx].isLocked = !newL[idx].isLocked;
     setLyrics(newL);
  };

  const handleTextChange = (idx: number, text: string) => {
     const newL = [...lyrics];
     newL[idx].text = text;
     setLyrics(newL);
  };

  const handleGenerateAudio = async () => {
     if (!brief) return;
     setLoading(true); setError(''); setStep('audio');
     try {
        const p = await orchestrator.generateAudio(brief, lyrics);
        loadProject(p);
        onClose(); // Close the modal
     } catch (e: any) {
        setError(e.message || String(e));
        setStep('lyrics');
     } finally {
        setLoading(false);
     }
  };

  return (
    <div className="absolute inset-0 bg-zinc-950/90 z-50 flex flex-col p-8 overflow-y-auto">
      <div className="flex justify-between items-center mb-8">
         <h1 className="text-3xl font-bold text-white flex items-center"><Sparkles className="mr-3 text-indigo-400" /> SARGAM SONGMAKER</h1>
         <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={32} /></button>
      </div>

      <div className="max-w-4xl mx-auto w-full space-y-8">
         
         {/* Step 1: Prompt */}
         <div className={`p-6 rounded-xl border ${step === 'prompt' ? 'bg-indigo-900/20 border-indigo-500/50' : 'bg-zinc-900 border-zinc-800'}`}>
            <h2 className="text-xl font-bold text-white mb-4">What do you want to create?</h2>
            <textarea 
               value={prompt} onChange={e => setPrompt(e.target.value)} disabled={loading}
               className="w-full h-32 bg-zinc-950 border border-zinc-700 rounded-lg p-4 text-white text-lg focus:border-indigo-500 outline-none"
               placeholder="e.g. A dark cinematic Hindi song about chasing a dream..."
            />
            {step === 'prompt' && (
               <div className="flex justify-end mt-4">
                  <button onClick={handleGenerateBrief} disabled={loading || !prompt} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg flex items-center">
                     {loading ? <Activity className="animate-spin mr-2" /> : <ArrowRight className="mr-2" />} Continue to Brief
                  </button>
               </div>
            )}
         </div>

         {/* Step 2: Brief */}
         {brief && (step === 'brief' || step === 'lyrics' || step === 'audio') && (
            <div className={`p-6 rounded-xl border ${step === 'brief' ? 'bg-indigo-900/20 border-indigo-500/50' : 'bg-zinc-900 border-zinc-800'}`}>
               <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold text-white">Song Brief</h2>
                  {step !== 'brief' && <button onClick={() => setStep('brief')} className="text-xs text-indigo-400 flex items-center"><Edit2 size={12} className="mr-1"/> Edit</button>}
               </div>
               
               <div className="grid grid-cols-3 gap-4">
                  <div className="bg-zinc-950 p-3 rounded-lg"><div className="text-xs text-zinc-500 uppercase">Genre</div><div className="text-zinc-200 font-medium">{brief.genre}</div></div>
                  <div className="bg-zinc-950 p-3 rounded-lg"><div className="text-xs text-zinc-500 uppercase">Mood</div><div className="text-zinc-200 font-medium">{brief.mood}</div></div>
                  <div className="bg-zinc-950 p-3 rounded-lg"><div className="text-xs text-zinc-500 uppercase">Tempo</div><div className="text-zinc-200 font-medium">{brief.tempo} BPM</div></div>
                  <div className="bg-zinc-950 p-3 rounded-lg"><div className="text-xs text-zinc-500 uppercase">Key</div><div className="text-zinc-200 font-medium">{brief.key}</div></div>
                  <div className="bg-zinc-950 p-3 rounded-lg"><div className="text-xs text-zinc-500 uppercase">Language</div><div className="text-zinc-200 font-medium">{brief.language}</div></div>
                  <div className="bg-zinc-950 p-3 rounded-lg"><div className="text-xs text-zinc-500 uppercase">Vocal</div><div className="text-zinc-200 font-medium">{brief.vocalDirection}</div></div>
               </div>

               {step === 'brief' && (
                  <div className="flex justify-end mt-6 space-x-4">
                     <button onClick={handleGenerateBrief} disabled={loading} className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-lg flex items-center">
                        {loading ? <Activity className="animate-spin mr-2" /> : <Sparkles className="mr-2" />} Regenerate Brief
                     </button>
                     <button onClick={handleGenerateLyrics} disabled={loading} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg flex items-center">
                        {loading ? <Activity className="animate-spin mr-2" /> : <ArrowRight className="mr-2" />} Write Lyrics
                     </button>
                  </div>
               )}
            </div>
         )}

         {/* Step 3: Lyrics */}
         {lyrics.length > 0 && (step === 'lyrics' || step === 'audio') && (
            <div className={`p-6 rounded-xl border ${step === 'lyrics' ? 'bg-indigo-900/20 border-indigo-500/50' : 'bg-zinc-900 border-zinc-800'}`}>
               <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-white">Lyrics & Structure</h2>
                  {step !== 'lyrics' && <button onClick={() => setStep('lyrics')} className="text-xs text-indigo-400 flex items-center"><Edit2 size={12} className="mr-1"/> Edit</button>}
               </div>

               <div className="space-y-4">
                  {lyrics.map((sec, idx) => (
                     <div key={idx} className={`bg-zinc-950 p-4 rounded-lg border ${sec.isLocked ? 'border-zinc-600' : 'border-zinc-800'}`}>
                        <div className="flex justify-between items-center mb-2">
                           <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">{sec.type}</span>
                           {step === 'lyrics' && (
                              <button onClick={() => toggleLock(idx)} className={`flex items-center text-xs px-2 py-1 rounded ${sec.isLocked ? 'bg-zinc-700 text-white' : 'bg-zinc-900 text-zinc-400 hover:text-white'}`}>
                                 {sec.isLocked ? <Lock size={12} className="mr-1" /> : <Unlock size={12} className="mr-1" />}
                                 {sec.isLocked ? 'Locked' : 'Lock'}
                              </button>
                           )}
                        </div>
                        <textarea 
                           className="w-full bg-transparent text-zinc-300 outline-none resize-none overflow-hidden min-h-[60px]"
                           value={sec.text}
                           onChange={e => handleTextChange(idx, e.target.value)}
                           disabled={step !== 'lyrics' || sec.isLocked}
                        />
                     </div>
                  ))}
               </div>

               {step === 'lyrics' && (
                  <div className="flex justify-end mt-6 space-x-4">
                     <button onClick={handleGenerateLyrics} disabled={loading} className="px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold rounded-lg flex items-center">
                        {loading ? <Activity className="animate-spin mr-2" /> : <Sparkles className="mr-2" />} Regenerate Unlocked Sections
                     </button>
                     <button onClick={handleGenerateAudio} disabled={loading} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg flex items-center">
                        {loading ? <Activity className="animate-spin mr-2" /> : <Play className="mr-2" />} Generate Full Song
                     </button>
                  </div>
               )}
            </div>
         )}

         {/* Audio Generation State */}
         {step === 'audio' && (
            <div className="p-8 rounded-xl border border-indigo-500/50 bg-indigo-900/20 text-center space-y-6">
               <Activity className="mx-auto text-indigo-400 animate-pulse" size={48} />
               <h2 className="text-2xl font-bold text-white">Generating Audio...</h2>
               <div className="text-zinc-400 space-y-2 text-sm text-left max-w-sm mx-auto bg-zinc-950 p-4 rounded-lg">
                  <div className="flex items-center text-green-400"><Check size={14} className="mr-2"/> Brief Completed</div>
                  <div className="flex items-center text-green-400"><Check size={14} className="mr-2"/> Lyrics Completed</div>
                  <div className="flex items-center text-indigo-400 animate-pulse"><Activity size={14} className="mr-2"/> Generating Vocals & Instruments</div>
                  <div className="flex items-center text-zinc-600"><Activity size={14} className="mr-2"/> Rendering Stems</div>
               </div>
            </div>
         )}

         {error && <div className="p-4 bg-red-900/50 border border-red-500 text-red-200 rounded-lg">{error}</div>}

      </div>
    </div>
  );
}
