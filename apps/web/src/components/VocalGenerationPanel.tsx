import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { singingProviderRegistry, VocalDirectionClient } from '@sargam/ai-core';
import { HarmonyGenerator } from '@sargam/audio-core';
import { VocalProfile, VocalAsset, VocalDirectionParams } from '@sargam/shared-types';
import { Sparkles, Mic, Layers, Settings, X, Plus } from 'lucide-react';

export function VocalGenerationPanel({ trackId, onClose }: { trackId: string, onClose: () => void }) {
  const { project, saveState } = useStore();
  const track = project?.tracks.find(t => t.id === trackId);
  const melodyTrack = project?.tracks.find(t => t.id === track?.melodyTrackId);
  
  const [profiles, setProfiles] = useState<VocalProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState('');
  
  const [directionPrompt, setDirectionPrompt] = useState('Soft and intimate delivery');
  const [generating, setGenerating] = useState(false);
  
  // Create dummy profile if none exist
  useEffect(() => {
     const dummyProfile: VocalProfile = {
        id: crypto.randomUUID(),
        name: 'Warm Female Pop',
        range: 'Medium',
        timbre: 'Warm',
        tone: 'Clear',
        delivery: 'Pop',
        emotion: 'Happy',
        language: 'en',
        provider: 'mock-singer-1',
        providerVoiceId: 'mock-f1',
        consentStatus: true,
        createdAt: Date.now()
     };
     setProfiles([dummyProfile]);
     setSelectedProfileId(dummyProfile.id);
  }, []);

  const handleGenerate = async (type: 'Lead' | 'Double' | 'Harmony', intervalDegrees: number = 0) => {
    if (!track) return;
    
    setGenerating(true);
    try {
      const provider = singingProviderRegistry.get('mock-singer-1');
      if (!provider) throw new Error("Singing provider not available");

      // 1. Get structured direction from Gemini
      const direction: VocalDirectionParams = await VocalDirectionClient.getVocalDirection(directionPrompt);
      
      let melodyNotes = [];
      if (melodyTrack && melodyTrack.clips.length > 0 && melodyTrack.clips[0].notes) {
         melodyNotes = melodyTrack.clips[0].notes;
         if (type === 'Harmony') {
            // Generate diatonic harmony (+3rd for instance)
            const root = project?.metadata?.key === 'C' ? 60 : 60; // rough approximation
            melodyNotes = HarmonyGenerator.generateDiatonicHarmony(melodyNotes, root, project?.metadata?.scale || 'major', intervalDegrees);
         }
      }

      // 2. Submit to provider
      const req = {
         profileId: selectedProfileId,
         direction,
         lyrics: project?.lyrics ? project.lyrics.sections.map(s => s.text).join('\n') : '',
         melodyNotes
      };

      let jobId = '';
      if (type === 'Lead' || type === 'Double') {
         jobId = await provider.generateSinging(req);
      } else {
         jobId = await provider.generateHarmony(req, intervalDegrees);
      }

      // 3. Wait for result
      let assets: VocalAsset[] = [];
      await new Promise<void>((resolve, reject) => {
         const iv = setInterval(async () => {
            const status = await provider.getStatus(jobId);
            if (status === 'completed') {
               assets = await provider.getResult(jobId);
               clearInterval(iv);
               resolve();
            } else if (status === 'failed') {
               clearInterval(iv);
               reject("Provider failed.");
            }
         }, 500);
      });

      // 4. Inject into project non-destructively
      if (assets.length > 0 && project) {
         const newProject = JSON.parse(JSON.stringify(project));
         const t = newProject.tracks.find((tr: any) => tr.id === trackId);
         
         const newTakeId = crypto.randomUUID();
         
         if (t.clips.length === 0) {
            t.clips.push({
               id: crypto.randomUUID(),
               trackId: trackId,
               source: assets[0].audioAssetId,
               name: type + ' Vocal (' + direction.emotion + ')',
               startTime: 0,
               duration: assets[0].duration,
               offset: 0,
               volume: 1,
               fadeIn: 0,
               fadeOut: 0,
               isMidi: false,
               activeTakeId: newTakeId,
               takes: [{ id: newTakeId, name: type, source: assets[0].audioAssetId }]
            });
         } else {
            // Add as a new take to the existing clip
            t.clips[0].takes = t.clips[0].takes || [];
            t.clips[0].takes.push({ id: newTakeId, name: type + ' ' + (t.clips[0].takes.length + 1), source: assets[0].audioAssetId });
            t.clips[0].activeTakeId = newTakeId;
            t.clips[0].name = type + ' Vocal (' + direction.emotion + ')';
         }
         saveState(newProject);
      }

    } catch (e: any) {
      alert("AI Generation Failed: " + (e.message || String(e)));
    } finally {
      setGenerating(false);
    }
  };

  if (!track) return null;

  return (
    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[500px] bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl p-6 z-50 flex flex-col">
      <div className="flex justify-between items-center mb-4 pb-4 border-b border-zinc-800">
         <h2 className="text-xl font-bold flex items-center"><Mic className="mr-2 text-indigo-400" /> SARGAM AI Vocal Studio</h2>
         <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={20} /></button>
      </div>
      
      <div className="space-y-4">
         <div>
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">Vocal Profile</label>
            <select 
               className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-sm text-zinc-200"
               value={selectedProfileId}
               onChange={e => setSelectedProfileId(e.target.value)}
            >
               {profiles.map(p => <option key={p.id} value={p.id}>{p.name} (Consent Verified)</option>)}
            </select>
         </div>

         <div>
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2 block">Vocal Direction (Gemini)</label>
            <input 
               type="text" 
               className="w-full bg-zinc-950 border border-zinc-800 rounded p-2 text-sm text-zinc-200 focus:border-indigo-500 outline-none"
               value={directionPrompt}
               onChange={e => setDirectionPrompt(e.target.value)}
               placeholder="e.g. powerful emotional delivery with high intensity"
            />
         </div>

         <div className="pt-4 border-t border-zinc-800 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Generate & Stack</h3>
            
            <button 
               onClick={() => handleGenerate('Lead')} 
               disabled={generating}
               className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium p-3 rounded-lg flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
            >
               {generating ? <Sparkles className="animate-spin" size={16} /> : <Mic size={16} />}
               <span>Generate Lead Vocal</span>
            </button>
            
            <div className="flex space-x-3">
               <button 
                  onClick={() => handleGenerate('Double')}
                  disabled={generating}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium p-3 rounded-lg flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
               >
                  <Layers size={14} />
                  <span>Double Track</span>
               </button>
               <button 
                  onClick={() => handleGenerate('Harmony', 2)}
                  disabled={generating || !melodyTrack}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium p-3 rounded-lg flex items-center justify-center space-x-2 transition-colors disabled:opacity-50"
               >
                  <Plus size={14} />
                  <span>Harmony (+3rd)</span>
               </button>
            </div>
         </div>
      </div>
    </div>
  );
}
