import test from 'node:test';
import { aquariumStages } from './game.ts';
import { useAquariumStore } from '../../store/useAquariumStore.ts';
import assert from 'node:assert/strict';
import { gameReducer as reduce, initialState, createInitialState, unlockedKinds, newlyUnlockedKind, CUSTOMER_COUNT, AQUARIUM_CUSTOMER_GOAL, ENDING_SCREEN, ORDER_INVITE, ITEM_SELECTION, SELECTION_CLOSE, ORDER_RETURN, customerIndexFor, DEFAULT_KINDS, emptyCounts, availablePack, SHELL_PACKS, stockPacks, packShells, orderFor, orderReviewState, challengeFor, orderDifficulty, completedOrdersFor, countItems, orderItems, ITEM_KINDS, itemKind, transitionDelay, ORDER_MOVE_MS, CUSTOMER_ENTER_MS, BASKET_MOVE_MS } from './game.ts';
import { BASKET, FLOOR, floorSlotAt, containsPoint } from './interaction.ts';
const advance = s => reduce(s, { type: 'advance', fromScreen: s.screen });
test('aquarium home unlocks one stage per three customers and replays cleared stages from their beginning', () => {
 for(let count=0;count<=15;count++) {
  const stages=aquariumStages(count);
  assert.equal(stages.length,5);
  assert.equal(stages.filter(s=>s.unlocked).length,Math.min(5,1+Math.floor(count/3)));
  for(const entry of stages) {
   assert.equal(entry.completed,Math.max(0,Math.min(3,count-(entry.stage-1)*3)));
   if(entry.completed===3)assert.equal(entry.startAt,(entry.stage-1)*3);
   else if(entry.unlocked)assert.equal(entry.startAt,count);
  }
 }
 assert.deepEqual(aquariumStages(NaN),aquariumStages(0));
 assert.deepEqual(aquariumStages(99),aquariumStages(15));
});
test('paused stages retain order and learning task identity without resetting furthest progress', () => {
 const store=useAquariumStore.getState(); store.reset();
 const run={state:{...createInitialState(4),selected:[1,2],floor:[[3],[],[],[],[],[]]},taskId:'order-saved'};
 store.remember(4,[]);store.saveRun(2,run);
 store.saveRun(1,{state:createInitialState(),taskId:null});store.remember(1,[]);
 assert.equal(useAquariumStore.getState().totalServed,4);
 assert.deepEqual(useAquariumStore.getState().runs[2],run);
 store.clearRun(1);assert.deepEqual(useAquariumStore.getState().runs[2],run);
 store.reset();assert.deepEqual(useAquariumStore.getState().runs,{});
});
const arrive = s => Array.from({ length: 3 }).reduce(advance, s);
const choose = (kinds = DEFAULT_KINDS, state = createInitialState(12)) => kinds.reduce((s, kind) => reduce(s, {type:'toggle-kind',kind}), arrive(state));
const begin = (s, kinds) => Array.from({ length: 7 }).reduce(advance, reduce(choose(kinds,s), {type:'start'}));
const start = (kinds = DEFAULT_KINDS) => Array.from({ length: 7 }).reduce(advance, reduce(choose(kinds), {type:'start'}));
const stage = (s, pack, slot = 0) => reduce(s, { type: 'stage-pack', pack, slot });
const basket = (s, slot = 0) => reduce(s, { type: 'basket-floor', slot });
const packsOf = (s, kind) => stockPacks(s).filter(pack => itemKind(packShells(pack)[0]) === kind);
const handOver = s => advance(reduce(advance(reduce(s, { type: 'counter' })), { type: 'deliver' }));
const take = (s, kind, quantity, slot = 0) => {
 let remaining=quantity;
 for(const pack of packsOf(s,kind)){
  if(!remaining)break;
  if(!availablePack(s,pack).length)continue;
  s=stage(s,pack,slot);
  while(remaining&&s.floor[slot].length){s=reduce(s,{type:'move-item',from:slot,id:s.floor[slot][0],to:'basket'});remaining--;}
  s=reduce(s,{type:'return-floor',slot});
 }
 assert.equal(remaining,0,`enough stock for ${kind}`);return s;
};
const exact = s => s.kinds.reduce((s, kind) => take(s,kind,orderFor(s)[kind]), s);
const conserve = s => {
 const expected=stockPacks(s).flatMap(packShells).sort((a,b)=>a-b);
 const actual=[...s.selected,...s.floor.flat(),...SHELL_PACKS.flatMap((_,i)=>availablePack(s,i))].sort((a,b)=>a-b);
 assert.deepEqual(actual,expected);assert.equal(new Set(actual).size,actual.length);
};
test('one chosen kind fills six bounded, individually distinct stock slots',()=>{
 for(const kind of ITEM_KINDS)for(let total=0;total<18;total++){
  const s={...start([kind]),totalServed:total,completed:total%3};const packs=stockPacks(s);
  assert.equal(packs.length,6);assert.equal(new Set(packs).size,6);
  assert(packs.every(p=>availablePack(s,p).length>=1&&availablePack(s,p).length<=6));
  assert(packs.every(p=>packShells(p).every(id=>itemKind(id)===kind)));conserve(s);
 }
});
test('all 31 selections have only chosen kinds, varied bounded bundles and three solvable orders',()=>{
 for(let mask=1;mask<32;mask++){
  const kinds=ITEM_KINDS.filter((_,i)=>mask&(1<<i));let s=start(kinds),previous='';
  for(let customer=0;customer<CUSTOMER_COUNT;customer++){
   const packs=stockPacks(s),sizes=packs.map(p=>availablePack(s,p).length);
   assert.equal(packs.length,6);assert.equal(new Set(packs).size,6);
   assert(sizes.every(n=>n>=1&&n<=6));
   assert.deepEqual([...new Set(packs.map(p=>itemKind(packShells(p)[0])))].sort(),[...kinds].sort());
   for(let pack=0;pack<SHELL_PACKS.length;pack++)if(!packs.includes(pack))assert.equal(stage(s,pack),s);
   const slotCounts=kinds.map(kind=>packs.filter(p=>itemKind(packShells(p)[0])===kind).length);
   assert(Math.max(...slotCounts)-Math.min(...slotCounts)<=1,'balanced compartments for all chosen kinds');
   const order=orderFor(s);for(const kind of ITEM_KINDS)if(order[kind]>0)assert(kinds.includes(kind));
   assert.equal(Object.values(order).filter(Boolean).length,Math.min(kinds.length,orderDifficulty(s).kinds));
   assert.notEqual(JSON.stringify(order),previous);previous=JSON.stringify(order);
   conserve(s);s=exact(s);conserve(s);assert.deepEqual(countItems(s.selected),order);
   const before=s;const success=handOver(s);assert.equal(success.screen,14);
   s=advance(success);assert.equal(s.coins,(customer+1)*3);assert.deepEqual(orderFor(s),order);
   assert.deepEqual(stockPacks(s),stockPacks(before));conserve(s);
   assert.equal(reduce(s,{type:'advance',fromScreen:14}),s);s=advance(s);
   if(customer<CUSTOMER_COUNT-1){assert.equal(s.selected.length,0);assert.equal(s.floor.flat().length,0);s=begin(s,kinds);}
  }
  assert.equal(s.screen,ENDING_SCREEN);assert.equal(advance(s),s);assert.deepEqual(reduce(s,{type:'replay'}),createInitialState());
 }
});
test('different-kind stock and floor groups merge without duplicating inventory',()=>{
 let s=start(['fish','seaweed']);const fish=packsOf(s,'fish'),weed=packsOf(s,'seaweed');
 s=stage(s,fish[0],0);assert.equal(stage(s,fish[0],2),s);
 s=stage(s,weed[0],0);assert.equal(new Set(s.floor[0].map(itemKind)).size,2);
 s=stage(s,weed[1],1);const before=s.floor[0].length+s.floor[1].length;
 s=reduce(s,{type:'move-floor',from:1,to:0});
 assert.equal(s.floor[0].length,before);assert.equal(s.floor[1].length,0);conserve(s);
});
test('individual dragging splits a bundle into another kind and into the bag',()=>{
 let s=start(['pufferfish','clownfish']);const pack=packsOf(s,'pufferfish')[0];const size=SHELL_PACKS[pack];
 s=stage(s,pack,0);s=stage(s,packsOf(s,'clownfish')[0],1);const id=s.floor[0][0];
 s=reduce(s,{type:'move-item',from:0,id,to:1});assert.equal(s.floor[0].length,size-1);
 assert.equal(new Set(s.floor[1].map(itemKind)).size,2);
 s=reduce(s,{type:'move-item',from:1,id,to:'basket'});assert.deepEqual(s.selected,[id]);conserve(s);
});
test('stock items and remaining whole packs can go straight into the bag',()=>{
 let s=start(['shell','fish']);const pack=stockPacks(s)[0],ids=availablePack(s,pack);
 s=reduce(s,{type:'stock-item',pack,id:ids[0],to:'basket'});assert.deepEqual(s.selected,[ids[0]]);
 assert.equal(reduce(s,{type:'stock-item',pack,id:ids[0],to:'basket'}),s);
 assert.equal(reduce(s,{type:'stock-item',pack,id:-1,to:0}),s);
 const before=s;s=reduce(s,{type:'basket-pack',pack});assert.deepEqual(s.selected,ids);conserve(s);
 assert.equal(reduce(s,{type:'basket-pack',pack}),s);
 assert.equal(reduce(before,{type:'stock-item',pack,id:ids[1]??ids[0],to:6}),before);
 assert.equal(reduce({...s,screen:13},{type:'basket-pack',pack:stockPacks(s)[1]}).screen,13);
 s=reduce(s,{type:'unbasket',slot:0});
 const other=stockPacks(s).find(p=>itemKind(packShells(p)[0])!==itemKind(ids[0]));
 s=reduce(s,{type:'stock-item',pack:other,id:availablePack(s,other)[0],to:0});
 assert.equal(new Set(s.floor[0].map(itemKind)).size,2);conserve(s);
 s=reduce(s,{type:'return-floor',slot:0});assert.deepEqual(availablePack(s,pack),ids);conserve(s);
});
test('returning an extracted item or bundle restores its original shelf stock',()=>{
 let s=start(['fish']);const p=stockPacks(s)[0];const size=SHELL_PACKS[p];s=stage(s,p,0);
 const id=s.floor[0][0];s=reduce(s,{type:'move-item',from:0,id,to:'shelf'});assert.deepEqual(availablePack(s,p),[id]);
 s=reduce(s,{type:'return-floor',slot:0});assert.equal(availablePack(s,p).length,size);conserve(s);
});
test('a mixed bag returns to one occupied work slot without separating kinds or losing stock',()=>{
 let s=exact(start(ITEM_KINDS));const selected=s.selected.slice();
 const pack=stockPacks(s).find(p=>availablePack(s,p).length);s=stage(s,pack,4);
 const existing=s.floor[4].slice();s=reduce(s,{type:'unbasket',slot:4});
 assert.equal(s.selected.length,0);assert.deepEqual(s.floor[4],[...existing,...selected]);
 assert.equal(s.floor.filter(group=>group.length).length,1);conserve(s);
 s=basket(s,4);assert.deepEqual(s.selected,[...existing,...selected]);conserve(s);
});
test('equal totals with wrong kinds never count as a correct order',()=>{
 for(let completed=0;completed<CUSTOMER_COUNT;completed++){
  const state={...start(),completed},order=orderFor(state),s=handOver({...state,selected:orderItems({...order,shell:order.shell+1,pufferfish:order.pufferfish-1})});
  assert.equal(s.screen,15);assert.equal(s.coins,0);
 }
});
test('wrong orders retain items and can be corrected without losing stock',()=>{
 let s=start(),order=orderFor(s);
 s=take(s,'shell',order.shell+1);s=handOver(s);assert.equal(s.screen,15);
 s=advance(s);conserve(s);s=reduce(s,{type:'unbasket',slot:0});
 for(let i=0;i<6;i++)s=reduce(s,{type:'return-floor',slot:i});s=exact(s);assert.equal(handOver(s).screen,18);conserve(s);
 let short=handOver(take(start(),'shell',1));assert.equal(short.screen,19);short=advance(short);
 for(const kind of short.kinds)short=take(short,kind,orderFor(short)[kind]-countItems(short.selected)[kind]);
 assert.equal(handOver(short).screen,22);conserve(short);
});
test('all orders distinguish short, exact and excess counts',()=>{
 for(let total=0;total<18;total++)for(const kind of DEFAULT_KINDS)for(const delta of [-1,0,1]){
  const s={...start(),completed:total%3,totalServed:total},order=orderFor(s);
  if(delta<0&&order[kind]===0)continue;
  const selected=orderItems({...order,[kind]:order[kind]+delta});
  assert.equal(handOver({...s,selected}).screen,delta<0?19:delta>0?15:14);
 }
});
test('a full floor prevents splitting and permits same-kind merging',()=>{
 let s=start(['shell']);stockPacks(s).forEach((pack,i)=>{s=stage(s,pack,i);});
 const slot=s.floor.findIndex(g=>g.length>1);assert.equal(reduce(s,{type:'split-floor',slot}),s);
 s=reduce(s,{type:'move-floor',from:0,to:1});conserve(s);
});
test('invalid actions do not mutate inventory and unchosen stock cannot be dragged',()=>{
 const s=start(['fish']);for(const slot of [-1,6,1.5,NaN]){assert.equal(stage(s,stockPacks(s)[0],slot),s);assert.equal(basket(s,slot),s);}
 for(const pack of [-1,SHELL_PACKS.length,1.5,NaN,0])assert.equal(stage(s,pack),s);
 assert.equal(stage(initialState,0),initialState);assert.equal(reduce(s,{type:'counter'}),s);
});
test('selection is required, locked during an order, and offered again on restart',()=>{
 assert.equal(initialState.screen,0);assert.equal(reduce(initialState,{type:'start'}),initialState);const selecting=arrive(initialState);assert.equal(advance(selecting),selecting);
 let s=choose(['fish','seaweed']);s=reduce(s,{type:'toggle-kind',kind:'fish'});assert.deepEqual(s.kinds,['seaweed']);
 s=reduce(s,{type:'start'});assert.equal(reduce(s,{type:'toggle-kind',kind:'shell'}),s);assert.deepEqual(reduce(s,{type:'restart'}),createInitialState(s.totalServed,completedOrdersFor(s)));
});
test('handover finishes with a pause and delivery waits for the child',()=>{
 assert.ok(transitionDelay(2)>=ORDER_MOVE_MS+800);assert.ok(transitionDelay(3)>=ORDER_MOVE_MS+600);assert.ok(transitionDelay(6)>=2000);
 for(const screen of [11,13])assert.ok(transitionDelay(screen)>=BASKET_MOVE_MS+800);assert.equal(transitionDelay(12),null);
 const s=exact(start());assert.equal(reduce(s,{type:'deliver'}),s);const ready=advance(reduce(s,{type:'counter'}));assert.equal(ready.screen,12);
 assert.deepEqual(reduce(ready,{type:'shelf'}).selected,s.selected);assert.equal(reduce(ready,{type:'deliver'}).screen,13);
});
test('portrait floor and basket targets remain separate',()=>{
 assert.equal(floorSlotAt(BASKET.x+30,BASKET.y+30),null);assert.equal(floorSlotAt(FLOOR.x-1,FLOOR.y),null);
 assert.equal(floorSlotAt(50,450),0);assert.equal(floorSlotAt(320,530),5);assert.equal(containsPoint(BASKET,130,660),true);
});

test('stock shuffles between visits and customers but stays fixed throughout one order', () => {
 const orders = new Set();
 for (let seed = 1; seed <= 100; seed++) {
  const started = reduce(choose(['shell']), {type:'start',seed});
  const s = {...started, screen:7}, packs = stockPacks(s);
  orders.add(packs.join(','));
  assert.deepEqual(stockPacks({...s,screen:4}),packs);
  assert.deepEqual(stockPacks({...s,screen:16}),packs);
  assert.deepEqual(stockPacks(stage(s,packs[0])),packs);
  assert(packs.every(p=>SHELL_PACKS[p]>=1&&SHELL_PACKS[p]<=6));
  const next=begin(advance(advance(handOver(exact(s)))),['shell']);
  assert.notDeepEqual(stockPacks(next),packs);
  conserve(stage(s,packs[0]));
 }
 assert(orders.size>50,'visits use many different permutations');
});

test('every kind excludes the exact order and stays solvable across selections, progress and random seeds',()=>{
 for(let total=0;total<21;total++)for(let mask=1;mask<32;mask++)for(let seed=0;seed<12;seed++){
  const kinds=ITEM_KINDS.filter((_,i)=>mask&(1<<i));
  const s={...start(kinds),completed:total%3,totalServed:total,stockSeed:seed};
  const packs=stockPacks(s),order=orderFor(s);
  assert.equal(packs.length,6);assert.equal(new Set(packs).size,6);
  for(const pack of packs){
   assert(SHELL_PACKS[pack]>=1&&SHELL_PACKS[pack]<=6);
   assert.notEqual(SHELL_PACKS[pack],order[itemKind(packShells(pack)[0])]);
  }
  const solved=exact(s);conserve(solved);assert.equal(handOver(solved).screen,14);
  const reward=advance(handOver(solved));assert.deepEqual(orderFor(reward),order);
  assert.deepEqual(stockPacks(reward),packs);assert.deepEqual(stockPacks(advance(handOver(take(s,kinds[0],1)))),packs);
  assert.deepEqual(orderFor(orderReviewState(reward)),order);
 }
});

test('order progression is retained on restart and retry',()=>{
 for(let total=0;total<AQUARIUM_CUSTOMER_GOAL;total++){
  const s={...start(['shell']),completed:total%3,totalServed:total};
  const restarted=reduce(s,{type:'restart'});assert.equal(orderDifficulty(restarted).min,orderDifficulty(s).min);assert.equal(orderDifficulty(restarted).max,orderDifficulty(s).max);
  const wrong=handOver(take(s,'shell',1));assert.equal(wrong.screen,19);
  assert.deepEqual(stockPacks(advance(wrong)),stockPacks(s));assert.deepEqual(orderFor(wrong),orderFor(s));
 }
});

test('three successful customers unlock exactly one item, through all five kinds', () => {
 let s=initialState;
 for(let level=0;level<5;level++){
  assert.deepEqual(unlockedKinds(s.totalServed),ITEM_KINDS.slice(0,level+1));
  for(const kind of ITEM_KINDS.slice(level+1))assert.equal(reduce(s,{type:'toggle-kind',kind}),s);
  for(let customer=0;customer<3;customer++){
   s=begin(s,[ITEM_KINDS[level]]);
   const served=s.totalServed,order=orderFor(s);
   assert.equal(order[ITEM_KINDS[level]],challengeFor(s).target);
   let wrong=handOver(take(s,ITEM_KINDS[level],1));
   assert.equal(wrong.screen,19);assert.equal(wrong.totalServed,served);
   const success=handOver(exact(s));assert.equal(success.totalServed,served);
   s=advance(success);assert.equal(s.totalServed,served+1);
   assert.equal(reduce(s,{type:'advance',fromScreen:success.screen}),s);
   assert.equal(unlockedKinds(s.totalServed).length,Math.min(5,level+1+(customer===2?1:0)));
   s=advance(s);
   if(customer<2){assert.equal(s.screen,0);assert.deepEqual(s.kinds,[]);}
  }
  if(level===4){assert.equal(s.screen,ENDING_SCREEN);assert.equal(s.coins,9);break;}
  assert.equal(s.screen,24);assert.equal(s.coins,9);
  assert.equal(newlyUnlockedKind(s.totalServed),ITEM_KINDS[level+1]);
  s=advance(s);assert.equal(s.screen,0);assert.equal(s.completed,0);
  assert.deepEqual(s.kinds,[]);assert.deepEqual(s.selected,[]);assert.equal(s.floor.flat().length,0);
 }
 assert.equal(s.totalServed,15);assert.equal(unlockedKinds(s.totalServed).length,5);
});

test('leaving or restarting retains earned progress but cannot bypass a locked kind', () => {
 for(const total of [1,2,3,7,11,12,15]){
  const saved=createInitialState(total);
  assert.equal(saved.completed,total%3);assert.equal(saved.coins,total%3*3);
  assert.deepEqual(reduce({...saved,screen:7},{type:'restart'}),saved);
  const locked=ITEM_KINDS[unlockedKinds(total).length];
  if(locked){const forged={...saved,screen:ITEM_SELECTION,kinds:[locked]};assert.equal(reduce(forged,{type:'start'}),forged);}
 }
 for(const invalid of [-1,NaN,Infinity,1.5])assert.deepEqual(createInitialState(invalid),initialState);
});

test('opened order stays visible for three seconds before continuing',()=>{
 assert.equal(transitionDelay(4),3000);
});

test('customer identity stays consistent through order, retry and reward', () => {
 for(let completed=0;completed<3;completed++){
  for(const screen of [0,1,2,3,4,7,12,13,14,15,18,19,22])assert.equal(customerIndexFor({screen,completed}),completed);
  assert.equal(customerIndexFor({screen:23,completed:completed+1}),completed);
 }
 assert.equal(customerIndexFor({screen:24,completed:3}),2);
 assert.equal(customerIndexFor(createInitialState(3)),0);
});

test('customer has time to enter and greet before the order handover',()=>{
 assert.equal(transitionDelay(0),CUSTOMER_ENTER_MS+1400);
});


test('every guest greets before receiving a blank selection notebook and returns it before reading',()=>{
 let s=createInitialState(3);
 assert.equal(s.screen,0);assert.deepEqual(s.kinds,[]);
 assert.equal(reduce(s,{type:'toggle-kind',kind:'shell'}),s);
 s=advance(s);assert.equal(s.screen,1);
 s=advance(s);assert.equal(s.screen,ORDER_INVITE);
 assert.equal(reduce(s,{type:'advance',fromScreen:1}),s);
 s=advance(s);assert.equal(s.screen,ITEM_SELECTION);
 assert.equal(transitionDelay(s.screen),null);assert.equal(advance(s),s);
 assert.equal(reduce(s,{type:'start'}),s);
 assert.equal(reduce(s,{type:'toggle-kind',kind:'clownfish'}),s);
 s=reduce(s,{type:'toggle-kind',kind:'pufferfish'});
 s=reduce(s,{type:'start',seed:123});assert.equal(s.screen,SELECTION_CLOSE);
 assert.equal(reduce(s,{type:'start'}),s);assert.equal(reduce(s,{type:'toggle-kind',kind:'shell'}),s);
 for(const next of [ORDER_RETURN,2,3,4,5,6,7]){s=advance(s);assert.equal(s.screen,next);}
 assert.deepEqual(s.kinds,['pufferfish']);const order=orderFor(s);
 s=advance(handOver(exact(s)));assert.deepEqual(orderFor(s),order);
 s=advance(s);assert.equal(s.screen,0);assert.deepEqual(s.kinds,[]);
 s=begin(s,['shell']);assert.deepEqual(s.kinds,['shell']);assert.equal(orderFor(s).pufferfish,0);
 assert.equal(s.totalServed,4);
});

test('first order shuffles every other bundle size instead of filling the tank with singles',()=>{
 const layouts=new Set();
 for(let seed=0;seed<100;seed++){
  const s={...begin(createInitialState(),['shell']),stockSeed:seed};
  const target=orderFor(s).shell;assert(target>=2&&target<=4);
  const sizes=stockPacks(s).map(p=>SHELL_PACKS[p]);
  assert.deepEqual([...new Set(sizes)].sort((a,b)=>a-b),[1,2,3,4,5,6].filter(size=>size!==target));
  layouts.add(sizes.join(','));
  assert.deepEqual(stockPacks({...s,screen:4}),stockPacks(s));
 }
 assert(layouts.size>20);
});


test('stage profiles grow, quantity seeds vary, and each guest uses only chosen kinds',()=>{
 const expected=[[2,4],[2,5],[3,5],[3,6],[4,6]];
 for(let stage=0;stage<expected.length;stage++)for(let guest=0;guest<3;guest++){
  const quantities=new Set();
  for(let seed=0;seed<100;seed++){
   const s={...start(ITEM_KINDS),completed:guest,totalServed:stage*3+guest,stockSeed:seed};
   const order=orderFor(s),d=orderDifficulty(s);
   assert.equal(d.min,expected[stage][0]);assert.equal(d.max,expected[stage][1]);
   assert.equal(Object.values(order).filter(Boolean).length,ITEM_KINDS.length);
   for(const value of Object.values(order))if(value){assert(value>=d.min&&value<=d.max);quantities.add(value);}
   assert(Object.values(order).filter(n=>n===6).length<=1);
  }
  assert.equal(quantities.size,expected[stage][1]-expected[stage][0]+1);
 }
});

test('consecutive guests avoid repeated quantities and ascending runs even across stage summaries and home returns',()=>{
 for(let seed=0;seed<50;seed++){
  let s=createInitialState();const history=[];
  for(let served=0;served<AQUARIUM_CUSTOMER_GOAL;served++){
   const kinds=unlockedKinds(served).slice();
   s=begin(s,kinds);s={...s,stockSeed:seed*100+served};
   const order=orderFor(s),last=history.at(-1),previous=history.at(-2);
   if(last){assert.notDeepEqual(order,last);for(const kind of kinds)if(order[kind]&&last[kind])assert.notEqual(order[kind],last[kind]);}
   if(served<3&&previous)assert(!(previous.shell+1===last.shell&&last.shell+1===order.shell));
   assert.deepEqual(kinds.filter(k=>order[k]>0),kinds,'every selected kind is requested');
   const reward=advance(handOver(exact(s)));
   assert.deepEqual(orderFor(reward),order);assert.deepEqual(orderFor(orderReviewState(reward)),order);
   history.push(order);const saved=completedOrdersFor(reward);assert.deepEqual(saved,history.slice(-2));
   s=advance(reward);if(s.screen===24)s=advance(s);
   assert.deepEqual(s.previousOrders,history.slice(-2));
   // Same session home/restart initialization carries recent completed orders.
   assert.deepEqual(createInitialState(s.totalServed,saved).previousOrders,s.previousOrders);
  }
 }
});

test('session store retains the last completed orders and rejects stale progress updates',()=>{
 useAquariumStore.setState({totalServed:0,previousOrders:[]});
 const s=begin(createInitialState(),['shell']),reward=advance(handOver(exact(s)));
 const history=completedOrdersFor(reward);
 useAquariumStore.getState().remember(1,history);
 useAquariumStore.getState().remember(0,[]);
 const saved=useAquariumStore.getState();assert.equal(saved.totalServed,1);assert.deepEqual(saved.previousOrders,history);
 const next=begin(createInitialState(saved.totalServed,saved.previousOrders),['shell']);
 assert.notEqual(orderFor(next).shell,history[0].shell);
 useAquariumStore.setState({totalServed:0,previousOrders:[]});
});


test('the fifteenth successful delivery ends after its reward and keeps completed history',()=>{
 let s=begin(createInitialState(14),ITEM_KINDS);
 const order=orderFor(s);
 const wrong=handOver(take(s,'shell',1));assert.equal(wrong.totalServed,14);assert.notEqual(wrong.screen,ENDING_SCREEN);
 const reward=advance(handOver(exact(s)));
 assert.equal(reward.screen,23);assert.equal(reward.totalServed,15);assert.deepEqual(orderFor(reward),order);
 const end=advance(reward);assert.equal(end.screen,ENDING_SCREEN);
 assert.deepEqual(end.previousOrders.at(-1),order);assert.deepEqual(completedOrdersFor(end),end.previousOrders);
 assert.equal(transitionDelay(ENDING_SCREEN),null);assert.equal(advance(end),end);
 assert.equal(reduce(end,{type:'restart'}),end);
 assert.deepEqual(reduce(end,{type:'replay'}),createInitialState());
 assert.equal(createInitialState(15,end.previousOrders).screen,ENDING_SCREEN);
 assert.equal(createInitialState(21).screen,ENDING_SCREEN);
 assert.equal(createInitialState(14).screen,0);
 useAquariumStore.getState().remember(15,end.previousOrders);
 useAquariumStore.getState().reset();assert.equal(useAquariumStore.getState().totalServed,0);assert.deepEqual(useAquariumStore.getState().previousOrders,[]);
});
