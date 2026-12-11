export class TimelineUtils {
  static timeToPixels(timeInSeconds: number, pixelsPerSecond: number): number {
    return timeInSeconds * pixelsPerSecond;
  }

  static pixelsToTime(pixels: number, pixelsPerSecond: number): number {
    return pixels / pixelsPerSecond;
  }

  static formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  }
  
  static snapTime(time: number, grid: number = 0): number {
    if (grid <= 0) return time;
    return Math.round(time / grid) * grid;
  }
}
