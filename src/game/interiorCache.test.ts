import test from 'node:test';
import assert from 'node:assert/strict';
import {InteriorCache} from '../engine/interiorCache';
test('concurrent preparation and repeat visits reuse one room until eviction',async()=>{
 const cache=new InteriorCache<{dispose():void}>();let builds=0,disposals=0;
 const load=async()=>{builds++;return {dispose(){disposals++;}};};
 const first=cache.get(load),second=cache.get(load);
 assert.equal(first,second);assert.equal(cache.state,'loading');
 assert.equal(await first,await cache.get(load));assert.equal(builds,1);assert.equal(cache.state,'ready');
 cache.clear();cache.clear();assert.equal(disposals,1);assert.equal(cache.state,'empty');
 await cache.get(load);assert.equal(builds,2);cache.clear();assert.equal(disposals,2);
});
test('a stale completion is disposed and cannot replace the next room',async()=>{
 const cache=new InteriorCache<{dispose():void}>();let resolve!:(room:{dispose():void})=>void,staleDisposed=0;
 const first=cache.get(()=>new Promise(r=>{resolve=r;}));const rejected=assert.rejects(first,{name:'AbortError'});
 await Promise.resolve();cache.clear();
 const room={dispose(){}};assert.equal(await cache.get(async()=>room),room);
 resolve({dispose(){staleDisposed++;}});await rejected;assert.equal(staleDisposed,1);
 assert.equal(await cache.get(async()=>{throw Error('unexpected reload');}),room);cache.clear();
});
test('failure is retryable',async()=>{
 const cache=new InteriorCache<{dispose():void}>();await assert.rejects(cache.get(async()=>{throw Error('offline');}));
 assert.equal(cache.state,'empty');await cache.get(async()=>({dispose(){}}));assert.equal(cache.state,'ready');cache.clear();
});
