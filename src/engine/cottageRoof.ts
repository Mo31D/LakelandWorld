import * as THREE from 'three';

type Point=readonly number[];

/** Split the triangulated footprint along its long axis. Both roof planes
 * stay within the polygon, including narrow yards on concave terraces. */
export function cottageRoof(points:readonly Point[],cx:number,cz:number,eaves:number,yaw:number){
  const nx=Math.cos(yaw),nz=-Math.sin(yaw);
  const across=(p:Point)=>p[0]*nx+p[1]*nz;
  const values=points.map(across);
  const lo=Math.min(...values),hi=Math.max(...values),mid=(lo+hi)/2;
  const half=Math.max(.01,(hi-lo)/2),rise=Math.min(3.8,half*.63);
  const offset=(p:Point)=>across(p)-mid;
  const h=(p:Point)=>eaves+rise*Math.max(0,1-Math.abs(offset(p))/half);
  const cross=(a:Point,b:Point)=>{
    const t=offset(a)/(offset(a)-offset(b));
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  };
  const positions:number[]=[],uv:number[]=[];
  const vertex=(p:Point,y:number)=>{positions.push(cx+p[0],y,cz+p[1]);uv.push(p[0]/3,p[1]/3);};
  const tris=THREE.ShapeUtils.triangulateShape(points.map(p=>new THREE.Vector2(p[0],p[1])),[]);
  for(const tri of tris)for(const side of [-1,1]){
    const clipped:Point[]=[];
    for(let i=0;i<3;i++){
      const a=points[tri[i]],b=points[tri[(i+1)%3]];
      if(side*offset(a)>=0)clipped.push(a);
      if(offset(a)*offset(b)<0)clipped.push(cross(a,b));
    }
    for(let i=1;i+1<clipped.length;i++){
      // Earcut yields counterclockwise XY indices; reverse for upward XZ normals.
      for(const p of [clipped[0],clipped[i+1],clipped[i]])vertex(p,h(p));
    }
  }
  const geom=(p:number[],u:number[])=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.computeVertexNormals();return g;
  };
  const roof=geom(positions,uv);
  const wall:number[]=[],wallUv:number[]=[];
  const positive=THREE.ShapeUtils.area(points.map(p=>new THREE.Vector2(p[0],p[1])))>0;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    const line=offset(a)*offset(b)<0?[a,cross(a,b),b]:[a,b];
    for(let j=1;j<line.length;j++){
      const p=positive?line[j]:line[j-1],q=positive?line[j-1]:line[j];
      if(Math.max(h(p),h(q))-eaves<.005)continue;
      for(const [pt,y] of [[p,eaves],[q,eaves],[q,h(q)],[p,eaves],[q,h(q)],[p,h(p)]] as const){
        wall.push(cx+pt[0],y,cz+pt[1]);wallUv.push((pt[0]+pt[1])/3,y/3);
      }
    }
  }
  return {roof,gables:geom(wall,wallUv),height:h};
}
