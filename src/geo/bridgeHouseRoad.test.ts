import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roadRibbonCentreline,bridgeHouseRoadRibbon,usesBridgeHouseRoadMesh} from './bridgeHouseRoad';
import {triangleGround} from './surfaceGround';
import type {WorldChunkData} from '../types/game';
const chunk:WorldChunkData=JSON.parse(readFileSync(new URL('../../public/regions/windermere/chunks/0_-4.json',import.meta.url),'utf8'));
test('the mapped Rydal Road and its deck use the local correction without changing OSM anchors',()=>{
 for(const id of [4600159,239880513,239880514,770586852]){
  const road=chunk.roads.find(r=>r.id===id)!;
  assert.ok(usesBridgeHouseRoadMesh(chunk.key,road));
  assert.ok(!usesBridgeHouseRoadMesh('0_-2',road));
  const sampled=roadRibbonCentreline(road.pts,.62);
  for(const p of road.pts)assert.ok(sampled.includes(p));
  assert.ok(sampled.slice(1).every((p,i)=>Math.hypot(p[0]-sampled[i][0],p[1]-sampled[i][1])<=.620001));
 }
});
test('local road clears higher terrain between edges without remapping lanes',()=>{
 const ground=(x:number,z:number)=>4+Math.max(0,1.8-Math.abs(x-1.6)*1.4-Math.abs(z-1.1));
 const pts=roadRibbonCentreline([[0,0],[0,6]],.62);
 const r=bridgeHouseRoadRibbon(pts,4.4,ground,.12);
 const position={count:r.positions.length/3,getX:(i:number)=>r.positions[i*3],getY:(i:number)=>r.positions[i*3+1],getZ:(i:number)=>r.positions[i*3+2]};
 const surface=triangleGround(position,{count:r.indices.length,getX:(i:number)=>r.indices[i]});
 for(let z=.05;z<6;z+=.11)for(let x=-4.39;x<4.4;x+=.13)
  assert.ok(surface(x,z)!>ground(x,z),`${x},${z}`);
 assert.equal(surface(4.5,3),undefined);
 assert.equal(r.indices.length,(pts.length-1)*r.indicesPerSection);
});
test('road deck stays above a carved channel and registers true centre walking height',()=>{
 const r=bridgeHouseRoadRibbon([[-4,0],[0,0],[4,0]],1.6,(x)=>Math.abs(x)<2?-2:1.5,.12,{from:1.62,to:1.72});
 assert.ok(Math.abs(r.centreHeights[1]-1.67)<.001);
 assert.equal(r.centreHeights[0],1.62);
 assert.equal(r.centreHeights[2],1.72);
});
