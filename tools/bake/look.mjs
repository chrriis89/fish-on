import {open} from './serve.mjs';import fs from 'fs';
const o=await open('tools/bake/bake.html');await o.pg.waitForFunction('window.ready');
const r=await o.pg.evaluate(async()=>{const g=await gl.loadAsync('/tools/bake/dl/a/pine.glb');const p=g.parser,n=p.json.images.length;const out=[];for(let i=0;i<p.json.textures.length;i++){const t=await p.getDependency('texture',i);out.push([i,t.image.width,texURL(t,256,256,'image/png')])}
 const names=p.json.images.map((x,i)=>i+':'+(x.name||'')).join(' ');return{out,names,ex:JSON.stringify(p.json.asset.extras).slice(0,1500),sc:JSON.stringify(p.json.nodes.filter(n=>n.mesh!=null).map(n=>[n.mesh,n.scale&&+n.scale[0].toPrecision(3)])).slice(0,2600)}});
console.log(r.names,r.ex,r.sc);fs.mkdirSync('/tmp/v/t',{recursive:true});for(const[i,w,u]of r.out)fs.writeFileSync(`/tmp/v/t/${String(i).padStart(2,0)}_${w}.png`,Buffer.from(u.split(',')[1],'base64'));await o.close();
