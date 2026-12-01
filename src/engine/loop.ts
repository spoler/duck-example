export interface LoopCallbacks {
  update(dt: number, time: number): void;
  render(): void;
}

/** Longest step we simulate in one frame, so a backgrounded tab does not jump. */
const MAX_DT = 1 / 20;

/** Starts a requestAnimationFrame loop. Returns a function that stops it. */
export function startLoop({ update, render }: LoopCallbacks): () => void {
  let last = performance.now();
  let time = 0;
  let handle = 0;
  let running = true;

  const frame = (now: number) => {
    if (!running) return;
    const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;
    update(dt, time);
    render();
    handle = requestAnimationFrame(frame);
  };

  handle = requestAnimationFrame((now) => {
    last = now;
    frame(now);
  });

  return () => {
    running = false;
    cancelAnimationFrame(handle);
  };
}
