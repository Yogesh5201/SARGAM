import React, { useEffect, useState } from 'react';
import { useStore } from './store/useStore';
import { projectManager } from '@sargam/project-core';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { MainWorkspace } from './components/MainWorkspace';
import { BottomPanel } from './components/BottomPanel';
import { Songmaker } from './components/Songmaker';
import { TransportControls } from './components/TransportControls';
import { AIProducerPanel } from './components/AIProducerPanel';
import { PrecisionGenerationPanel } from './components/PrecisionGenerationPanel';
import { VocalStudio } from './components/VocalStudio';
import { ArrangementPanel } from './components/ArrangementPanel';
import { GenerationSidebar } from './components/GenerationSidebar';
import { SongmakerHome } from './components/SongmakerHome';
import { MasteringPanel } from './components/MasteringPanel';
import { ProjectInsightsPanel } from './components/ProjectInsightsPanel';
import { HistoryPanel } from './components/HistoryPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';

function App() {
  const { appMode, project, isPlaying, loadProject, createProject, activeWorkspace, showAIProducerPanel, setShowAIProducerPanel } = useStore();
  const [loading, setLoading] = useState(true);
  const [showPrecisionPanel, setShowPrecisionPanel] = useState(false);
  const [showArrangementPanel, setShowArrangementPanel] = useState(false);
  const [showGenerationSidebar, setShowGenerationSidebar] = useState(false);
  const [showMasteringPanel, setShowMasteringPanel] = useState(false);
  const [showInsightsPanel, setShowInsightsPanel] = useState(false);
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);
  const [vocalStudioTrackId, setVocalStudioTrackId] = useState<string | null>(null);

  useEffect(() => {
     const hp = () => setShowPrecisionPanel(p => !p);
     const ha = () => setShowArrangementPanel(p => !p);
     const hg = () => setShowGenerationSidebar(p => !p);
     const hm = () => setShowMasteringPanel(p => !p);
     const hi = () => setShowInsightsPanel(p => !p);
     const hh = () => setShowHistoryPanel(p => !p);
     const hv = (e: any) => setVocalStudioTrackId(e.detail);
     const hr = (event: PromiseRejectionEvent) => {
         useStore.getState().addToast(`Async Error: ${event.reason?.message || 'Unknown network failure'}`, 'error');
         console.error('Unhandled Rejection:', event.reason);
     };

     window.addEventListener('TOGGLE_PRECISION_PANEL', hp);
     window.addEventListener('TOGGLE_ARRANGEMENT_PANEL', ha);
     window.addEventListener('TOGGLE_GENERATION_PANEL', hg);
     window.addEventListener('TOGGLE_MASTERING_PANEL', hm);
     window.addEventListener('TOGGLE_INSIGHTS_PANEL', hi);
     window.addEventListener('TOGGLE_HISTORY_PANEL', hh);
     window.addEventListener('OPEN_VOCAL_STUDIO', hv);
     window.addEventListener('unhandledrejection', hr);
     
     return () => {
         window.removeEventListener('TOGGLE_PRECISION_PANEL', hp);
         window.removeEventListener('TOGGLE_ARRANGEMENT_PANEL', ha);
         window.removeEventListener('TOGGLE_GENERATION_PANEL', hg);
         window.removeEventListener('TOGGLE_MASTERING_PANEL', hm);
         window.removeEventListener('TOGGLE_INSIGHTS_PANEL', hi);
         window.removeEventListener('TOGGLE_HISTORY_PANEL', hh);
         window.removeEventListener('OPEN_VOCAL_STUDIO', hv);
         window.removeEventListener('unhandledrejection', hr);
     };
  }, []);

  const init = async () => {
    try {
      const projects = await projectManager.listProjects();
      if (projects.length > 0) {
        await loadProject(projects[0].id);
      } else {
        await createProject('Untitled Project');
      }
    } catch (e) {
      console.error(e);
      await createProject('Untitled Project');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    init();
  }, [loadProject, createProject]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input field
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;

      const { togglePlay, undo, redo, splitClip, deleteClip, duplicateClip, selectedTrackId, selectedClipIds, playheadTime, project, activeWorkspace } = useStore.getState();

      if (activeWorkspace !== 'studio') return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedClipIds.length > 0 && project) {
          project.tracks.forEach(t => {
            t.clips.forEach(c => {
              if (selectedClipIds.includes(c.id)) {
                deleteClip(t.id, c.id);
              }
            });
          });
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
        e.preventDefault();
        if (selectedClipIds.length > 0 && project) {
          project.tracks.forEach(t => {
            t.clips.forEach(c => {
              if (selectedClipIds.includes(c.id)) {
                duplicateClip(t.id, c.id);
              }
            });
          });
        }
      } else if (e.key === 's' || e.key === 'S') {
        if (selectedClipIds.length > 0 && project) {
          project.tracks.forEach(t => {
            t.clips.forEach(c => {
              if (selectedClipIds.includes(c.id)) {
                splitClip(t.id, c.id, playheadTime);
              }
            });
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-zinc-950 text-white">Loading SARGAM...</div>;
  }

  if (appMode === 'songmaker') {
     return <SongmakerHome />;
  }

  return (
    <div className="flex flex-col h-screen bg-zinc-950 overflow-hidden text-zinc-100">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        {activeWorkspace === 'studio' ? (
          <>
            <Sidebar />
            <div className="flex-1 flex flex-col relative overflow-hidden">
              <ErrorBoundary>
                 <MainWorkspace />
                 <BottomPanel />
              </ErrorBoundary>
            </div>
          </>
        ) : (
          <Songmaker />
        )}
      </div>
      
      {showAIProducerPanel && (
         <AIProducerPanel onClose={() => setShowAIProducerPanel(false)} />
      )}
      {showPrecisionPanel && (
         <PrecisionGenerationPanel onClose={() => setShowPrecisionPanel(false)} />
      )}
      {showGenerationSidebar && (
         <GenerationSidebar onClose={() => setShowGenerationSidebar(false)} />
      )}
      {showArrangementPanel && (
         <ArrangementPanel onClose={() => setShowArrangementPanel(false)} />
      )}
      {showMasteringPanel && (
         <MasteringPanel onClose={() => setShowMasteringPanel(false)} />
      )}
      {showInsightsPanel && (
         <ProjectInsightsPanel onClose={() => setShowInsightsPanel(false)} />
      )}
      {showHistoryPanel && (
         <HistoryPanel onClose={() => setShowHistoryPanel(false)} />
      )}
      {vocalStudioTrackId && (
         <VocalStudio trackId={vocalStudioTrackId} onClose={() => setVocalStudioTrackId(null)} />
      )}
      <ToastContainer />
    </div>
  );
}

export default App;
