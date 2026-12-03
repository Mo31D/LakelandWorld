import {BRIDGE_HOUSE_POINT} from './stockGhyll';
import {segmentDistance} from './parking';
import type {Ground} from './surfaceGround';
import type {RoadFeature} from '../types/game';

type Point=[number,number];
export function usesBridgeHouseRoadMesh(chunkKey:string, road:RoadFeature):boolean{
 if(chunkKey!=='0_-4'||road.kind==='railway'||road.kind==='ferry')return false;
 const [x,z]=BRIDGE_HOUSE_POINT;
 return road.pts.slice(1).some((b,i)=>segmentDistance(x,z,road.pts[i],b)<61);
}

export function roadRibbonCentreline(source:Point[], step:number):Point[]{
 const result:Point[]=[];
 for(let i=0;i<source.length;i++){
  const b=source[i],a=source[i-1];if(!a){result.push(b);continue;}
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<1e-6)continue;
  const n=Math.ceil(len/step);
  for(let j=1;j<=n;j++)result.push(j===n?b:[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
 }
 return result;
}

const MIN_CLEARANCE=.058;
const sampleWeights:number[][]=[];
for(let i=0;i<=4;i++)for(let j=0;j<=4-i;j++){
 const k=4-i-j;
 if(Math.max(i,j,k)!==4)sampleWeights.push([i/4,j/4,k/4]);
}
sampleWeights.push([1/3,1/3,1/3]);
/** Sample the *rendered* terrain across the full road width, not just at its edges.
 * Keep mapped x/z, lane widths and paint UVs. A tiny local clearance accounts for
 * the road and terrain triangulations having different diagonals.
 */
export function bridgeHouseRoadRibbon(pts:Point[],halfWidth:number,ground:Ground,offset:number,
 deck?:{from:number;to:number},
){
 const across=2*Math.max(1,Math.ceil(halfWidth/.6));
 const stride=across+1;
 const positions:number[]=[],uvs:number[]=[],indices:number[]=[],centreHeights:number[]=[],lengths=[0];
 for(let i=1;i<pts.length;i++)lengths.push(lengths[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const length=lengths.at(-1)??0;
 for(let i=0;i<pts.length;i++){
  const [x,z]=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
  const unit=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
  const nx=(a[1]-b[1])/unit,nz=(b[0]-a[0])/unit;
  const bridgeY=deck?deck.from+(deck.to-deck.from)*lengths[i]/(length||1):-Infinity;
  for(let j=0;j<=across;j++){
   const u=j/across, t=(u*2-1)*halfWidth, px=x+nx*t,pz=z+nz*t;
   positions.push(px,Math.max(bridgeY,Math.max(.42,ground(px,pz))+offset),pz);
   uvs.push(u,lengths[i]/(halfWidth*2.2));
   if(i<pts.length-1&&j<across){
    const p=i*stride+j;
    indices.push(p,p+1,p+stride,p+1,p+stride+1,p+stride);
   }
  }
 }
 const lifts=new Float64Array(positions.length/3);
 for(let i=0;i<indices.length;i+=3){
  const ids=indices.slice(i,i+3),a=ids[0]*3,b=ids[1]*3,c=ids[2]*3;
  let raise=0;
  for(const [u,v,w] of sampleWeights){
   const x=positions[a]*u+positions[b]*v+positions[c]*w,z=positions[a+2]*u+positions[b+2]*v+positions[c+2]*w;
   const y=positions[a+1]*u+positions[b+1]*v+positions[c+1]*w;
   raise=Math.max(raise,ground(x,z)+MIN_CLEARANCE-y);
  }
  for(const n of ids)lifts[n]=Math.max(lifts[n],raise);
 }
 for(let i=0;i<lifts.length;i++)positions[i*3+1]+=lifts[i];
 for(let i=0;i<pts.length;i++)centreHeights.push(positions[(i*stride+across/2)*3+1]);
 return {positions,uvs,indices,centreHeights,indicesPerSection:6*across};
}
