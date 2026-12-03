import test from 'node:test';
import assert from 'node:assert/strict';
import {cottageRoof} from '../engine/cottageRoof';

test('pitched cottage roof covers the L-shaped plan in either winding without covering the courtyard',()=>{
  const footprint=[[0,0],[8,0],[8,3],[4,3],[4,6],[0,6]];
  for(const ring of [footprint,[...footprint].reverse()]){
    const {roof,gables,height}=cottageRoof(ring,0,0,6,Math.PI/2);
    const p=roof.getAttribute('position');
    let area=0;
    for(let i=0;i<p.count;i+=3){
      const x=[0,1,2].map(j=>p.getX(i+j)),z=[0,1,2].map(j=>p.getZ(i+j));
      const normal=(z[1]-z[0])*(x[2]-x[0])-(x[1]-x[0])*(z[2]-z[0]);
      assert.ok(normal>=0);area+=normal/2;
      assert.ok((x[0]+x[1]+x[2])/3<=4||(z[0]+z[1]+z[2])/3<=3);
    }
    assert.ok(Math.abs(area-36)<.00001);
    assert.ok(height([2,3])>height([2,0])+1);
    assert.ok(gables.getAttribute('position').count>0);
    roof.dispose();gables.dispose();
  }
});
