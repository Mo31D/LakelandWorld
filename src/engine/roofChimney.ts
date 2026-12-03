import type {BufferAttribute, InterleavedBufferAttribute} from 'three';

type Point=readonly number[];
const STACK_WIDTH=.68;
const CORNER_REACH=STACK_WIDTH*Math.SQRT2/2;
const EDGE_MARGIN=.07;
type RoofPositions=BufferAttribute|InterleavedBufferAttribute;

/** Find a stack position from the rendered cap, not the nominal building height.
 * A roof might be hipped, pitched, flat, or concave. The full stack base must fit
 * inside the footprint and penetrate the lowest roof corner. */
export function roofChimneyPlacement(
  position:RoofPositions,
  footprint:readonly Point[],
  originX:number,
  originZ:number,
){
  if(footprint.length<3)return null;
  const faces:Array<{ax:number;az:number;ay:number;bx:number;bz:number;by:number;cx:number;cz:number;cy:number;det:number}>=[];
  let placement:{x:number;z:number;clearance:number}|null=null;
  for(let i=0;i+2<position.count;i+=3){
    const ax=position.getX(i),az=position.getZ(i),ay=position.getY(i);
    const bx=position.getX(i+1),bz=position.getZ(i+1),by=position.getY(i+1);
    const cx=position.getX(i+2),cz=position.getZ(i+2),cy=position.getY(i+2);
    const det=(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
    if(Math.abs(det)<1e-6)continue; // vertical cap sides
    faces.push({ax,az,ay,bx,bz,by,cx,cz,cy,det});
    const x=(ax+bx+cx)/3,z=(az+bz+cz)/3;
    const lx=x-originX,lz=z-originZ;
    let clearance=Infinity;
    for(let j=0;j<footprint.length;j++){
      const [px,pz]=footprint[j],[qx,qz]=footprint[(j+1)%footprint.length];
      const dx=qx-px,dz=qz-pz,len2=dx*dx+dz*dz;
      const t=len2>0?Math.max(0,Math.min(1,((lx-px)*dx+(lz-pz)*dz)/len2)):0;
      clearance=Math.min(clearance,Math.hypot(lx-px-dx*t,lz-pz-dz*t));
    }
    if(clearance>=CORNER_REACH+EDGE_MARGIN&&(!placement||clearance>placement.clearance))placement={x,z,clearance};
  }
  if(!placement)return null;
  const heightAt=(x:number,z:number)=>{
    let height=-Infinity;
    for(const {ax,az,ay,bx,bz,by,cx,cz,cy,det} of faces){
      const u=((x-ax)*(cz-az)-(z-az)*(cx-ax))/det;
      const v=((bx-ax)*(z-az)-(bz-az)*(x-ax))/det;
      if(u>=-1e-5&&v>=-1e-5&&u+v<=1+1e-5)height=Math.max(height,ay+u*(by-ay)+v*(cy-ay));
    }
    return height;
  };
  const {x,z}=placement;
  const heights:number[]=[];
  for(const dx of [-STACK_WIDTH/2,0,STACK_WIDTH/2])
    for(const dz of [-STACK_WIDTH/2,0,STACK_WIDTH/2])heights.push(heightAt(x+dx,z+dz));
  if(!heights.every(Number.isFinite))return null;
  const bottom=Math.min(...heights)-.09,top=Math.max(...heights)+1.04;
  return {x,z,width:STACK_WIDTH,bottom,top};
}
