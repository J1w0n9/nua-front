type TransitionClock = {
  now: () => number;
  timeout: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>;
  clearTimeout: (id: ReturnType<typeof setTimeout>) => void;
  frame: (callback: () => void) => number;
  cancelFrame: (id: number) => void;
};

const clock: TransitionClock = {
  now: () => performance.now(),
  timeout: (callback, delay) => setTimeout(callback, delay),
  clearTimeout: id => clearTimeout(id),
  frame: callback => requestAnimationFrame(callback),
  cancelFrame: id => cancelAnimationFrame(id),
};

/** Recover a missed timeout on the next frame, without advancing twice. */
export function scheduleSceneTransition(delay: number, advance: () => void, time: TransitionClock = clock) {
  const deadline = time.now() + delay;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame: number | undefined;
  const cancel = () => {
    stopped = true;
    if (timer !== undefined) time.clearTimeout(timer);
    if (frame !== undefined) time.cancelFrame(frame);
  };
  const finish = () => {
    if (stopped) return;
    cancel();
    advance();
  };
  const checkFrame = () => {
    if (stopped) return;
    if (time.now() >= deadline) finish();
    else frame = time.frame(checkFrame);
  };
  timer = time.timeout(finish, delay);
  frame = time.frame(checkFrame);
  return cancel;
}
