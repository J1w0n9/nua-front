import test from 'node:test';
import assert from 'node:assert/strict';
import { scatterPack } from './packLayout.ts';

test('scattered shelf items stay countable and inside mobile and web slots', () => {
 for (const [width,height] of [[146,74],[211.7,107.3]]) for(let n=1;n<=6;n++) for(let seed=0;seed<200;seed++) {
  const p=scatterPack(n,width,height,seed);
  assert.equal(p.length,n);
  assert.deepEqual(scatterPack(n,width,height,seed),p);
  for(const a of p) {
   assert(a.x>=0&&a.y>=0&&a.x+a.size<=width&&a.y+a.size<=height);
   assert(a.size>=33,'keep small items legible');
   for(const b of p) if(a!==b) assert(a.x+a.size<=b.x||b.x+b.size<=a.x||a.y+a.size<=b.y||b.y+b.size<=a.y);
  }
 }
});
test('different seeds vary internal placement without changing quantities',()=>{
 for(let n=1;n<=6;n++) assert.notDeepEqual(scatterPack(n,146,74,1),scatterPack(n,146,74,2));
});
