import React from 'react';
import { useStore } from '../store/useStore';
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';

export function ToastContainer() {
  const { toasts, removeToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm w-full pointer-events-none">
      {toasts.map(toast => (
        <div 
           key={toast.id}
           className={`pointer-events-auto flex items-start space-x-3 p-4 rounded-lg shadow-2xl border ${
              toast.type === 'error' ? 'bg-red-950 border-red-900/50 text-red-200' :
              toast.type === 'success' ? 'bg-green-950 border-green-900/50 text-green-200' :
              'bg-zinc-900 border-zinc-800 text-zinc-200'
           }`}
        >
           <div className="shrink-0 mt-0.5">
              {toast.type === 'error' && <AlertCircle size={16} className="text-red-500" />}
              {toast.type === 'success' && <CheckCircle size={16} className="text-green-500" />}
              {toast.type === 'info' && <Info size={16} className="text-blue-500" />}
           </div>
           <div className="flex-1 text-sm">{toast.message}</div>
           <button onClick={() => removeToast(toast.id)} className="shrink-0 opacity-50 hover:opacity-100">
              <X size={14} />
           </button>
        </div>
      ))}
    </div>
  );
}
