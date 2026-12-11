import React, { useRef, useState, useEffect } from 'react';
import { Plus, Mic, Square, Download, Upload, Sparkles } from 'lucide-react';
import { useStore } from '../store/useStore';
import { engine } from '@sargam/audio-core';
import { Clip } from '@sargam/shared-types';
import { TransportControls } from './TransportControls';
import { VocalGenerationPanel } from './VocalGenerationPanel';

export function Sidebar() {
  const { project, addTrack, addClipToTrack, armedTrackIds } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const meterCanvasRef = useRef<HTMLCanvasElement>(null);
  const [showAISinger, setShowAISinger] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const handleImportAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !project) return;

    try {
      await engine.initialize();
      const objectUrl = URL.createObjectURL(file);
      const buffer = await engine.loadAudio(objectUrl);
      
      const trackId = crypto.randomUUID();
      addTrack(file.name);
      
      const clip: Clip = {
        id: crypto.randomUUID(),
        trackId,
        source: objectUrl,
        name: file.name,
        startTime: 0,
        duration: buffer.duration,
        offset: 0,
        volume: 1.0,
        fadeIn: 0,
        fadeOut: 0
      };
      
      setTimeout(() => {
        addClipToTrack(useStore.getState().project!.tracks[useStore.getState().project!.tracks.length - 1].id, clip);
      }, 100);

    } catch (err) {
      console.error('Failed to import audio', err);
    }
  };

  const handleRecord = async () => {
    if (!project) return;
    
    const armedTracks = project.tracks.filter(t => t.armed);
    if (armedTracks.length === 0) {
      alert("Please arm a track for recording by clicking the record dot on the track header.");
      return;
    }

    try {
      await engine.initialize();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Countdown
      for (let i = 3; i > 0; i--) {
        setCountdown(i);
        await new Promise(r => setTimeout(r, 1000));
      }
      setCountdown(null);

      const mediaRecorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      // Metering
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const sourceNode = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      sourceNode.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let meterFrame: number;

      const drawMeter = () => {
        if (!meterCanvasRef.current) return;
        const ctx = meterCanvasRef.current.getContext('2d');
        if (!ctx) return;
        analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length; // 0 to 255
        
        ctx.clearRect(0, 0, 20, 100);
        const height = (avg / 255) * 100;
        ctx.fillStyle = avg > 200 ? '#ef4444' : '#22c55e'; // red if clipping, else green
        ctx.fillRect(0, 100 - height, 20, height);
        
        meterFrame = requestAnimationFrame(drawMeter);
      };
      drawMeter();

      mediaRecorder.ondataavailable = e => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        cancelAnimationFrame(meterFrame);
        audioCtx.close();
        const blob = new Blob(chunks, { type: 'audio/webm' });

        const url = URL.createObjectURL(blob);
        const buffer = await engine.loadAudio(url);
        
        armedTracks.forEach(track => {
          const takeId = crypto.randomUUID();
          const clip: Clip = {
            id: crypto.randomUUID(),
            trackId: track.id,
            source: url,
            name: `Take ${track.clips.length + 1}`,
            startTime: useStore.getState().playheadTime,
            duration: buffer.duration,
            offset: 0,
            volume: 1.0,
            fadeIn: 0,
            fadeOut: 0,
            takes: [{
               id: takeId,
               name: `Take 1`,
               source: url,
            }],
            activeTakeId: takeId
          };
          addClipToTrack(track.id, clip);
        });
        
        stream.getTracks().forEach(t => t.stop());
      };

      useStore.getState().togglePlay(); // Start playback while recording
      mediaRecorder.start();
      
      // Provide a way to stop. For Phase 2 simplicity without a complex global recording state,
      // we'll just stop when transport stops.
      const checkStop = setInterval(() => {
         if (!useStore.getState().isPlaying) {
            mediaRecorder.stop();
            clearInterval(checkStop);
         }
      }, 200);
      
    } catch (err) {
      console.error('Recording failed', err);
      alert('Microphone access denied or failed.');
    }
  };

  const handleExport = async () => {
    if (!project) return;
    try {
      const blob = await engine.exportProject(project.tracks);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name}.wav`;
      a.click();
    } catch (e) {
      alert("Export failed: " + e);
    }
  };

  return (
    <div className="w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col shrink-0 relative">
      {countdown !== null && (
        <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center">
          <span className="text-6xl font-bold text-red-500">{countdown}</span>
        </div>
      )}
      <div className="p-4 border-b border-zinc-800 flex flex-col space-y-2">
        <div className="flex space-x-2">
          <button 
            onClick={() => addTrack(`Audio ${(project?.tracks.length || 0) + 1}`, 'audio')}
            className="flex-1 flex items-center justify-center space-x-1 bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded text-xs font-medium transition-colors"
          >
            <Plus size={14} />
            <span>Audio</span>
          </button>
          <button 
            onClick={() => addTrack(`MIDI ${(project?.tracks.length || 0) + 1}`, 'midi')}
            className="flex-1 flex items-center justify-center space-x-1 bg-indigo-600 hover:bg-indigo-500 text-white py-2 rounded text-xs font-medium transition-colors"
          >
            <Plus size={14} />
            <span>MIDI</span>
          </button>
        </div>
        <div className="flex space-x-2">
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 flex items-center justify-center space-x-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2 rounded text-xs font-medium transition-colors"
          >
            <Upload size={14} />
            <span>Import</span>
          </button>
          
          <button 
             onClick={handleRecord}
            className="flex-1 flex items-center justify-center space-x-2 bg-zinc-800 hover:bg-red-900/50 text-red-400 py-2 rounded text-xs font-medium transition-colors border border-red-900/50"
          >
            <Mic size={14} />
            <span>Record</span>
          </button>
        </div>

        <div className="flex space-x-2 mt-2">
          <button 
             onClick={() => setShowAISinger(true)}
             className="flex w-full items-center justify-center space-x-2 bg-indigo-900/40 hover:bg-indigo-900/60 text-indigo-300 py-2 rounded text-xs font-medium transition-colors border border-indigo-500/30"
          >
             <Sparkles size={14} />
             <span>AI Singer</span>
          </button>
        </div>

        <button 
            onClick={handleExport}
            className="flex w-full items-center justify-center space-x-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 py-2 rounded text-xs font-medium transition-colors mt-2"
          >
            <Download size={14} />
            <span>Export WAV</span>
        </button>
      </div>
      
      <div className="absolute bottom-4 left-4 right-4 bg-zinc-950 border border-zinc-800 rounded p-2 flex justify-center items-end h-32 pointer-events-none">
         <canvas ref={meterCanvasRef} width={20} height={100} className="rounded" />
      </div>

      <input 
        type="file" 
        accept="audio/*" 
        className="hidden" 
        ref={fileInputRef}
        onChange={handleImportAudio}
      />
      
      {showAISinger && project && project.tracks.length > 0 && (
         <VocalGenerationPanel trackId={project.tracks[0].id} onClose={() => setShowAISinger(false)} />
      )}
    </div>
  );
}
