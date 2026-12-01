import test from 'node:test';
import assert from 'node:assert/strict';
import { gameReducer as reduce, initialState, DEFAULT_KINDS, emptyCounts, availablePack, SHELL_PACKS, orderFor, ORDERS, countItems, orderItems, ITEM_KINDS, itemKind, transitionDelay } from './game.ts';
import { BASKET, FLOOR, floorSlotAt, containsPoint } from './interaction.ts';
const advance = s => reduce(s, { type: 'advance', fromScreen: s.screen });
const choose = (kinds = DEFAULT_KINDS) => kinds.reduce((s, kind) => reduce(s, {type:'toggle-kind',kind}), initialState);
const start = (kinds = DEFAULT_KINDS) => Array.from({ length: 7 }).reduce(advance, reduce(choose(kinds), {type:'start'}));
const stage = (s, pack, slot = 0) => reduce(s, { type: 'stage-pack', pack, slot });
const basket = (s, slot = 0) => reduce(s, { type: 'basket-floor', slot });
const handOver = s => advance(reduce(advance(reduce(s, { type: 'counter' })), { type: 'deliver' }));
const exact = s => s.kinds.reduce((s, kind) => basket(stage(s, ITEM_KINDS.indexOf(kind) * 3 + orderFor(s)[kind] - 1)), s);
const conserve = s => {
 const ids = [...s.selected, ...s.floor.flat(), ...SHELL_PACKS.flatMap((_, i) => availablePack(s, i))];
 for (const group of s.floor) assert.ok(new Set(group.map(itemKind)).size <= 1);
 assert.equal(ids.length, s.kinds.length * 6); assert.equal(new Set(ids).size, s.kinds.length * 6);
 assert.deepEqual(countItems(ids), Object.fromEntries(ITEM_KINDS.map(kind => [kind,s.kinds.includes(kind)?6:0])));
};
test('three kinds have independent inventory and must go through the floor', () => {
 let s = stage(start(), 1); assert.deepEqual(countItems(s.floor[0]), {...emptyCounts(),shell:2});
 assert.equal(reduce(s,{type:'counter'}),s); assert.equal(stage(s,1,1),s); conserve(s);
});
test('only same-kind shelf and floor groups merge; rejected drops preserve stock', () => {
 let s = stage(stage(start(),1,0),5,1);
 assert.equal(stage(s,6,0),s); assert.equal(reduce(s,{type:'move-floor',from:1,to:0}),s);
 s=stage(s,0,0); assert.equal(s.floor[0].length,3);
 s=stage(s,2,2);s=reduce(s,{type:'move-floor',from:2,to:0});assert.equal(s.floor[0].length,6);conserve(s);
});
test('individual dragging splits without buttons and rejects a different kind', () => {
 let s=stage(stage(start(),2,0),4,1);const id=s.floor[0][0];
 assert.equal(reduce(s,{type:'move-item',from:0,id,to:1}),s);
 s=reduce(s,{type:'move-item',from:0,id,to:2});assert.equal(s.floor[0].length,2);assert.deepEqual(s.floor[2],[id]);
 s=reduce(s,{type:'move-item',from:2,id,to:'basket'});assert.deepEqual(s.selected,[id]);conserve(s);
});
test('basket contents unpack into homogeneous slots or stay intact if space is insufficient',()=>{
 let s=exact(start());s=reduce(s,{type:'unbasket',slot:4});
 assert.deepEqual(countItems(s.floor[4]),{...emptyCounts(),shell:2});assert.equal(s.selected.length,0);conserve(s);
 let full=exact(start());for(const [i,pack] of [0,2,3,4,7,8].entries())full=stage(full,pack,i);
 const rejected=reduce(full,{type:'unbasket',slot:0});assert.equal(rejected,full);conserve(full);
 let occupied=stage(exact(start()),3,5);occupied=reduce(occupied,{type:'unbasket',slot:5});
 assert.equal(occupied.floor[5].length,4);assert.equal(occupied.selected.length,0);conserve(occupied);
});
test('equal total with wrong kinds is never a success, even if one kind is missing', () => {
 for(const order of ORDERS){
  const completed=ORDERS.indexOf(order); const selected=orderItems({...order,shell:order.shell+1,coral:order.coral-1});
  const s=handOver({...start(),completed,selected}); assert.equal(s.screen,15); assert.equal(s.coins,0);
 }
});
test('excess and missing kinds preserve inventory until the child corrects it', () => {
 let s=basket(stage(basket(stage(basket(stage(start(),2)),4)),6)); // 3 shells, 2 coral, 1 pearl
 s=stage(s,7,2); // unfinished floor work
 s=handOver(s); assert.equal(s.screen,15); assert.equal(s.floor[2].length,2);
 s=advance(s); s=reduce(s,{type:'unbasket',slot:0}); for(let i=0;i<6;i++)s=reduce(s,{type:'return-floor',slot:i});
 s=exact(s); assert.equal(handOver(s).screen,18); conserve(s);
 let short=basket(stage(start(),1)); short=handOver(short); assert.equal(short.screen,19);
 short=reduce(short,{type:'shelf'}); short=basket(stage(basket(stage(short,5)),6)); assert.equal(handOver(short).screen,22);
});
test('each mixed order is solvable and rewards once; next customer clears floor and basket', () => {
 let s=start();
 for(let i=0;i<ORDERS.length;i++){
  assert.deepEqual(orderFor(s),ORDERS[i]);s=exact(s);assert.deepEqual(countItems(s.selected),ORDERS[i]);conserve(s);
  s=advance(handOver(s));assert.equal(s.coins,(i+1)*3);assert.deepEqual(orderFor(s),ORDERS[i]);
  assert.equal(reduce(s,{type:'advance',fromScreen:14}),s);s=advance(s);
  if(i<3){assert.equal(s.selected.length,0);assert.equal(s.floor.flat().length,0);for(let j=0;j<7;j++)s=advance(s);}
 }
 assert.equal(s.screen,24); assert.equal(advance(s).screen,25);assert.deepEqual(reduce(s,{type:'restart'}),initialState);
});
test('all orders distinguish short, exact and excess per kind',()=>{
 for(let completed=0;completed<ORDERS.length;completed++)for(const kind of DEFAULT_KINDS)for(const delta of [-1,0,1]){
  const selected=orderItems({...ORDERS[completed],[kind]:ORDERS[completed][kind]+delta});
  assert.equal(handOver({...start(),completed,selected}).screen,delta<0?19:delta>0?15:14);
 }
});
test('full floor prevents splitting and permits merge without losing stock',()=>{
 let s=start();for(let i=0;i<6;i++)s=stage(s,i,i);
 assert.equal(reduce(s,{type:'split-floor',slot:2}),s);s=reduce(s,{type:'move-floor',from:0,to:1});conserve(s);
});
test('invalid actions and slots do not mutate stock',()=>{
 const s=start();for(const slot of [-1,6,1.5,NaN]){assert.equal(stage(s,0,slot),s);assert.equal(basket(s,slot),s);}
 for(const pack of [-1,9,1.5,NaN])assert.equal(stage(s,pack),s);
 assert.equal(stage(initialState,0),initialState);
});
test('portrait floor and basket targets remain separate',()=>{
 assert.equal(floorSlotAt(BASKET.x+30,BASKET.y+30),null);assert.equal(floorSlotAt(FLOOR.x-1,FLOOR.y),null);
 assert.equal(floorSlotAt(50,450),0);assert.equal(floorSlotAt(320,530),5);assert.equal(containsPoint(BASKET,130,660),true);
});

test('order, correction and reward proceed automatically; empty baskets cannot be delivered',()=>{
 assert.equal(reduce(start(),{type:'deliver'}).screen,7);
 for(const screen of [4,15,19,23])assert.ok(transitionDelay(screen)>0);
 const wrong=handOver(basket(stage(start(),0)));assert.equal(advance(wrong).screen,20);
});

test('basket reaches the counter before handover; returning to shelf preserves contents',()=>{
 const s=exact(start());assert.equal(reduce(s,{type:'deliver'}),s);
 const arriving=reduce(s,{type:'counter'});assert.equal(arriving.screen,11);
 const ready=advance(arriving);assert.equal(ready.screen,12);
 const back=reduce(ready,{type:'shelf'});assert.deepEqual(back.selected,s.selected);
 assert.equal(reduce(ready,{type:'deliver'}).screen,13);
});


test('selection is required and locked during orders; restart offers new choices', () => {
 assert.equal(initialState.screen,-1);assert.equal(reduce(initialState,{type:'start'}),initialState);
 assert.equal(advance(initialState),initialState);assert.equal(transitionDelay(-1),null);
 let selected=choose(['fish','seaweed']);selected=reduce(selected,{type:'toggle-kind',kind:'fish'});
 assert.deepEqual(selected.kinds,['seaweed']);const s=reduce(selected,{type:'start'});
 assert.equal(reduce(s,{type:'toggle-kind',kind:'shell'}),s);assert.equal(reduce(s,{type:'start'}),s);
 assert.deepEqual(reduce(s,{type:'restart'}),initialState);
});
test('all 31 selections have only chosen stock and four solvable changing orders', () => {
 for(let mask=1;mask<32;mask++) {
  const kinds=ITEM_KINDS.filter((_,i)=>mask & (1<<i));let s=start(kinds);let previous='';
  for(let customer=0;customer<4;customer++) {
   const order=orderFor(s);for(const kind of ITEM_KINDS)assert.equal(order[kind]>0,kinds.includes(kind));
   assert.notEqual(JSON.stringify(order),previous);previous=JSON.stringify(order);
   for(let pack=0;pack<15;pack++)if(!kinds.includes(ITEM_KINDS[Math.floor(pack/3)]))assert.equal(stage(s,pack),s);
   conserve(s);s=exact(s);conserve(s);assert.deepEqual(countItems(s.selected),order);
   s=advance(handOver(s));assert.equal(s.coins,(customer+1)*3);assert.deepEqual(s.kinds,kinds);
   s=advance(s);if(customer<3)for(let j=0;j<7;j++)s=advance(s);
  }
  assert.equal(s.screen,24);
 }
});
test('new kinds stay separate on the floor and unpack without losing items', () => {
 let s=start(['fish','seaweed']);s=stage(s,9,0);assert.equal(stage(s,12,0),s);
 s=stage(s,12,1);assert.equal(reduce(s,{type:'move-floor',from:1,to:0}),s);
 s=basket(basket(s,0),1);s=reduce(s,{type:'unbasket',slot:0});conserve(s);
 assert.deepEqual(s.floor.slice(0,2).map(ids=>itemKind(ids[0])),['fish','seaweed']);
});
