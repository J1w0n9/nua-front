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
    start: () => scheduleSceneTransition(1800, () => calls++, clock),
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
