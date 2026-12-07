import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleSceneTransition } from './sceneTransition.ts';

function setup() {
  let now = 0, id = 0, calls = 0;
  const timers = new Map(), frames = new Map();
  const clock = {
    now: () => now,
    timeout: callback => { timers.set(++id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    frame: callback => { frames.set(++id, callback); return id; },
    cancelFrame: id => frames.delete(id),
  };
  return {
    start: activity => scheduleSceneTransition(1800, () => calls++, clock, activity),
    timers, frames, calls: () => calls,
    frameAt: elapsed => { now = elapsed; const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); },
  };
}

test('a missed arrival timeout recovers at the deadline, not before it', () => {
  const s = setup(); s.start(); s.timers.clear();
  s.frameAt(1799); assert.equal(s.calls(), 0);
  s.frameAt(1800); assert.equal(s.calls(), 1);
  assert.equal(s.frames.size, 0);
});

function hostActivity(initial = true) {
  let active = initial;
  const listeners = new Set();
  return {
    isActive: () => active,
    subscribe: changed => { listeners.add(changed); return () => listeners.delete(changed); },
    set: (value, notify = true) => { active = value; if (notify) listeners.forEach(changed => changed()); },
    listeners,
  };
}

test('a missed foreground notification cannot leave the counter paused', () => {
  const s = setup(), activity = hostActivity();
  s.start(activity); s.frameAt(400);
  const cancelledTimer = [...s.timers.values()][0];
  activity.set(false);
  assert.equal(s.timers.size, 0);
  s.frameAt(5000); assert.equal(s.calls(), 0);
  activity.set(true, false); // Host resumed before/without its change callback.
  s.frameAt(5001);
  assert.equal(s.timers.size, 1);
  cancelledTimer(); assert.equal(s.calls(), 0, 'a stale pre-pause timer cannot skip the arrival');
  s.frameAt(6800); assert.equal(s.calls(), 0);
  s.frameAt(6801); assert.equal(s.calls(), 1);
  assert.equal(activity.listeners.size, 0);
});

test('the current host snapshot is read after subscribing, including an activation during subscription', () => {
  const s = setup(), activity = hostActivity(false);
  const subscribe = activity.subscribe;
  activity.subscribe = changed => {
    const cleanup = subscribe(changed);
    activity.set(true, false);
    return cleanup;
  };
  s.start(activity);
  s.frameAt(1800); assert.equal(s.calls(), 1);
});

test('a timer cannot advance while the host is inactive even if the background event was missed', () => {
  const s = setup(), activity = hostActivity();
  s.start(activity);
  activity.set(false, false);
  [...s.timers.values()][0]();
  assert.equal(s.calls(), 0); assert.equal(s.timers.size, 0);
  activity.set(true);
  s.frameAt(1800); assert.equal(s.calls(), 1);
});

test('repeated active events do not postpone the counter deadline', () => {
  const s = setup(), activity = hostActivity();
  s.start(activity); s.frameAt(1700);
  activity.set(true); activity.set(true);
  s.frameAt(1800); assert.equal(s.calls(), 1);
});

test('closing a paused scene removes its activity listener and prevents a later resume', () => {
  const s = setup(), activity = hostActivity(false);
  const cancel = s.start(activity);
  assert.equal(activity.listeners.size, 1);
  cancel(); cancel();
  assert.equal(activity.listeners.size, 0);
  activity.set(true); s.frameAt(9000);
  assert.equal(s.calls(), 0); assert.equal(s.timers.size, 0); assert.equal(s.frames.size, 0);
});

test('a timeout still completes the transition when frames are unavailable', () => {
  const s = setup(); s.start();
  [...s.timers.values()][0]();
  assert.equal(s.calls(), 1); assert.equal(s.frames.size, 0);
});

test('late timeout and frame callbacks cannot skip the handover scene', () => {
  const s = setup(); s.start();
  const lateTimeout = [...s.timers.values()][0], lateFrame = [...s.frames.values()][0];
  s.frameAt(1800); lateTimeout(); lateFrame();
  assert.equal(s.calls(), 1);
});

test('opening an order or leaving the scene cancels both completion paths', () => {
  const s = setup(); const cancel = s.start();
  const lateTimeout = [...s.timers.values()][0], lateFrame = [...s.frames.values()][0];
  cancel(); s.frameAt(6000); lateTimeout(); lateFrame();
  assert.equal(s.calls(), 0); assert.equal(s.timers.size, 0); assert.equal(s.frames.size, 0);
  s.start(); s.frameAt(7799); assert.equal(s.calls(), 0);
  s.frameAt(7800); assert.equal(s.calls(), 1);
});
