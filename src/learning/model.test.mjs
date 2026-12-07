import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, startTask, recordCheck, observe, finishTask, balance, purchase, decodeData, comparison, summarize, hasNewRecords } from './model.ts';
import { registerHooks } from 'node:module';
registerHooks({ resolve(specifier, context, nextResolve) { return nextResolve(specifier === './model' && context.parentURL?.endsWith('/learning/repository.ts') ? './model.ts' : specifier, context); } });
const { createRepository } = await import('./repository.ts');
const start = (d, id, game='repairman') => startTask(d, { id, game, title: id, level: `${game}-1`, startedAt: 100 });
const complete = (d, id, game='repairman') => finishTask(recordCheck(start(d,id,game),id,{skill:'test',correct:true,key:'correct'}),id,200);
const funded = () => complete(complete(complete(emptyData(),'repair','repairman'),'word','mart'),'order','fruitstore');

test('game balances sum to home wallet and completion callbacks pay only once',()=>{
 const d=funded();assert.equal(balance(d),13);assert.equal(balance(d,'repairman'),5);assert.equal(balance(d,'mart'),5);assert.equal(balance(d,'fruitstore'),3);
 assert.equal(finishTask(d,'repair',210),d);assert.equal(recordCheck(d,'repair',{skill:'test',correct:true}),d);
 let unfinished=start(d,'incomplete');assert.equal(finishTask(unfinished,'incomplete',200),unfinished);
 unfinished=recordCheck(unfinished,'incomplete',{skill:'test',correct:false});assert.equal(finishTask(unfinished,'incomplete',200),unfinished);
});
test('success checks deduplicate but distinct mistakes and observed actions stay counted',()=>{
 let d=start(emptyData(),'a');d=recordCheck(d,'a',{skill:'shape',correct:true,key:'piece1'});const once=d;assert.equal(recordCheck(d,'a',{skill:'shape',correct:true,key:'piece1'}),once);
 d=recordCheck(d,'a',{skill:'shape',correct:false});d=recordCheck(d,'a',{skill:'shape',correct:false});d=observe(d,'a','retry');d=finishTask(d,'a',200);
 const s=summarize(d.tasks);assert.equal(s.attempts,3);assert.equal(s.rate,33);assert.equal(s.observations.retry,1);
});
test('10 coin purchase consumes oldest lots across wallets and atomically creates snapshot',()=>{
 const d=funded();const result=purchase(d,'repairman',300);assert.equal(result.reason,undefined);assert.equal(balance(result.data),3);assert.equal(balance(result.data,'repairman'),0);assert.equal(balance(result.data,'mart'),0);assert.equal(balance(result.data,'fruitstore'),3);
 assert.deepEqual(result.report.spent.map(s=>[s.game,s.amount]),[['repairman',5],['mart',5]]);assert.equal(result.report.tasks.length,1);assert.equal(balance(d),13);assert.notEqual(result.report.tasks[0],d.tasks[0]);assert.deepEqual(decodeData(JSON.stringify(result.data)),result.data);
});
test('same report is free to reopen; new completion is required for another purchase',()=>{
 const purchased=purchase(funded(),'repairman',300);const same=purchase(purchased.data,'repairman',310);assert.equal(same.reason,'already-owned');assert.equal(same.report.id,purchased.report.id);assert.equal(same.data,purchased.data);
 let d=complete(purchased.data,'new1');d=complete(d,'new2');assert(hasNewRecords(d,'repairman'));const updated=purchase(d,'repairman',400);assert.equal(updated.data.reports.length,2);assert.equal(updated.report.tasks.length,3);assert.equal(updated.data.reports[0].tasks.length,1);assert.equal(balance(updated.data),3);
});
test('insufficient coins and absent records never charge or create a report',()=>{
 const one=complete(emptyData(),'a');const low=purchase(one,'repairman',300);assert.equal(low.reason,'insufficient');assert.equal(low.data,one);
 const none=purchase(one,'mart',300);assert.equal(none.reason,'no-records');assert.equal(none.data,one);
});
test('unfinished sessions are excluded from reports and reopening finished sessions pays nothing',()=>{
 let d=funded();d=recordCheck(start(d,'unfinished'),'unfinished',{skill:'shape',correct:false});const p=purchase(d,'repairman',300);assert.equal(p.report.tasks.length,1);assert.equal(p.report.tasks[0].id,'repair');assert.equal(finishTask(p.data,'repair',400),p.data);
});
test('comparison requires six completions at the same difficulty, not just six mixed tasks',()=>{
 let d=emptyData();for(let i=0;i<5;i++)d=complete(d,`a${i}`);assert.equal(comparison(d.tasks),null);
 d=complete(d,'a5');assert(comparison(d.tasks));assert.equal(comparison(d.tasks.map((t,i)=>({...t,level:`level${i}`}))),null);
});
test('damaged or future-version data is rejected without silently resetting earned coins',()=>{
 for(const raw of ['{','{}',JSON.stringify({...funded(),version:2}),JSON.stringify({...funded(),lots:[{taskId:'repair',game:'repairman',earned:5,remaining:-1,at:200}]})])assert.throws(()=>decodeData(raw));
 assert.deepEqual(decodeData(null),emptyData());
});
function storage(initial) {
 let raw=JSON.stringify(initial),fail=false;
 let queue=Promise.resolve();
 return { read:async()=>raw, write:async value=>{if(fail)throw Error('disk full');raw=value;}, lock:fn=>{const p=queue.then(fn);queue=p.catch(()=>{});return p;}, fail:()=>{fail=true;}, restore:()=>{fail=false;} };
}
test('concurrent tabs cannot double-spend or buy the same snapshot twice',async()=>{
 const s=storage(funded());const a=createRepository(s),b=createRepository(s);
 const mutation=game=>data=>{const r=purchase(data,game,300);return {data:r.data,value:r.reason};};
 const results=await Promise.all([a.run(mutation('repairman')),b.run(mutation('repairman')),a.run(mutation('mart'))]);
 assert.deepEqual(results.map(r=>r.value),[undefined,'already-owned','insufficient']);const d=await a.load();assert.equal(d.reports.length,1);assert.equal(balance(d),3);
});
test('failed purchase write leaves both balance and report inventory unchanged and retry is safe',async()=>{
 const s=storage(funded());const repo=createRepository(s);s.fail();const buy=data=>{const result=purchase(data,'repairman',300);return {data:result.data,value:result.report};};
 await assert.rejects(repo.run(buy),/disk full/);assert.equal(balance(await repo.load()),13);assert.equal((await repo.load()).reports.length,0);
 s.restore();await repo.run(buy);assert.equal(balance(await repo.load()),3);assert.equal((await repo.load()).reports.length,1);
});
test('event commits merge with latest persisted revision instead of overwriting another tab',async()=>{
 const s=storage(emptyData()),a=createRepository(s),b=createRepository(s);
 await Promise.all([a.run(data=>({data:complete(data,'one'),value:null})),b.run(data=>({data:complete(data,'two','mart'),value:null}))]);
 assert.equal(balance(await a.load()),10);assert.equal((await a.load()).tasks.length,2);
});
