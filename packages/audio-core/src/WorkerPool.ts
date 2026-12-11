import { SystemMetrics } from '@sargam/shared-types';

export class WorkerPool {
  private activeJobs = 0;
  private audioCache = new Map<string, any>(); // Simple in-memory LRU representation
  
  // Simulated metric tracking
  private baseMemory = 120; // 120MB baseline

  public getMetrics(): SystemMetrics {
     // If jobs are running, spike CPU and RAM
     const cpuUsage = this.activeJobs > 0 ? 45 + (this.activeJobs * 15) + (Math.random() * 10) : 5 + (Math.random() * 5);
     const memoryUsageMb = this.baseMemory + (this.activeJobs * 250) + (this.audioCache.size * 15);
     
     return {
        cpuUsage: Math.min(100, Number(cpuUsage.toFixed(1))),
        memoryUsageMb: Number(memoryUsageMb.toFixed(0)),
        activeWorkers: this.activeJobs
     };
  }

  public async dispatchTask<T>(taskName: string, payload: any, simulatedDuration: number = 2000): Promise<T> {
     this.activeJobs++;
     console.log(`[WorkerPool] Dispatched ${taskName}`);
     
     return new Promise((resolve) => {
        setTimeout(() => {
           this.activeJobs--;
           console.log(`[WorkerPool] Completed ${taskName}`);
           resolve({ status: 'success', data: payload } as any);
        }, simulatedDuration);
     });
  }

  public cacheAudio(id: string, data: any) {
     if (this.audioCache.size > 50) {
        // Evict oldest (naive Map iterator)
        const firstKey = this.audioCache.keys().next().value;
        if (firstKey) this.audioCache.delete(firstKey);
     }
     this.audioCache.set(id, data);
  }

  public getCachedAudio(id: string) {
     return this.audioCache.get(id);
  }
}

export const globalWorkerPool = new WorkerPool();
