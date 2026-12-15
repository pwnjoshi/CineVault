export function normalizeTimebase(frameRate: number = 24): { timebase: number; ntsc: boolean; fcpFrameDuration: string } {
  if (Math.abs(frameRate - 23.976) < 0.05) {
    return { timebase: 24, ntsc: true, fcpFrameDuration: '1001/24000s' };
  }
  if (Math.abs(frameRate - 29.97) < 0.05) {
    return { timebase: 30, ntsc: true, fcpFrameDuration: '1001/30000s' };
  }
  if (Math.abs(frameRate - 25) < 0.05) {
    return { timebase: 25, ntsc: false, fcpFrameDuration: '1/25s' };
  }
  if (Math.abs(frameRate - 30) < 0.05) {
    return { timebase: 30, ntsc: false, fcpFrameDuration: '1/30s' };
  }
  return { timebase: 24, ntsc: false, fcpFrameDuration: '1/24s' };
}

export function smpteToFrames(tc: string | null | undefined, fps: number = 24): number {
  if (!tc) return 0;
  const tb = Math.max(1, Math.round(fps));
  const parts = tc.split(':').map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) return 0;
  const [hh, mm, ss, ff] = parts;
  return (hh * 3600 + mm * 60 + ss) * tb + ff;
}

export function framesToSmpte(totalFrames: number, fps: number = 24): string {
  const tb = Math.max(1, Math.round(fps));
  const safe = Math.max(0, Math.round(totalFrames));
  const ff = safe % tb;
  const totalSec = Math.floor(safe / tb);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const hh = Math.floor(totalSec / 3600);
  return [hh, mm, ss, ff].map((n) => String(n).padStart(2, '0')).join(':');
}
