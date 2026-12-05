import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SHELF_SECTIONS,SHOP_ORIGIN,type ShopProduct} from '../data/picnicCatalogue';

// Shelf tickets and pack fronts share one texture and one draw call.
// The linked pack shots remain on the shop's server. The printed ticket is
// available immediately and remains readable if an image is unavailable.
export function createPicnicDisplay(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=1024;
  const ctx=canvas.getContext('2d')!;
  const cell=128,columns=8;
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const tiles=new Map<string,number>();
  const faces:THREE.BufferGeometry[]=[];
  const requests=new Set<HTMLImageElement>();
  const queue:Array<{url:string;x:number;y:number}>=[];
  let disposed=false,uploadTimer:ReturnType<typeof setTimeout>|undefined,pumpTimer:ReturnType<typeof setTimeout>|undefined;
  const economy=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection;
  const allowPhotos=!economy?.saveData&&!['2g','slow-2g'].includes(economy?.effectiveType??'');
  const abortImages=()=>{
    disposed=true;queue.length=0;clearTimeout(uploadTimer);clearTimeout(pumpTimer);
    for(const image of requests){image.onload=null;image.onerror=null;image.removeAttribute('src');}
    requests.clear();
  };
  // Only two photo requests in flight, and at most one full atlas upload per 180 ms.
  function pump(){
    if(disposed)return;
    while(requests.size<2&&queue.length){
      const {url,x,y}=queue.shift()!,img=new Image();
      img.crossOrigin='anonymous';img.decoding='async';requests.add(img);
      const finish=()=>{requests.delete(img);img.onload=null;img.onerror=null;pump();};
      img.onerror=finish;
      img.onload=()=>{
        if(!disposed&&img.width>0&&img.height>0){
          const scale=Math.min(124/img.width,124/img.height);
          try{ctx.fillStyle='#faf8f0';ctx.fillRect(x+2,y+2,124,124);ctx.drawImage(img,x+64-img.width*scale/2,y+64-img.height*scale/2,img.width*scale,img.height*scale);
            if(uploadTimer===undefined)uploadTimer=setTimeout(()=>{uploadTimer=undefined;if(!disposed)texture.needsUpdate=true;},180);
          }catch{/* Keep the printed ticket. */}
        }
        finish();
      };
      img.src=url;
    }
  }
  texture.addEventListener('dispose',abortImages);
  function tile(key:string,title:string,photo?:string){
    const cached=tiles.get(key);
    if(cached!==undefined)return cached;
    const index=tiles.size;
    const x=index%columns*cell,y=Math.floor(index/columns)*cell;
    tiles.set(key,index);
    ctx.fillStyle='#ede9da';ctx.fillRect(x,y,cell,cell);
    ctx.fillStyle='#285245';ctx.fillRect(x+4,y+4,cell-8,cell-8);
    ctx.fillStyle='#faf7ed';ctx.textAlign='center';
    const words=title.split(' '),split=Math.ceil(words.length/2);
    if(photo){
      ctx.font='bold 19px Georgia';ctx.fillText(words.slice(0,split).join(' '),x+64,y+61,113);
      ctx.fillText(words.slice(split).join(' '),x+64,y+85,113);
    }else{
      ctx.save();ctx.translate(x+64,y+66);ctx.scale(1,2.9);
      ctx.font='bold 13px Georgia';ctx.textBaseline='middle';ctx.fillText(title,0,0,114);ctx.restore();
    }
    if(photo&&allowPhotos)queue.push({url:SHOP_ORIGIN+photo,x,y});
    return index;
  }
  function face(index:number,pos:THREE.Vector3,q:THREE.Quaternion,w:number,h:number){
    const g=new THREE.PlaneGeometry(w,h);
    const uv=g.getAttribute('uv'),u=index%columns,v=Math.floor(index/columns);
    for(let i=0;i<uv.count;i++)uv.setXY(i,(u+.02+uv.getX(i)*.96)/columns,1-(v+.98-uv.getY(i)*.96)/columns);
    g.applyQuaternion(q);g.translate(pos.x,pos.y,pos.z);faces.push(g);
  }
  // Limit image downloads to a small, stable assortment from the catalogue.
  const examples:Record<string,ShopProduct[]>=Object.fromEntries(SHELF_SECTIONS.map(s=>[
    s.id,(s.id==='drinks'?[2,4,5]:s.id==='gifts'?[0,4]:s.id==='toys'?[0,6]:s.id==='mint'?[0,1,2]:[0,1]).map(i=>s.products[i])
  ]));
  return {
    product(section:string,index:number,pos:THREE.Vector3,q:THREE.Quaternion,w:number,h:number){
      const range=examples[section],product=range[index%range.length];
      face(tile(product.id,product.name,product.image),pos,q,w,h);
      return product.id;
    },
    build(){
      const signs:[string,number,number,number,number][]=[
        ['Kendal Mint Cake',2.3,2.36,-3.86,0],['Chilled drinks',-.08,2.46,-3.88,0],
        ['Gifts & keepsakes',-2.36,2.31,-3.85,0],['Toys & gifts',3.86,2.21,-1.24,-Math.PI/2],
        ['Coffee',-3.89,2.30,-2.75,Math.PI/2]
      ];
      for(const [name,x,y,z,yaw] of signs){
        face(tile(name,name),new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),.85,.29);
      }
      const combined=mergeGeometries(faces);
      faces.forEach(g=>g.dispose());
      if(queue.length)pumpTimer=setTimeout(pump,0);
      return new THREE.Mesh(combined,new THREE.MeshStandardMaterial({map:texture,roughness:.87}));
    }
  };
}
