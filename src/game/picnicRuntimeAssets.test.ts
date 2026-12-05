import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isolateJ9Stock,picnicAssets} from '../../scripts/picnic-bundle.mjs';

function glb(bytes:Buffer){
  assert.equal(bytes.readUInt32LE(0),0x46546c67);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const end=20+bytes.readUInt32LE(12);
  return {doc:JSON.parse(bytes.toString('utf8',20,end)),bin:bytes.subarray(end+8)};
}
function visibleFreezer(bytes:Buffer){
  const {doc,bin}=glb(bytes);
  const attribute=(i:number)=>{
    const {bufferView,...accessor}=doc.accessors[i],view=doc.bufferViews[bufferView];
    const start=view.byteOffset??0;
    return {accessor,bytes:bin.subarray(start,start+view.byteLength)};
  };
  return doc.scenes[doc.scene].nodes
    .map((i:number)=>doc.nodes[i]).filter((node:{name:string})=>node.name.startsWith('j9-stock__'))
    .map(({mesh,...node}:any)=>({node,primitives:doc.meshes[mesh].primitives
      .map(({material,indices,attributes,...rest}:any)=>({...rest,material:doc.materials[material],
        indices:attribute(indices),attributes:Object.fromEntries(Object.entries(attributes).map(([k,i])=>[k,attribute(i as number)]))}))}));
}
test('on-entry J9 asset keeps all visible freezer geometry and materials without hidden proxy stock',()=>{
  const root='assets/lakeside-picnic-v4/';
  const source=readFileSync(new URL('../../'+root+'Lakeside_Picnic_Sample_Stock.glb',import.meta.url));
  const files=picnicAssets(),metadata=JSON.parse(files.get(root+'interior-bundle.json')!.toString('utf8'));
  const deployed=files.get(root+metadata.sampleStock)!;
  assert.deepEqual(deployed,isolateJ9Stock(source));
  assert.equal(files.has(root+'Lakeside_Picnic_Sample_Stock.glb'),false);
  assert.ok(deployed.length<source.length*.05);
  assert.equal(glb(deployed).doc.nodes.length,10);
  assert.deepEqual(visibleFreezer(deployed),visibleFreezer(source));
});
