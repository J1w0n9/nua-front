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

type TransitionActivity = {
  isActive: () => boolean;
  subscribe: (changed: () => void) => () => void;
};

const alwaysActive: TransitionActivity = { isActive: () => true, subscribe: () => () => {} };

/** Reconcile host activity on frames as well as events: a missed resume must not strand the scene. */
export function scheduleSceneTransition(delay: number, advance: () => void, time: TransitionClock = clock, activity: TransitionActivity = alwaysActive) {
  let deadline: number | undefined;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame: number | undefined;
  let generation = 0;
  let unsubscribe: (() => void) | undefined;
  const clearTimer = () => {
    generation++;
    if (timer !== undefined) time.clearTimeout(timer);
    timer = undefined;
  };
  const cancel = () => {
    if (stopped) return;
    stopped = true;
    clearTimer();
    if (frame !== undefined) time.cancelFrame(frame);
    unsubscribe?.();
  };
  const finish = () => {
    if (stopped) return;
    cancel();
    advance();
  };
  const reconcile = () => {
    if (stopped) return;
    if (!activity.isActive()) {
      if (deadline !== undefined) clearTimer();
      deadline = undefined;
    } else if (deadline === undefined) {
      // Preserve the existing full animation pause after returning to the app.
      deadline = time.now() + delay;
      const current = ++generation;
      timer = time.timeout(() => {
        if (stopped || current !== generation) return;
        if (activity.isActive()) finish();
        else reconcile();
      }, delay);
    }
  };
  const checkFrame = () => {
    if (stopped) return;
    reconcile();
    if (deadline !== undefined && time.now() >= deadline) finish();
    else frame = time.frame(checkFrame);
  };
  // Subscribe before reading the snapshot to close the mount/subscription gap.
  unsubscribe = activity.subscribe(reconcile);
  reconcile();
  frame = time.frame(checkFrame);
  return cancel;
}
