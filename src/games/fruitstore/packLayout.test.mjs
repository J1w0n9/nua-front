import test from 'node:test';
import assert from 'node:assert/strict';
import { countablePack } from './packLayout.ts';

test('one to six items are aligned, distinct and countable inside every compartment', () => {
 for (const [width,height] of [[146,74],[211.7,107.3]]) for(let n=1;n<=6;n++) {
  const p=countablePack(n,width,height);
  assert.equal(p.length,n);
  assert.equal(p[0].size,countablePack(6,width,height)[0].size);
  for(const a of p) {
   assert(a.x>=0&&a.y>=0&&a.x+a.size<=width&&a.y+a.size<=height);
   assert(a.size>=33,'keep small items legible');
   for(const b of p) if(a!==b) assert(a.x+a.size<=b.x||b.x+b.size<=a.x||a.y+a.size<=b.y||b.y+b.size<=a.y);
  }
  assert.equal(p[0].y,p[Math.min(2,n-1)].y);
 }
});
