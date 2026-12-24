// node tools/shot.mjs out "x,y,z,tx,ty,tz[,fov]@preset" ... : renders still frames of the page
import {open} from './bake/serve.mjs';import {build} from 'vite';import fs from 'fs';
const [out,...v]=process.argv.slice(2);await build({logLevel:'error',root:process.cwd()});
const o=await open('dist/index.html',{viewport:{width:1120,height:520}});await o.pg.waitForFunction('window.ready',null,{timeout:90000});let i=0;
for(const s of v){const[c,p]=s.split('@');if(p)await o.pg.evaluate(p=>setP(p),p);const t=Date.now();const r=await o.pg.evaluate(a=>{const i=view(...a);return[i,document.getElementById('gl').toDataURL('image/jpeg',.9)]},c.split(',').map(Number));console.log(r[0],Date.now()-t,'ms');fs.writeFileSync(`/tmp/v/${out}${i++}.jpg`,Buffer.from(r[1].split(',')[1],'base64'))}
await o.close();
