import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { projectManager } from '@sargam/project-core';
import { History, Save, RotateCcw, Activity } from 'lucide-react';

export function HistoryPanel({ onClose }: { onClose: () => void }) {
  const { project, loadProject } = useStore();
  const [snapshotName, setSnapshotName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreateSnapshot = async () => {
     if (!project || !snapshotName.trim()) return;
     setSaving(true);
     await projectManager.createSnapshot(project.id, snapshotName);
     await projectManager.logActivity(project.id, 'Snapshotted', `Created snapshot: ${snapshotName}`);
     await loadProject(project.id); // Reload to get updated snapshot array
     setSnapshotName('');
     setSaving(false);
  };

  const handleRestore = async (snapId: string) => {
     if (!project) return;
     if (confirm('Are you sure you want to restore this snapshot? Current unsaved progress will be lost.')) {
        await projectManager.restoreSnapshot(project.id, snapId);
        await projectManager.logActivity(project.id, 'Edited', `Restored from snapshot`);
        await loadProject(project.id);
     }
  };

  if (!project) return null;

  return (
    <div className="absolute right-0 top-12 bottom-0 w-[350px] bg-zinc-950 border-l border-zinc-800 z-30 flex flex-col shadow-2xl">
      <div className="h-12 border-b border-zinc-800 flex items-center justify-between px-4">
         <div className="flex items-center text-sm font-bold text-zinc-300">
            <History size={16} className="mr-2" />
            HISTORY & SNAPSHOTS
         </div>
         <button onClick={onClose} className="text-zinc-500 hover:text-white">Close</button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-8">
         
         {/* Snapshots */}
         <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
               <Save size={14} className="mr-2"/> Snapshots
            </h3>
            
            <div className="bg-zinc-900 border border-zinc-800 rounded p-3 mb-4">
               <div className="flex space-x-2">
                  <input 
                     type="text" 
                     placeholder="Name (e.g. Before Mix)" 
                     value={snapshotName}
                     onChange={e => setSnapshotName(e.target.value)}
                     className="flex-1 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-xs text-white outline-none"
                  />
                  <button 
                     onClick={handleCreateSnapshot}
                     disabled={!snapshotName.trim() || saving}
                     className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold px-3 py-1 rounded"
                  >
                     {saving ? 'Saving...' : 'Save'}
                  </button>
               </div>
            </div>

            <div className="space-y-2">
               {project.snapshots?.map(snap => (
                  <div key={snap.id} className="bg-zinc-950 border border-zinc-800 rounded p-3 flex justify-between items-center group">
                     <div>
                        <div className="text-sm text-zinc-200 font-bold">{snap.name}</div>
                        <div className="text-[10px] text-zinc-500">{new Date(snap.timestamp).toLocaleString()}</div>
                     </div>
                     <button 
                        onClick={() => handleRestore(snap.id)}
                        className="text-zinc-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Restore Snapshot"
                     >
                        <RotateCcw size={16} />
                     </button>
                  </div>
               ))}
               {(!project.snapshots || project.snapshots.length === 0) && (
                  <div className="text-xs text-zinc-500 text-center py-4">No snapshots created yet.</div>
               )}
            </div>
         </div>

         {/* Activity Log */}
         <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase mb-4 flex items-center">
               <Activity size={14} className="mr-2"/> Activity Log
            </h3>
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-[11px] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-800 before:to-transparent pl-6 border-l border-zinc-800 ml-2">
               {project.activityLog?.map(log => (
                  <div key={log.id} className="relative">
                     <div className="absolute -left-[30px] mt-1 w-2 h-2 rounded-full bg-zinc-600 ring-4 ring-zinc-950" />
                     <div className="text-[10px] text-zinc-500">{new Date(log.timestamp).toLocaleTimeString()}</div>
                     <div className="text-xs text-zinc-300"><span className="font-bold">{log.type}:</span> {log.description}</div>
                  </div>
               ))}
               {(!project.activityLog || project.activityLog.length === 0) && (
                  <div className="text-xs text-zinc-500">No recent activity.</div>
               )}
            </div>
         </div>

      </div>
    </div>
  );
}
