import { Project, SongAnalysisReport, ProjectHealthReport } from '@sargam/shared-types';

export class IntelligenceEngine {
  
  analyzeSong(project: Project): SongAnalysisReport {
    let totalDuration = 0;
    let clipCount = 0;
    let maxTracks = project.tracks.length;
    
    project.tracks.forEach(t => {
       t.clips.forEach(c => {
          clipCount++;
          const end = c.startTime + c.duration;
          if (end > totalDuration) totalDuration = end;
       });
    });

    const baseBpm = 110;
    const estimatedBpm = baseBpm + (clipCount % 30);
    
    const keys = ['C Major', 'A Minor', 'G Major', 'E Minor', 'F Major', 'D Minor'];
    const estimatedKey = keys[maxTracks % keys.length];

    const overallEnergy = Math.min(100, Math.floor((clipCount / 10) * 50));

    const smartWarnings = [];
    if (clipCount > 0 && overallEnergy < 30) {
       smartWarnings.push('Overall song density is low. Consider adding rhythmic elements or pads.');
    }
    if (maxTracks > 15) {
       smartWarnings.push('High track count may lead to a cluttered arrangement.');
    }

    return {
       estimatedBpm,
       estimatedKey,
       totalDuration: Number(totalDuration.toFixed(2)),
       overallEnergy,
       smartWarnings
    };
  }

  analyzeHealth(project: Project): ProjectHealthReport {
    const report: ProjectHealthReport = {
       missingAssets: [],
       emptyTracks: [],
       overlappingClips: [],
       clippingNodes: []
    };

    project.tracks.forEach(t => {
       if (t.clips.length === 0) {
          report.emptyTracks.push(t.name);
       }
       for(let i=0; i<t.clips.length; i++) {
          for(let j=i+1; j<t.clips.length; j++) {
             const c1 = t.clips[i];
             const c2 = t.clips[j];
             if (c1.startTime < c2.startTime + c2.duration && c1.startTime + c1.duration > c2.startTime) {
                report.overlappingClips.push(t.name + ' (Clips overlap)');
             }
          }
       }
    });

    return report;
  }
}
