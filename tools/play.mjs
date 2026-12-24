// Dev driver: node tools/play.mjs <name> [WxH] <<< "js steps"; each `await shot('x')` writes a full-page capture.
import {open} from './bake/serve.mjs';import {build} from 'vite';import fs from 'fs';
const [name,size='844x390',nob]=process.argv.slice(2);const [width,height]=size.split('x').map(Number);if(!nob)await build({logLevel:'error',root:process.cwd()});
const o=await open('dist/index.html?dev=1'+(process.env.PLACE?'&place='+process.env.PLACE:process.env.SEA?'&place=ocean':''),{viewport:{width,height},ctx:{hasTouch:true,deviceScaleFactor:1.3}});await o.pg.waitForFunction('window.ready',null,{timeout:100000});const t0=Date.now();
const shot=async n=>{await o.pg.evaluate('G.draw()');await o.pg.screenshot({path:`/tmp/v/${name}_${n}.jpg`,type:'jpeg',quality:90});console.log('shot',n,((Date.now()-t0)/1000).toFixed(1)+'s')};
const ev=(f,a)=>o.pg.evaluate(f,a);const src=fs.readFileSync(0,'utf8');try{await (new (Object.getPrototypeOf(async()=>{}).constructor)('shot','ev','pg',src))(shot,ev,o.pg)}catch(e){console.log('FAIL',e.message.slice(0,1500))}await o.close();
