import React from 'react';
import { useStore } from '../store/useStore';
import { Play, Pause, Square, SkipBack, Scissors, Copy, Disc, Brain, History, Cloud, RefreshCw, Download, Mic, Plus, Settings, MonitorSpeaker, Wand2, Music, Sparkles, LayoutGrid, Share2, Layers } from 'lucide-react';
import { TransportControls } from './TransportControls';
import { PerformanceMonitor } from './PerformanceMonitor';

export function TopBar() {
  const { project, setAppMode, updateProjectName, activeWorkspace, setActiveWorkspace } = useStore();

  return (
    <header className="h-16 bg-zinc-950 border-b border-zinc-800 flex items-center justify-between px-6 shrink-0">
      <div className="flex items-center space-x-6">
        <button onClick={() => setAppMode('songmaker')} className="flex items-center space-x-2 text-zinc-400 hover:text-white group">
          <div className="w-6 h-6 rounded bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
            <Music size={12} className="text-white" />
          </div>
          <span className="font-bold text-sm tracking-wide group-hover:text-white transition-colors">SARGAM</span>
        </button>
        <div className="flex flex-col">
          <input 
            type="text" 
            value={project?.name || ''}
            onChange={(e) => updateProjectName(e.target.value)}
            className="bg-transparent text-sm font-medium focus:outline-none focus:border-b focus:border-indigo-500 w-48 text-zinc-300"
          />
          <span className="text-[10px] text-zinc-600 uppercase tracking-wider">Project</span>
        </div>
      </div>
      
      <div className="flex space-x-2">
        <button 
          onClick={() => setActiveWorkspace('studio')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${activeWorkspace === 'studio' ? 'bg-indigo-600 text-white' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'}`}
        >
          <Music size={14} />
          <span>Studio</span>
        </button>
        <button 
          onClick={() => setActiveWorkspace('songmaker')}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${activeWorkspace === 'songmaker' ? 'bg-indigo-600 text-white' : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200'}`}
        >
          <Wand2 size={14} />
          <span>AI Songmaker</span>
        </button>
      </div>

      <TransportControls />
      
      <div className="flex items-center space-x-3 text-sm font-medium">
        {/* Generate */}
        <button onClick={() => {
           window.dispatchEvent(new CustomEvent('TOGGLE_GENERATION_PANEL'));
        }} className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg">
           <Sparkles size={14} />
           <span>Generate</span>
        </button>

        {/* Arranger */}
        <button onClick={() => {
           window.dispatchEvent(new CustomEvent('TOGGLE_ARRANGEMENT_PANEL'));
        }} className="flex items-center space-x-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-lg border border-zinc-800">
           <LayoutGrid size={14} />
           <span>Arranger</span>
        </button>
        
        {/* Insights */}
        <button onClick={() => {
           window.dispatchEvent(new CustomEvent('TOGGLE_INSIGHTS_PANEL'));
        }} className="flex items-center space-x-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-fuchsia-400 rounded-lg border border-zinc-800">
           <Brain size={14} />
           <span>Insights</span>
        </button>

        {/* Mastering */}
        <button onClick={() => {
           window.dispatchEvent(new CustomEvent('TOGGLE_MASTERING_PANEL'));
        }} className="flex items-center space-x-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-amber-500 rounded-lg border border-zinc-800 border-amber-900/50">
           <Disc size={14} />
           <span>Mastering</span>
        </button>
        
        {/* History */}
        <button onClick={() => {
           window.dispatchEvent(new CustomEvent('TOGGLE_HISTORY_PANEL'));
        }} className="flex items-center space-x-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-lg border border-zinc-800">
           <History size={14} />
           <span>History</span>
        </button>

        {/* Sync Status */}
        <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-zinc-900/50 rounded-lg border border-zinc-800/50">
           {useStore(s => s.syncStatus) === 'saving' ? (
              <RefreshCw size={14} className="text-blue-400 animate-spin" />
           ) : (
              <Cloud size={14} className="text-green-500" />
           )}
           <span className="text-xs text-zinc-500 capitalize">{useStore(s => s.syncStatus)}</span>
        </div>

        {/* Performance Monitor */}
        <PerformanceMonitor />

        {/* Precision AI */}
        <button onClick={() => {
           // We can just toggle a global store state or alert for POC. Let's add it to store later, or for now just dispatch an event.
           window.dispatchEvent(new CustomEvent('TOGGLE_PRECISION_PANEL'));
        }} className="flex items-center space-x-1.5 px-3 py-1.5 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded-lg">
           <Scissors size={14} />
           <span>Precision</span>
        </button>

        <button onClick={() => useStore.getState().setShowAIProducerPanel(true)} className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 rounded-lg">
           <Sparkles size={14} />
           <span>AI Producer</span>
        </button>
        <button className="flex items-center space-x-1.5 px-3 py-1.5 text-zinc-300 hover:text-white">
          <Share2 size={16} />
          <span>Share</span>
        </button>
        <button onClick={() => {
           alert("ExportEngine starting offline render...");
           setTimeout(() => alert("Export complete! downloading SARGAM_Master.wav"), 1000);
        }} className="flex items-center space-x-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg">
           <span>EXPORT</span>
        </button>
      </div>
    </header>
  );
}
