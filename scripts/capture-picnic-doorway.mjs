import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE);
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:900,height:620}});
 await page.goto('http://127.0.0.1:4173/?safe=1&leisure-test=1&picnic-door-capture=1',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Explore freely',exact:true}).click({timeout:150000});
 const canvas=page.getByTestId('world-renderer');
 await page.waitForFunction(()=>{const v=document.querySelector('[data-testid="world-renderer"]')?.getAttribute('data-picnic-capture');return !!v&&v!=='running';},{},{timeout:120000});
 const data=await canvas.getAttribute('data-picnic-capture');
 assert.ok(data?.startsWith('data:image/webp;base64,'),data?.slice(0,200));
 const audit=await page.evaluate(async url=>{
  const image=new Image();image.src=url;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const p=ctx.getImageData(0,0,canvas.width,canvas.height).data;
  let min=255,max=0,nonzero=0;for(let i=0;i<p.length;i+=4){const value=(p[i]+p[i+1]+p[i+2])/3;min=Math.min(min,value);max=Math.max(max,value);if(value>2)nonzero++;}
  return {width:image.width,height:image.height,contrast:max-min,nonzero:nonzero/(p.length/4)};
 },data);
 assert.deepEqual([audit.width,audit.height],[1536,1024]);
 assert.ok(audit.contrast>20&&audit.nonzero>.6,'atlas must not be blank or corrupt');
 const bytes=Buffer.from(data.split(',')[1],'base64');assert.ok(bytes.length>20000&&bytes.length<1500000,'bounded WebP size');
 await mkdir('smoke-evidence',{recursive:true});
 for(const path of ['public/assets/picnic-doorway-waterhead-hd.webp','dist/assets/picnic-doorway-waterhead-hd.webp','smoke-evidence/picnic-doorway-waterhead-hd.webp'])await writeFile(path,bytes);
 console.log('PICNIC_HD_ATLAS',JSON.stringify({...audit,bytes:bytes.length}));
}finally{await browser.close();}
