import { InpaintingRequest, Project } from '@sargam/shared-types';

export class RemixEngine {
  private apiBase = 'http://localhost:8000/api/v1/remix';

  async parseCommand(command: string, contextDuration: number): Promise<InpaintingRequest> {
     const res = await fetch(this.apiBase + '/parse', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, contextDuration })
     });
     if (!res.ok) throw new Error("Failed to parse command");
     return res.json();
  }

  async executeInpainting(project: Project, req: InpaintingRequest): Promise<Project> {
     // Mock Inpainting Execution
     console.log("Executing inpainting for region:", req.region, "with mask:", req.mask);
     
     // Simulate provider delay
     await new Promise(r => setTimeout(r, 2000));
     
     // Create a deeply cloned project for safety (Snapshots handle this in Redux, but we'll return a new state)
     const newProject = JSON.parse(JSON.stringify(project)) as Project;
     
     // MOCK: Just rename the tracks to show they were affected
     newProject.tracks.forEach(track => {
        if (req.mask.drums === 'REGENERATE' && track.name.toLowerCase().includes('drum')) {
           track.name += ' (Remixed)';
        }
        if (req.mask.bass === 'REGENERATE' && track.name.toLowerCase().includes('bass')) {
           track.name += ' (Remixed)';
        }
     });

     return newProject;
  }
}
