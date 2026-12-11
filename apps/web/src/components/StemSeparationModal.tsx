import React, { useState, useEffect } from 'react';
import { SargamAIClient } from '@sargam/ai-core';
import { useStore } from '../store/useStore';
import { Clip } from '@sargam/shared-types';

interface Props {
  clip: Clip;
  trackId: string;
  onClose: () => void;
}

export function StemSeparationModal({ clip, trackId, onClose }: Props) {
  const { addTrack } = useStore();
  const [status, setStatus] = useState<'idle' | 'queued' | 'processing' | 'completed' | 'failed'>('idle');
  const [progress, setProgress] = useState(0);
  const [jobId, setJobId] = useState<string | null>(null);

  const startSeparation = async () => {
    try {
      const client = new SargamAIClient();
      const job = await client.separateStems(clip.source);
      setJobId(job.id);
      setStatus(job.status);
    } catch (e) {
      console.error(e);
      setStatus('failed');
    }
  };

  useEffect(() => {
    if (!jobId || status === 'completed' || status === 'failed') return;
    
    const client = new SargamAIClient();
    const interval = setInterval(async () => {
      try {
        const job = await client.getStemJob(jobId);
        setStatus(job.status);
        setProgress(job.progress);
        
        if (job.status === 'completed') {
           clearInterval(interval);
           // Add stems to studio
           if (job.outputs) {
             Object.entries(job.outputs).forEach(([type, url]) => {
               // Add new track
               addTrack({
                 name: `${clip.name} - ${type}`,
                 type: 'audio',
                 volume: 1.0,
                 pan: 0,
                 muted: false,
                 solo: false,
                 armed: false,
                 clips: [{
                   id: Math.random().toString(),
                   name: `${clip.name} - ${type}`,
                   source: url,
                   startTime: clip.startTime,
                   duration: clip.duration,
                   offset: clip.offset,
                   volume: 1.0,
                   fadeIn: clip.fadeIn,
                   fadeOut: clip.fadeOut
                 }],
                 effects: []
               });
             });
           }
        }
      } catch (e) {
         setStatus('failed');
         clearInterval(interval);
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [jobId, status]);

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 w-[400px]">
        <h2 className="text-lg font-bold text-white mb-2">Separate Stems</h2>
        <p className="text-sm text-zinc-400 mb-6">Split this clip into Vocals, Drums, Bass, and Other.</p>
        
        {status === 'idle' ? (
          <div className="flex justify-end space-x-2">
            <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-400 hover:text-white">Cancel</button>
            <button onClick={startSeparation} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm rounded">Start Separation</button>
          </div>
        ) : status === 'completed' ? (
          <div className="flex flex-col items-center">
            <div className="text-green-500 mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
            <p className="text-white text-sm mb-6">Stems added to timeline!</p>
            <button onClick={onClose} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm rounded w-full">Close</button>
          </div>
        ) : status === 'failed' ? (
          <div className="flex flex-col items-center">
            <p className="text-red-500 text-sm mb-6">Separation failed. Ensure backend is running.</p>
            <button onClick={onClose} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm rounded w-full">Close</button>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-4">
            <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
               <div className="bg-indigo-500 h-full transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-sm text-zinc-400">{status === 'queued' ? 'Waiting in queue...' : 'Processing stems (Mock)...'}</p>
          </div>
        )}
      </div>
    </div>
  );
}
