import React, { useState, useEffect } from 'react';
import { globalWorkerPool } from '@sargam/audio-core';
import { Activity, Cpu, Server } from 'lucide-react';

export function PerformanceMonitor() {
  const [metrics, setMetrics] = useState({ cpuUsage: 0, memoryUsageMb: 0, activeWorkers: 0 });

  useEffect(() => {
    const interval = setInterval(() => {
       setMetrics(globalWorkerPool.getMetrics());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center space-x-3 px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg shrink-0">
      <div className="flex items-center space-x-1" title="CPU Usage">
         <Cpu size={12} className={metrics.cpuUsage > 80 ? 'text-red-500' : 'text-zinc-500'} />
         <span className="text-[10px] text-zinc-400 font-mono w-8 text-right">{metrics.cpuUsage}%</span>
      </div>
      <div className="w-px h-3 bg-zinc-800"></div>
      <div className="flex items-center space-x-1" title="Memory Usage">
         <Server size={12} className={metrics.memoryUsageMb > 2000 ? 'text-amber-500' : 'text-zinc-500'} />
         <span className="text-[10px] text-zinc-400 font-mono w-10 text-right">{metrics.memoryUsageMb}MB</span>
      </div>
      <div className="w-px h-3 bg-zinc-800"></div>
      <div className="flex items-center space-x-1" title="Active Background Workers">
         <Activity size={12} className={metrics.activeWorkers > 0 ? 'text-indigo-400 animate-pulse' : 'text-zinc-500'} />
         <span className="text-[10px] text-zinc-400 font-mono w-2">{metrics.activeWorkers}</span>
      </div>
    </div>
  );
}
