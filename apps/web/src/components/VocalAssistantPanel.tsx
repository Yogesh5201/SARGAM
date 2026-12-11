import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { SargamAIClient } from '@sargam/ai-core';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Effect, EQEffect, CompressorEffect, ReverbEffect } from '@sargam/shared-types';

export function VocalAssistantPanel({ trackId }: { trackId: string }) {
  const { project, saveState } = useStore();
  const track = project?.tracks.find(t => t.id === trackId);
  
  const [prompt, setPrompt] = useState('Make my vocal sound like a modern pop record.');
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<any>(null);

  if (!track) return null;

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await SargamAIClient.generateVocalChain(prompt);
      setRecommendation(res);
    } catch (e) {
      alert("AI Generation Failed: " + e);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!recommendation || !project) return;
    
    const newEffects: Effect[] = [];
    
    if (recommendation.chain.some((s: string) => s.toLowerCase().includes('eq'))) {
       newEffects.push({
          id: crypto.randomUUID(),
          type: 'eq',
          enabled: true,
          bands: [
             { type: 'highpass', frequency: 100, gain: 0, Q: 1 },
             { type: 'highshelf', frequency: 8000, gain: 3, Q: 1 }
          ]
       } as EQEffect);
    }
    
    if (recommendation.chain.some((s: string) => s.toLowerCase().includes('compress'))) {
       newEffects.push({
          id: crypto.randomUUID(),
          type: 'compressor',
          enabled: true,
          threshold: -20,
          ratio: recommendation.compression_ratio || 4,
          attack: 0.005,
          release: 0.1,
          makeupGain: 5
       } as CompressorEffect);
    }
    
    if (recommendation.reverb_amount > 0) {
       newEffects.push({
          id: crypto.randomUUID(),
          type: 'reverb',
          enabled: true,
          roomSize: 0.7,
          damping: 0.5,
          wet: recommendation.reverb_amount,
          dry: 1.0
       } as ReverbEffect);
    }
    
    const newTracks = project.tracks.map(t => {
       if (t.id === trackId) {
          return { ...t, effects: newEffects };
       }
       return t;
    });
    
    saveState({ ...project, tracks: newTracks });
    setRecommendation(null);
  };

  return (
    <div className="h-full flex space-x-4">
      <div className="w-1/2 flex flex-col space-y-4">
         <div className="text-zinc-400 text-sm">Tell the AI Assistant what you want to achieve with this vocal track:</div>
         <textarea 
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            className="w-full h-24 bg-zinc-950 border border-zinc-800 rounded p-2 text-sm text-zinc-300 outline-none focus:border-indigo-500"
         />
         <button 
            onClick={handleGenerate}
            disabled={loading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm py-2 px-4 rounded self-start flex items-center space-x-2 disabled:opacity-50"
         >
            <Sparkles size={16} />
            <span>{loading ? 'Consulting Engineer...' : 'Get Recommendation'}</span>
         </button>
      </div>
      
      {recommendation && (
         <div className="w-1/2 bg-zinc-800 rounded p-4 border border-zinc-700 flex flex-col">
            <h4 className="text-white font-bold mb-2">Recommended Signal Chain</h4>
            <div className="flex items-center space-x-2 mb-4 overflow-x-auto text-sm text-indigo-400">
               {recommendation.chain.map((c: string, i: number) => (
                  <React.Fragment key={i}>
                     <div className="bg-indigo-900/50 px-2 py-1 rounded border border-indigo-500/30 whitespace-nowrap">{c}</div>
                     {i < recommendation.chain.length - 1 && <ArrowRight size={14} className="text-zinc-500" />}
                  </React.Fragment>
               ))}
            </div>
            <div className="space-y-2 text-sm text-zinc-400 flex-1">
               <p><strong className="text-zinc-300">EQ Profile:</strong> {recommendation.eq_preset}</p>
               <p><strong className="text-zinc-300">Compression Ratio:</strong> {recommendation.compression_ratio}:1</p>
               <p><strong className="text-zinc-300">Reverb Wet:</strong> {Math.round(recommendation.reverb_amount * 100)}%</p>
            </div>
            
            <button 
               onClick={handleApply}
               className="mt-4 bg-green-600 hover:bg-green-500 text-white font-medium text-sm py-2 px-4 rounded w-full"
            >
               Apply Processing Chain
            </button>
         </div>
      )}
    </div>
  );
}
