import test from 'node:test';
import assert from 'node:assert/strict';
import chunk from '../../public/regions/windermere/chunks/-1_-1.json';
import navigation from '../data/ambleside-navigation.json';
import {busFits,busPose,busRoute,stepBus} from '../game/busMotion';
import {highestSolid,wallCollider,type Point} from '../game/buildingCollision';
import {segmentDistance} from './parking';
import {BORRANS_PARK_WALL_ID,mappedWallRuns} from './borransParkWall';
import type {RoadFeature} from '../types/game';

const mapped = chunk.walls.find(w=>w.id===BORRANS_PARK_WALL_ID)!.pts as Point[];
const roads=chunk.roads as RoadFeature[];
const original:[Point,Point][]=mapped.slice(1).map((b,i)=>[mapped[i],b]);
const route = busRoute(navigation.approaches.find(r=>r.id==='west')!.points);
const corrected = mappedWallRuns(chunk.key,BORRANS_PARK_WALL_ID,mapped,roads);
function clearance(p:[Point,Point][]) {
  const walls=p.map(([a,b])=>wallCollider(a,b,.48,1,1));
  return (x:number,z:number)=>!Number.isFinite(highestSolid(walls,x,z,.12));
}

test('Borrans Park: the original wall reproduces the reported bus collision',()=>{
  assert.equal(busFits(busPose(route,{distance:300,lane:1.85,dir:1,speed:0}),clearance(original)),false);
});

test('the full bus hull clears the wall at all steering offsets in both directions',()=>{
  const clear=clearance(corrected);
  for (const dir of [1,-1] as const) {
    for(const lane of [1.55,1.85,2.15,2.45]) {
      for(let distance=280;distance<=430;distance+=.15) {
        assert.ok(busFits(busPose(route,{distance,lane,dir,speed:0}),clear),`blocked at ${distance.toFixed(2)} m, ${lane} m offset, dir ${dir}`);
      }
    }
    let bus={distance:dir===1?280:430,lane:1.85,speed:0,dir};
    for(let i=0;i<1200;i++)bus=stepBus(route,bus,.6,0,1/30,clear);
    assert.ok(dir===1?bus.distance>430:bus.distance<280);
  }
});

test('other walls and mapped data stay intact; the relocated wall is still solid',()=>{
  assert.deepEqual(mappedWallRuns('-2_-1',BORRANS_PARK_WALL_ID,mapped,roads),original);
  assert.deepEqual(mappedWallRuns(chunk.key,999,mapped,roads),original);
  assert.deepEqual(mapped.at(-1),[-36.7,-477.5]);
  const [[x,z]]=corrected.find(([[x]])=>x>-83&&x<-78)!;
  assert.equal(clearance(corrected)(x,z),false);
});

test('the wall does not close the park footpath in the corrected stretch',()=>{
  const path=roads.find(x=>x.id===60111104)!.pts;
  const starts=path.slice(0,-1);
  for(const [a,b] of corrected){
    const mid:Point=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    if(mid[0]<=-170)continue;
    for(const [x,z] of [a,mid,b]){
      assert.ok(starts.every((p,i)=>segmentDistance(x,z,p,path[i+1])>=1.4));
    }
  }
});
