import React, { useEffect } from 'react';
import { Play, Square, Pause, SkipBack, Settings } from 'lucide-react';
import { useStore } from '../store/useStore';
import { engine } from '@sargam/audio-core';
import { TimelineUtils } from '@sargam/timeline';

export function TransportControls() {
  const { isPlaying, togglePlay, stop, seek, playheadTime, updatePlayhead } = useStore();

  useEffect(() => {
    let animationFrame: number;
    const tick = () => {
      if (useStore.getState().isPlaying) {
        updatePlayhead(engine.getCurrentTime());
      }
      animationFrame = requestAnimationFrame(tick);
    };
    animationFrame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrame);
  }, [updatePlayhead]);

  return (
    <div className="flex items-center space-x-4 bg-zinc-900 px-4 py-2 rounded-md border border-zinc-800">
      <div className="font-mono text-xl w-32 text-center text-green-400">
        {TimelineUtils.formatTime(playheadTime)}
      </div>
      <div className="flex space-x-2">
        <button onClick={() => seek(0)} className="p-2 hover:bg-zinc-800 rounded">
          <SkipBack size={20} />
        </button>
        <button onClick={togglePlay} className="p-2 hover:bg-zinc-800 rounded text-indigo-400">
          {isPlaying ? <Pause size={24} /> : <Play size={24} />}
        </button>
        <button onClick={stop} className="p-2 hover:bg-zinc-800 rounded text-rose-400">
          <Square size={20} />
        </button>
      </div>
    </div>
  );
}
