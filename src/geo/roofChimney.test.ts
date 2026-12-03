import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {cottageRoof} from '../engine/cottageRoof';
import {roofChimneyPlacement} from '../engine/roofChimney';

function flatCap(footprint:number[][],x:number,z:number,eaves:number) {
  const shape=new THREE.Shape(footprint.map(([u,v])=>new THREE.Vector2(u,-v)));
  return new THREE.ExtrudeGeometry(shape,{depth:.2,bevelEnabled:false})
    .rotateX(-Math.PI/2).translate(x,eaves,z);
}

test('concave commercial chimney touches its actual flat cap instead of floating above it',()=>{
  const ring=[[0,0],[10,0],[10,3],[4,3],[4,8],[0,8]];
  const x=22,z=-1749,eaves=18.5,cap=flatCap(ring,x,z,eaves);
  const stack=roofChimneyPlacement(cap.getAttribute('position'),ring,x,z);
  assert.ok(stack);
  assert.ok(Math.abs(stack.bottom-(eaves+.2-.09))<1e-5);
  assert.ok(Math.abs(stack.top-(eaves+.2+1.04))<1e-5);
  assert.ok(stack.x+.34<=x+4 || stack.z+.34<=z+3,'stack may not overlap the missing corner');
  cap.dispose();
});

test('pitched cottage chimney remains embedded across the whole base',()=>{
  const ring=[[-4,-3],[4,-3],[4,3],[-4,3]];
  const x=7,z=-17, {roof,gables,height}=cottageRoof(ring,x,z,9,Math.PI/2);
  const stack=roofChimneyPlacement(roof.getAttribute('position'),ring,x,z);
  assert.ok(stack);
  for(const dx of [-stack.width/2,stack.width/2])for(const dz of [-stack.width/2,stack.width/2]){
    const surface=height([stack.x-x+dx,stack.z-z+dz]);
    assert.ok(stack.bottom<surface);
    assert.ok(stack.top>surface+.8);
  }
  roof.dispose();gables.dispose();
});

test('leaves narrow roofs without a stack if the full base cannot fit',()=>{
  const ring=[[0,0],[2,0],[2,.30],[0,.30]],cap=flatCap(ring,0,0,5);
  assert.equal(roofChimneyPlacement(cap.getAttribute('position'),ring,0,0),null);
  cap.dispose();
});

test('the Ambleside Tap Yard footprint gets a stack supported by its flat roof',()=>{
  // OSM way 239880518 in the Windermere -1_-4 tile beside Bridge House.
  const ring=[[-15.9,-15.2],[-7.1,12],[-6.1,11.7],[2.8,8.9],[11.9,5.9],[10.8,2.5],[7.1,3.7],[5.8,-.4],[3.2,.4],[.8,-6.9],[-4.6,-5.2],[-8.6,-17.5]];
  const x=-19.1,z=-1742.4,eaves=20,cap=flatCap(ring,x,z,eaves);
  const stack=roofChimneyPlacement(cap.getAttribute('position'),ring,x,z);
  assert.ok(stack);
  const oldBottom=eaves+1.95*.65-1.35/2;
  assert.ok(oldBottom>eaves+.2&&stack.bottom<eaves+.2);
  for(const dx of [-stack.width/2,stack.width/2])for(const dz of [-stack.width/2,stack.width/2]){
    const ray=new THREE.Ray(new THREE.Vector3(stack.x+dx,eaves+3,stack.z+dz),new THREE.Vector3(0,-1,0));
    const pos=cap.getAttribute('position');
    const points=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],hit=new THREE.Vector3();
    let strike=-Infinity;
    for(let i=0;i<pos.count;i+=3){
      for(let j=0;j<3;j++)points[j].fromBufferAttribute(pos,i+j);
      if(ray.intersectTriangle(points[0],points[1],points[2],false,hit))strike=Math.max(strike,hit.y);
    }
    assert.ok(Math.abs(strike-(eaves+.2))<1e-5);
  }
  cap.dispose();
});
