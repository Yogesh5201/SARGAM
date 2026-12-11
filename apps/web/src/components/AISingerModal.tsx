import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { SargamAIClient } from '@sargam/ai-core';

interface VoiceModel {
  id: string;
  name: string;
  style: string;
  genderLabel: string;
}

export function AISingerModal({ trackId, onClose }: { trackId: string, onClose: () => void }) {
  const { project, updateClip } = useStore();
  const [voices, setVoices] = useState<VoiceModel[]>([]);
  const [selectedVoice, setSelectedVoice] = useState('');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Mock fetch voices from API
    fetch('http://localhost:8000/api/v1/vocals/voices')
      .then(r => r.json())
      .then(v => {
        setVoices(v);
        if (v.length) setSelectedVoice(v[0].id);
      })
      .catch(e => console.error("Could not fetch voices", e));
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setProgress(10);
    try {
      const res = await fetch('http://localhost:8000/api/v1/vocals/generate', { method: 'POST' });
      const job = await res.json();
      
      const poll = setInterval(async () => {
         const statRes = await fetch('http://localhost:8000/api/v1/vocals/generate/' + job.id);
         const status = await statRes.json();
         setProgress(status.progress);
         
         if (status.status === 'completed') {
            clearInterval(poll);
            
            // Add a mock clip to the track
            const takeId = crypto.randomUUID();
            useStore.getState().addClipToTrack(trackId, {
               id: crypto.randomUUID(),
               trackId,
               source: '', // In reality, we'd load the output audio URL
               name: 'AI Vocal: ' + (voices.find(v => v.id === selectedVoice)?.name || 'Vocal'),
               startTime: 0,
               duration: 10, // dummy
               offset: 0,
               volume: 1,
               fadeIn: 0,
               fadeOut: 0,
               activeTakeId: takeId,
               takes: [{ id: takeId, name: 'AI Gen 1', source: '' }]
            });
            onClose();
         } else if (status.status === 'failed') {
            clearInterval(poll);
            alert("Generation failed");
            setGenerating(false);
         }
      }, 1000);
      
    } catch (e) {
      alert("Generation error: " + e);
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-6 w-96 flex flex-col">
        <h2 className="text-white text-lg font-bold mb-4">Generate AI Vocals</h2>
        <p className="text-xs text-zinc-400 mb-6">Choose a voice model to generate singing based on this track's melody and lyrics.</p>
        
        <label className="text-zinc-300 text-xs mb-2">Voice Model</label>
        <select 
           value={selectedVoice}
           onChange={e => setSelectedVoice(e.target.value)}
           className="bg-zinc-950 border border-zinc-800 text-white rounded p-2 text-sm outline-none mb-6"
           disabled={generating}
        >
           {voices.map(v => (
              <option key={v.id} value={v.id}>{v.name} ({v.style}) - {v.genderLabel}</option>
           ))}
        </select>
        
        {generating ? (
           <div className="flex flex-col mb-4">
             <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>Generating...</span>
                <span>{progress}%</span>
             </div>
             <div className="h-1 bg-zinc-800 rounded overflow-hidden">
                <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: progress + '%' }} />
             </div>
           </div>
        ) : (
           <div className="flex justify-end space-x-2">
             <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-400 hover:text-white">Cancel</button>
             <button onClick={handleGenerate} className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white rounded">Generate</button>
           </div>
        )}
      </div>
    </div>
  );
}
