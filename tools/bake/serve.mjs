// tiny static server + headless chrome driver for the bake pages
import http from 'http';import fs from 'fs';import path from 'path';import {createRequire} from 'module';
const require=createRequire('/opt/node22/lib/node_modules/x.js');export const {chromium}=require('playwright');
const root=path.resolve(import.meta.dirname,'../..');
const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.css':'text/css'};
export async function open(page,opts={}){const s=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});r.end(d)})}).listen(0);
const port=s.address().port;const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:opts.viewport||{width:800,height:600},...(opts.ctx||{})});const pg=await c.newPage();pg.on('console',m=>console.log('[pg]',m.text().slice(0,1500)));pg.on('pageerror',e=>console.log('[ERR]',e.message.slice(0,1500)));
await pg.goto(`http://localhost:${port}/${page}`);return{pg,b,port,close:async()=>{await b.close();s.close()}}}
