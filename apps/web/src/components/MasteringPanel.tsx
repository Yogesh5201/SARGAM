import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { MasteringEngine } from '@sargam/audio-core';
import { Activity, Disc, Settings2, Sliders, AlertTriangle, ArrowRight, Play, Pause, Stethoscope } from 'lucide-react';
import { MixAnalysisReport, MasteringTarget, MixSuggestion } from '@sargam/shared-types';

const engine = new MasteringEngine();

export function MasteringPanel({ onClose }: { onClose: () => void }) {
  const { project, updateTrackVolume } = useStore();
  const [report, setReport] = useState<MixAnalysisReport | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  
  const [target, setTarget] = useState<MasteringTarget>('Streaming');
  const [bypassed, setBypassed] = useState(true);
  
  const [doctorQuestion, setDoctorQuestion] = useState('Why does my vocal sound buried?');
  const [doctorAsking, setDoctorAsking] = useState(false);
  const [doctorResponse, setDoctorResponse] = useState<{analysis: string, suggestions: MixSuggestion[]} | null>(null);

  const handleAnalyze = async () => {
     if (!project) return;
     setAnalyzing(true);
     try {
        const rep = await engine.analyzeMix(project);
        setReport(rep);
     } catch (e) {
        console.error(e);
     } finally {
        setAnalyzing(false);
     }
  };

  const handleApplyMaster = () => {
     engine.applyTarget(target);
     setBypassed(false);
  };

  const handleAskDoctor = async () => {
     if (!project || !report) return;
     setDoctorAsking(true);
     try {
        const ctx = project.tracks.map(t => `${t.id}: ${t.name} (Vol: ${t.volume})`).join(', ');
        const repStr = JSON.stringify(report);
        const res = await fetch('http://localhost:8000/api/v1/mix-doctor/ask', {
           method: 'POST', headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ question: doctorQuestion, projectContext: ctx, mixReport: repStr })
        });
        const data = await res.json();
        setDoctorResponse(data);
     } catch (e) {
        console.error(e);
     } finally {
        setDoctorAsking(false);
     }
  };

  const applySuggestion = (s: MixSuggestion) => {
     if (s.parameter === 'volume') {
        const track = project?.tracks.find(t => t.id === s.trackId);
        if (track) {
           updateTrackVolume(track.id, Math.max(0, Math.min(1.5, track.volume + (s.adjustmentValue / 20))));
        }
     }
  };

  return (
    <div className="absolute right-0 top-12 bottom-0 w-[450px] bg-zinc-950 border-l border-zinc-800 z-30 flex flex-col shadow-2xl">
      <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-4">
         <div className="flex items-center text-sm font-bold text-amber-500">
            <Disc size={16} className="mr-2" />
            MASTERING & MIX ASSISTANT
         </div>
         <button onClick={onClose} className="text-zinc-500 hover:text-white">Close</button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
         
         {/* Mix Analysis Section */}
         <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
               <Activity size={14} className="mr-2"/> Mix Analysis
            </h3>
            
            {!report ? (
               <button onClick={handleAnalyze} disabled={analyzing} className="w-full py-3 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-lg text-sm text-white font-bold flex items-center justify-center">
                  {analyzing ? <Activity className="animate-spin mr-2" size={16}/> : <Play className="mr-2" size={16}/>}
                  Analyze Current Mix
               </button>
            ) : (
               <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                     <div className="bg-zinc-950 p-3 rounded">
                        <div className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Integrated LUFS</div>
                        <div className="text-xl font-bold text-white">{report.lufs} <span className="text-xs text-zinc-500 font-normal">dB</span></div>
                     </div>
                     <div className="bg-zinc-950 p-3 rounded">
                        <div className="text-[10px] text-zinc-500 font-bold uppercase mb-1">True Peak</div>
                        <div className={`text-xl font-bold ${report.truePeak > 0 ? 'text-red-500' : 'text-white'}`}>{report.truePeak} <span className="text-xs text-zinc-500 font-normal">dBTP</span></div>
                     </div>
                  </div>
                  
                  {report.warnings.length > 0 && (
                     <div className="bg-amber-900/20 border border-amber-500/50 rounded-lg p-3">
                        <div className="text-xs font-bold text-amber-500 flex items-center mb-2">
                           <AlertTriangle size={12} className="mr-1"/> Warnings
                        </div>
                        <ul className="text-xs text-amber-200/70 space-y-1">
                           {report.warnings.map((w, i) => <li key={i}>• {w}</li>)}
                        </ul>
                     </div>
                  )}
                  
                  <button onClick={handleAnalyze} className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-xs text-white rounded">Re-Analyze</button>
               </div>
            )}
         </div>

         {/* AI Mix Doctor */}
         {report && (
            <div>
               <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
                  <Stethoscope size={14} className="mr-2"/> AI Mix Doctor
               </h3>
               <div className="bg-indigo-900/10 border border-indigo-500/20 rounded-lg p-4">
                  <textarea 
                     className="w-full h-16 bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-zinc-300 resize-none outline-none focus:border-indigo-500 mb-2"
                     placeholder="e.g. Why is my vocal buried?"
                     value={doctorQuestion}
                     onChange={e => setDoctorQuestion(e.target.value)}
                  />
                  <button onClick={handleAskDoctor} disabled={doctorAsking || !doctorQuestion} className="w-full py-2 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 text-xs font-bold rounded flex items-center justify-center mb-4">
                     {doctorAsking ? <Activity className="animate-spin mr-2" size={14}/> : 'Ask Doctor'}
                  </button>

                  {doctorResponse && (
                     <div className="space-y-4 border-t border-zinc-800 pt-4">
                        <div className="text-xs text-indigo-200">{doctorResponse.analysis}</div>
                        {doctorResponse.suggestions.length > 0 && (
                           <div className="space-y-2">
                              {doctorResponse.suggestions.map((s, i) => (
                                 <div key={i} className="bg-zinc-950 p-2 rounded border border-zinc-800 flex justify-between items-center">
                                    <div>
                                       <div className="text-[10px] font-bold text-zinc-300">Track: {s.trackId}</div>
                                       <div className="text-[10px] text-zinc-500">{s.reason}</div>
                                    </div>
                                    <button onClick={() => applySuggestion(s)} className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 text-[10px] font-bold text-white rounded">Fix</button>
                                 </div>
                              ))}
                           </div>
                        )}
                     </div>
                  )}
               </div>
            </div>
         )}

         {/* Mastering Section */}
         <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
               <Settings2 size={14} className="mr-2"/> AI Mastering
            </h3>
            
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-4">
               <div>
                  <label className="text-[10px] font-bold text-zinc-500 uppercase mb-2 block">Target Profile</label>
                  <select 
                     className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-sm text-white outline-none"
                     value={target}
                     onChange={e => setTarget(e.target.value as MasteringTarget)}
                  >
                     <option value="Streaming">Streaming (-14 LUFS)</option>
                     <option value="Loud">Loud (-9 LUFS)</option>
                     <option value="Balanced">Balanced (-12 LUFS)</option>
                     <option value="Dynamic">Dynamic (Preserve Transients)</option>
                  </select>
               </div>

               <div className="flex space-x-2">
                  <button onClick={handleApplyMaster} className="flex-1 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded">
                     Apply Master
                  </button>
                  <button 
                     onClick={() => {
                        engine.setBypass(!bypassed);
                        setBypassed(!bypassed);
                     }}
                     className={`px-4 py-2 text-xs font-bold rounded ${bypassed ? 'bg-zinc-700 text-white' : 'bg-red-900/50 text-red-500'}`}
                  >
                     {bypassed ? 'Bypassed' : 'A/B Listen'}
                  </button>
               </div>
            </div>
         </div>

      </div>
    </div>
  );
}
