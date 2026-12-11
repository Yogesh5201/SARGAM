import { ArrangementPlan, Project } from '@sargam/shared-types';

export class ArrangementEngine {
  private apiBase = 'http://localhost:8000/api/v1/arranger';

  async buildPlan(command: string, project: Project): Promise<ArrangementPlan> {
     // Serialize high-level structure to save tokens
     const context = project.tracks.map(t => t.name).join(', ');
     
     const res = await fetch(this.apiBase + '/plan', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, projectContext: context })
     });
     if (!res.ok) throw new Error("Failed to parse arrangement command");
     return res.json();
  }

  async executePlan(project: Project, plan: ArrangementPlan): Promise<Project> {
     console.log("Executing arrangement plan:", plan);
     // Simulate MIDI generation and transition rendering
     await new Promise(r => setTimeout(r, 2000));
     
     const newProject = JSON.parse(JSON.stringify(project)) as Project;
     
     plan.actions.forEach(action => {
        if (action.type === 'add_track') {
           newProject.tracks.push({
              id: 'trk_arr_' + Math.random().toString(36).substr(2, 9),
              name: `${action.role} (${action.description})`,
              type: 'midi',
              volume: 1, pan: 0, clips: [], isMuted: false, isSolo: false, routingDestId: 'master'
           });
        }
     });

     return newProject;
  }
}
