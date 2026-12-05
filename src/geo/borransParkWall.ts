import navigation from '../data/ambleside-navigation.json';
import {segmentDistance} from './parking';
import {displayHalfWidth} from './roadPresentation';
import type {RoadFeature} from '../types/game';

type Point = [number, number];
export const BORRANS_PARK_WALL_ID = 60111059;
export const BORRANS_PARK_CHUNK = '-1_-1';

// Beyond the 4.4 m rendered carriageway, allow a 1.8 m pavement,
// wall half-thickness and a small gap. Prototype alignment, not a survey.
const WALL_CENTRE_CLEARANCE = 6.6;
const WALL_HALF_WIDTH = .24;
const PARK_PATH_IDS = [60111104,171150703];
const blend = (x:number) => Math.max(0,Math.min(1,(x+170)/18));
const road = navigation.approaches.find(({id}) => id === 'west')!.points as Point[];
const segments = road.slice(1).map((b,i) => {
  const a = road[i], dx = b[0]-a[0], dz = b[1]-a[1], length = Math.hypot(dx,dz);
  return {a,dx,dz,length};
});

function outsideRoad(p: Point): Point {
  const weight=blend(p[0]);
  if (!weight) return p;
  let best = Infinity, nearest = p, normal: Point = [0,1];
  for (const {a,dx,dz,length} of segments) {
    if (!length) continue;
    const t = Math.max(0,Math.min(1, ((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(length*length)));
    const q: Point = [a[0]+t*dx,a[1]+t*dz];
    const d = Math.hypot(p[0]-q[0],p[1]-q[1]);
    if (d >= best) continue;
    best = d;
    nearest = q;
    // This wall is on the left (the park side) heading from Waterhead.
    normal = [dz/length,-dx/length];
  }
  const offset = (p[0]-nearest[0])*normal[0]+(p[1]-nearest[1])*normal[1];
  if (offset >= WALL_CENTRE_CLEARANCE || best >= WALL_CENTRE_CLEARANCE) return p;
  const shift = (WALL_CENTRE_CLEARANCE-offset)*weight;
  return [p[0]+normal[0]*shift,p[1]+normal[1]*shift];
}

/** Presentation alignment only; the source wall and A5075 map coordinates stay intact. */
export function mappedWallRuns(chunk: string, id: number, points: Point[], roads: readonly RoadFeature[]): [Point,Point][] {
  if (chunk !== BORRANS_PARK_CHUNK || id !== BORRANS_PARK_WALL_ID || points.length < 2) return points.slice(1).map((b,i)=>[points[i],b]);
  const paths=roads.filter(r=>PARK_PATH_IDS.includes(r.id));
  const pathPairs=paths.flatMap(path=>path.pts.slice(1).map((b,i)=>({
    a:path.pts[i],b,setback:displayHalfWidth(path)+WALL_HALF_WIDTH+.12
  })));
  const walkClear=(p:Point)=>pathPairs.every(({a,b,setback})=>segmentDistance(p[0],p[1],a,b)>=setback);
  const out: Point[] = [outsideRoad(points[0])];
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i], n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/0.9);
    for (let k=1;k<=n;k++) {
      const t=k/n;
      out.push(outsideRoad([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]));
    }
  }
  // Preserve openings where the existing park footpath meets the realigned wall.
  return out.slice(1).flatMap((b,i)=>{
    const a=out[i], mid:Point=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    return blend(mid[0]) && ![a,mid,b].every(walkClear)?[]:[[a,b]];
  });
}
