import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { IntelligenceEngine, engine } from '@sargam/audio-core';
import { ProducerClient } from '@sargam/ai-core';
import { Sparkles, Check, X, Undo, Send, Activity, Info, ShieldAlert } from 'lucide-react';

export function AIProducerPanel({ onClose }: { onClose: () => void }) {
  const { project, saveState, createSnapshot, restoreSnapshot } = useStore();
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  
  const [chatPrompt, setChatPrompt] = useState('');
  const [plan, setPlan] = useState<any>(null);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (project) {
       setStatus('Extracting mathematical project features...');
       const intEngine = new IntelligenceEngine(engine);
       setTimeout(() => {
          const res = intEngine.analyzeProject(project);
          setAnalysis(res);
          setStatus('');
       }, 50);
    }
  }, [project]);

  useEffect(() => {
     if (analysis && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;
        const w = canvasRef.current.width;
        const h = canvasRef.current.height;
        ctx.clearRect(0,0,w,h);
        
        // Draw energy curve
        const curve = analysis.energyCurve;
        if (curve && curve.length > 0) {
           ctx.beginPath();
           ctx.strokeStyle = '#4ade80';
           ctx.lineWidth = 3;
           ctx.lineJoin = 'round';
           
           const step = w / (curve.length - 1);
           for (let i = 0; i < curve.length; i++) {
              const x = i * step;
              const y = h - (curve[i] / 100) * h;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
           }
           ctx.stroke();
           
           ctx.lineTo(w, h);
           ctx.lineTo(0, h);
           const grad = ctx.createLinearGradient(0,0,0,h);
           grad.addColorStop(0, 'rgba(74, 222, 128, 0.4)');
           grad.addColorStop(1, 'rgba(74, 222, 128, 0)');
           ctx.fillStyle = grad;
           ctx.fill();
        }
     }
  }, [analysis]);

  const handleChatSubmit = async () => {
     if (!chatPrompt || !analysis || !project) return;
     setLoading(true);
     setPlan(null);
     
     // Build Context
     const context = {
        tempo: analysis.tempo,
        duration: analysis.durationSeconds,
        sections: analysis.sections,
        maskingIssues: analysis.maskingIssues,
        tracks: project.tracks.map(t => ({ id: t.id, name: t.name, volume: t.volume, pan: t.pan, isMuted: t.muted }))
     };

     try {
        const result = await ProducerClient.chatWithProducer(chatPrompt, context);
        setPlan(result);
     } catch (e: any) {
        alert("Producer AI Error: " + (e.message || String(e)));
     } finally {
        setLoading(false);
     }
  };

  const handlePreview = () => {
     if (!plan || !project) return;
     createSnapshot('Before AI Preview');
     
     const newProject = JSON.parse(JSON.stringify(project));
     
     for (const action of plan.actions) {
        const track = newProject.tracks.find((t: any) => t.id === action.trackId);
        if (!track) continue;
        
        if (action.type === 'change_gain') {
           track.volume = Math.max(0, Math.min(2, action.value || track.volume));
        } else if (action.type === 'change_pan') {
           track.pan = Math.max(-1, Math.min(1, action.value || track.pan));
        } else if (action.type === 'mute_track') {
           track.muted = true;
        } else if (action.type === 'add_harmony' || action.type === 'add_double') {
           // We just create an empty track as a stub for this preview
           newProject.tracks.push({
              id: crypto.randomUUID(),
              name: 'AI ' + action.type + ' (Stub)',
              type: 'audio',
              volume: 1, pan: 0, muted: false, solo: false, armed: false, effects: [], clips: []
           });
        }
     }
     
     saveState(newProject);
     setStatus('Preview active. Listen to the changes.');
  };

  const handleApply = () => {
     setPlan(null);
     setStatus('Changes permanently applied (Undo still available).');
  };

  const handleReject = () => {
     restoreSnapshot();
     setPlan(null);
     setStatus('');
  };

  return (
    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl z-50 flex flex-col max-h-[85vh]">
      <div className="flex justify-between items-center p-6 border-b border-zinc-800">
         <h2 className="text-2xl font-bold flex items-center text-white"><Sparkles className="mr-3 text-indigo-400" /> SARGAM AI Music Producer</h2>
         <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={24} /></button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
         {/* Analysis Dashboard */}
         <div className="grid grid-cols-2 gap-6">
            <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl flex flex-col">
               <div className="flex items-center text-zinc-300 font-semibold mb-3">
                  <Activity size={16} className="mr-2 text-green-400" /> Energy Curve
               </div>
               <canvas ref={canvasRef} width={300} height={100} className="w-full h-24 rounded bg-zinc-900" />
            </div>

            <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl">
               <div className="flex items-center text-zinc-300 font-semibold mb-3">
                  <Info size={16} className="mr-2 text-blue-400" /> Song Health
               </div>
               <div className="space-y-2 text-sm text-zinc-400">
                  <div className="flex justify-between"><span>Structure:</span> <span className="text-zinc-200">{analysis?.sections?.length || 0} sections</span></div>
                  <div className="flex justify-between"><span>Masking Issues:</span> <span className={analysis?.maskingIssues?.length > 0 ? 'text-yellow-400' : 'text-green-400'}>{analysis?.maskingIssues?.length || 'None detected'}</span></div>
               </div>
            </div>
         </div>

         {/* Chat Interface */}
         <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-xl">
            <label className="text-sm font-semibold text-zinc-300 mb-2 block">Ask SARGAM Producer...</label>
            <div className="flex space-x-3">
               <input 
                  type="text" 
                  value={chatPrompt}
                  onChange={e => setChatPrompt(e.target.value)}
                  placeholder="e.g. 'The vocals are too quiet' or 'Add a harmony to the chorus'"
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-zinc-200 focus:border-indigo-500 outline-none"
                  onKeyDown={e => e.key === 'Enter' && handleChatSubmit()}
               />
               <button onClick={handleChatSubmit} disabled={loading || !chatPrompt} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 rounded-lg flex items-center justify-center disabled:opacity-50">
                  {loading ? <Sparkles className="animate-spin" size={18} /> : <Send size={18} />}
               </button>
            </div>
         </div>

         {/* Plan View */}
         {plan && (
            <div className="bg-indigo-900/20 border border-indigo-500/30 p-5 rounded-xl space-y-4">
               <div className="flex items-start">
                  <ShieldAlert size={20} className="text-indigo-400 mr-3 mt-0.5" />
                  <div>
                     <h3 className="text-indigo-300 font-semibold mb-1">Proposed Action Plan (Confidence: {Math.round(plan.confidence * 100)}%)</h3>
                     <p className="text-zinc-300 text-sm leading-relaxed">{plan.explanation}</p>
                  </div>
               </div>
               
               <div className="bg-zinc-950 rounded-lg p-3 space-y-2">
                  {plan.actions.map((act: any, i: number) => (
                     <div key={i} className="flex justify-between text-sm border-b border-zinc-800 pb-2 last:border-0 last:pb-0">
                        <span className="text-zinc-300 font-mono">{act.type.toUpperCase()}</span>
                        <span className="text-zinc-400 text-right w-2/3 truncate">{act.reason}</span>
                     </div>
                  ))}
               </div>

               <div className="flex justify-end space-x-3 pt-2">
                  {status.includes('Preview') ? (
                     <>
                        <button onClick={handleReject} className="px-4 py-2 bg-red-600/20 text-red-400 hover:bg-red-600/30 rounded flex items-center"><X size={16} className="mr-1" /> Reject</button>
                        <button onClick={handleApply} className="px-4 py-2 bg-green-600 text-white hover:bg-green-500 rounded flex items-center"><Check size={16} className="mr-1" /> Apply</button>
                     </>
                  ) : (
                     <button onClick={handlePreview} className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-500 rounded flex items-center">Preview Changes</button>
                  )}
               </div>
            </div>
         )}
         
         {status && !plan && (
            <div className="text-center text-sm text-zinc-400 flex items-center justify-center">
               {status.includes('Undo') ? <Undo size={14} className="mr-2" /> : <Activity size={14} className="mr-2 animate-pulse" />}
               {status}
            </div>
         )}
         {status && plan && status.includes('Preview') && (
            <div className="text-center text-sm text-indigo-400 font-semibold animate-pulse">
               {status}
            </div>
         )}
      </div>
    </div>
  );
}
