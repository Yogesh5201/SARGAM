import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { IntelligenceEngine } from '@sargam/audio-core';
import { Brain, Activity, AlertTriangle, CheckCircle, ShieldAlert, HeartPulse, Search, Sparkles } from 'lucide-react';
import { SongAnalysisReport, ProjectHealthReport } from '@sargam/shared-types';

const engine = new IntelligenceEngine();

export function ProjectInsightsPanel({ onClose }: { onClose: () => void }) {
  const { project } = useStore();
  const [analysis, setAnalysis] = useState<SongAnalysisReport | null>(null);
  const [health, setHealth] = useState<ProjectHealthReport | null>(null);
  
  const [doctorQuestion, setDoctorQuestion] = useState('Why does my chorus not feel big?');
  const [doctorAsking, setDoctorAsking] = useState(false);
  const [doctorResponse, setDoctorResponse] = useState<{analysis: string, suggestions: any[]} | null>(null);

  useEffect(() => {
     if (project) {
        setAnalysis(engine.analyzeSong(project));
        setHealth(engine.analyzeHealth(project));
     }
  }, [project]);

  const handleAskDoctor = async () => {
     if (!project || !analysis) return;
     setDoctorAsking(true);
     try {
        const ctx = `Tracks: ${project.tracks.length}, Duration: ${analysis.totalDuration}s`;
        const repStr = JSON.stringify(analysis);
        const res = await fetch('http://localhost:8000/api/v1/song-doctor/ask', {
           method: 'POST', headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ question: doctorQuestion, projectContext: ctx, analysisReport: repStr })
        });
        const data = await res.json();
        setDoctorResponse(data);
     } catch (e) {
        console.error(e);
     } finally {
        setDoctorAsking(false);
     }
  };

  return (
    <div className="absolute right-0 top-12 bottom-0 w-[400px] bg-zinc-950 border-l border-zinc-800 z-30 flex flex-col shadow-2xl">
      <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-4">
         <div className="flex items-center text-sm font-bold text-fuchsia-500">
            <Brain size={16} className="mr-2" />
            PROJECT INSIGHTS
         </div>
         <button onClick={onClose} className="text-zinc-500 hover:text-white">Close</button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
         
         {/* Global Stats */}
         {analysis && (
            <div>
               <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
                  <Activity size={14} className="mr-2"/> Song Analysis
               </h3>
               
               <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-zinc-900 border border-zinc-800 rounded p-3 text-center">
                     <div className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Estimated BPM</div>
                     <div className="text-xl font-bold text-white">{analysis.estimatedBpm}</div>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 rounded p-3 text-center">
                     <div className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Estimated Key</div>
                     <div className="text-xl font-bold text-white">{analysis.estimatedKey}</div>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 rounded p-3 text-center">
                     <div className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Total Duration</div>
                     <div className="text-xl font-bold text-white">{analysis.totalDuration}s</div>
                  </div>
                  <div className="bg-zinc-900 border border-zinc-800 rounded p-3 text-center">
                     <div className="text-[10px] text-zinc-500 font-bold uppercase mb-1">Overall Energy</div>
                     <div className="text-xl font-bold text-white">{analysis.overallEnergy}%</div>
                  </div>
               </div>

               {analysis.smartWarnings.length > 0 && (
                  <div className="bg-fuchsia-900/20 border border-fuchsia-500/30 rounded-lg p-3">
                     <div className="text-xs font-bold text-fuchsia-400 flex items-center mb-2">
                        <AlertTriangle size={12} className="mr-1"/> Smart Warnings
                     </div>
                     <ul className="text-xs text-fuchsia-200/70 space-y-1">
                        {analysis.smartWarnings.map((w, i) => <li key={i}>• {w}</li>)}
                     </ul>
                  </div>
               )}
            </div>
         )}

         {/* Audio Health */}
         {health && (
            <div>
               <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
                  <HeartPulse size={14} className="mr-2"/> Audio Health
               </h3>
               
               <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 space-y-3 text-sm">
                  <div className="flex justify-between items-center">
                     <span className="text-zinc-400">Empty Tracks</span>
                     {health.emptyTracks.length > 0 ? <span className="text-amber-500 font-bold">{health.emptyTracks.length} Found</span> : <CheckCircle size={14} className="text-green-500"/>}
                  </div>
                  {health.emptyTracks.length > 0 && <div className="text-xs text-amber-500/70">{health.emptyTracks.join(', ')}</div>}

                  <div className="flex justify-between items-center border-t border-zinc-800 pt-3">
                     <span className="text-zinc-400">Overlapping Clips</span>
                     {health.overlappingClips.length > 0 ? <span className="text-amber-500 font-bold">{health.overlappingClips.length} Found</span> : <CheckCircle size={14} className="text-green-500"/>}
                  </div>
                  {health.overlappingClips.length > 0 && <div className="text-xs text-amber-500/70">Check timeline for conflicts.</div>}
               </div>
            </div>
         )}

         {/* AI Song Doctor */}
         <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
               <Sparkles size={14} className="mr-2"/> AI Song Doctor
            </h3>
            <div className="bg-fuchsia-900/10 border border-fuchsia-500/20 rounded-lg p-4">
               <textarea 
                  className="w-full h-16 bg-zinc-950 border border-zinc-800 rounded p-2 text-xs text-zinc-300 resize-none outline-none focus:border-fuchsia-500 mb-2"
                  placeholder="Ask about arrangement, pacing, or energy..."
                  value={doctorQuestion}
                  onChange={e => setDoctorQuestion(e.target.value)}
               />
               <button onClick={handleAskDoctor} disabled={doctorAsking || !doctorQuestion} className="w-full py-2 bg-fuchsia-600/20 hover:bg-fuchsia-600/40 text-fuchsia-400 text-xs font-bold rounded flex items-center justify-center mb-4 transition-colors">
                  {doctorAsking ? <Activity className="animate-spin mr-2" size={14}/> : 'Ask SARGAM'}
               </button>

               {doctorResponse && (
                  <div className="space-y-4 border-t border-zinc-800 pt-4">
                     <div className="text-xs text-fuchsia-200">{doctorResponse.analysis}</div>
                     {doctorResponse.suggestions.length > 0 && (
                        <div className="space-y-2">
                           {doctorResponse.suggestions.map((s, i) => (
                              <div key={i} className="bg-zinc-950 p-3 rounded border border-zinc-800">
                                 <div className="text-[10px] font-bold text-fuchsia-400 uppercase mb-1">{s.section} • {s.action}</div>
                                 <div className="text-xs text-zinc-400">{s.reason}</div>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
               )}
            </div>
         </div>

      </div>
    </div>
  );
}
