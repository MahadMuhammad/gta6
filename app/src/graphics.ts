// Fixed presets can supersample smaller displays. Fit wide and portrait windows
// inside the same pixel budget and keep the CSS canvas at viewport size.
export const sizes = { auto: 1920, hd: 1920, qhd: 2560, uhd: 3840, low: 768 };
export type Resolution = keyof typeof sizes;
export function bufferSize(
  mode: Resolution,
  width: number,
  height: number,
  dpr: number,
) {
  const max = sizes[mode];
  const scale = Math.min(
    max / width,
    (max * 9) / 16 / height,
    mode === "auto" || mode === "low" ? dpr : Infinity,
  );
  return [
    Math.max(1, Math.round(width * scale)),
    Math.max(1, Math.round(height * scale)),
  ] as const;
}

// Anchor deadlines to the display clock so fractional vsync intervals don't
// turn a 60 fps target into 30 on a 59.94 Hz screen.
export class FrameLimit {
  next = 0;
  ready(now: number, fps: number) {
    if (!fps) return true;
    if (now + 0.6 < this.next) return false;
    const interval = 1000 / fps;
    if (!this.next || now - this.next >= interval) this.next = now;
    this.next += interval;
    return true;
  }
}
