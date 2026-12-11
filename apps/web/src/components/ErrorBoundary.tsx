import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center bg-zinc-950 text-white p-8">
           <AlertTriangle size={48} className="text-red-500 mb-6" />
           <h1 className="text-2xl font-bold mb-2">SARGAM encountered an error</h1>
           <p className="text-zinc-400 mb-8 max-w-md text-center">
              A critical rendering error occurred in this workspace. Don't worry, your project state is safe.
           </p>
           
           <div className="bg-red-950 border border-red-900/50 rounded-lg p-4 mb-8 w-full max-w-2xl overflow-auto text-xs font-mono text-red-200">
              {this.state.error?.toString()}
           </div>

           <button 
              onClick={() => {
                 this.setState({ hasError: false, error: null });
                 window.location.reload();
              }} 
              className="flex items-center px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-bold transition-colors"
           >
              <RotateCcw size={16} className="mr-2" />
              Reload SARGAM
           </button>
        </div>
      );
    }

    return this.props.children;
  }
}
