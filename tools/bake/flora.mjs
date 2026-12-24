import {open} from './serve.mjs';import fs from 'fs';
fs.copyFileSync('/tmp/v/bough.png','/tmp/dl/a/bough.png');
const o=await open('tools/bake/bake.html');await o.pg.waitForFunction('window.ready');
const r=await o.pg.evaluate(async()=>{
const {Tree}=await import('ez');const {DRACOLoader}=await import('three/addons/loaders/DRACOLoader.js');gl.setDRACOLoader(new DRACOLoader().setDecoderPath('/node_modules/three/examples/jsm/libs/draco/'));
let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647},rr=(a,b)=>a+(b-a)*rnd();
const V=THREE.Vector3;const tl=new THREE.TextureLoader();const A='/tools/bake/dl/';const tex=async(u,srgb)=>{const t=await tl.loadAsync(A+u);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
const boughT=await tex('a/bough.png');const barkP=await tex('ez/package/src/lib/assets/bark/pine_color_1k.jpg');
// ---- spruce
function spruce(H,Rad,taper,whorl,droop){const L={p:[],n:[],u:[],a:[],i:[]},T={p:[],n:[],u:[],a:[],i:[]};
 const seg=9,rows=8;for(let y=0;y<=rows;y++)for(let k=0;k<=seg;k++){const t=y/rows,an=k/seg*Math.PI*2,rad=(.018*H*(1-t)+.012)*(1+.5*Math.exp(-t*30));T.p.push(Math.cos(an)*rad,t*H*.985-.3*(y==0),Math.sin(an)*rad);T.n.push(Math.cos(an),0,Math.sin(an));T.u.push(k/seg*2,t*H*.35);T.a.push(.35+.5*Math.max(0,1-t*6));}
 for(let y=0;y<rows;y++)for(let k=0;k<seg;k++){const a=y*(seg+1)+k,b=a+seg+1;T.i.push(a,b,a+1,b,b+1,a+1)}
 let y=H*rr(.06,.09),ang=0;while(y<H*.985){const t=y/H;const prof=Math.pow(1-t,taper)*(t<.12?.75+t*2:1);const n=Math.round(t>.93?4:whorl);for(let b=0;b<n;b++){ang+=2.399963;const len=Math.max(.28,Rad*prof*rr(.78,1.15));const wid=len*.52;const pitch=(t>.8?.55-(1-t)*1.2:.12-droop*(1-t))+rr(-.08,.08);const dir=new V(Math.cos(ang),0,Math.sin(ang)),side=new V(-dir.z,0,dir.x);const roll=rr(-.35,.35);
   const base=L.p.length/3;const S=3;let px=0,py=0,pt=pitch;for(let s=0;s<=S;s++){const u=s/S;const cx=dir.clone().multiplyScalar(px);const up=y+py;
     for(let k=-1;k<=1;k++){const w=wid*.5*k;const sag=-Math.abs(k)*wid*(.20+.05*u);const p=new V(cx.x+side.x*w*Math.cos(roll),up+sag+w*Math.sin(roll),cx.z+side.z*w*Math.cos(roll));L.p.push(p.x,p.y,p.z);const nn=new V(p.x,Math.max(.25,Rad*.35),p.z).normalize().lerp(new V(0,1,0),.35).normalize();L.n.push(nn.x,nn.y,nn.z);L.u.push(.005+u*.93,.5+k*.36);const rrat=Math.min(1,px/(Rad*prof+.01));L.a.push(Math.min(1,(.28+.72*Math.pow(rrat,.8))*(.72+.28*t)))}
     px+=len/S*Math.cos(pt);py+=len/S*Math.sin(pt);pt+=t>.75?-.05:(-.10+.16*u)}
   for(let s=0;s<S;s++)for(let k=0;k<2;k++){const a=base+s*3+k;L.i.push(a,a+3,a+1,a+3,a+4,a+1)}
  } y+=H*(.010+.019*(1-t))*rr(.85,1.15)*(whorl>5?1:.9)}
 // leader
 return{leaf:L,trunk:T}}
const geo=d=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(d.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(d.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(d.u,2));g.setAttribute('ao',new THREE.Float32BufferAttribute(d.a,1));g.setIndex(d.i);return g};
const trees={};
{const a=spruce(17,3.1,.86,6,.55),b=spruce(14.5,2.0,.8,5,.42);trees.spruceA={parts:[[geo(a.trunk),barkP,'bark'],[geo(a.leaf),boughT,'bough']]};trees.spruceB={parts:[[geo(b.trunk),barkP,'bark'],[geo(b.leaf),boughT,'bough']]}}
const ezt=async(name,f,bark,leaf,scale,crown)=>{const t=new Tree();t.loadPreset(name);f(t.options);t.generate();const parts=[];const bx=new THREE.Box3().setFromBufferAttribute(t.leavesMesh.geometry.attributes.position),c=bx.getCenter(new V),z=bx.getSize(new V);
 for(const[m,isL]of[[t.branchesMesh,0],[t.leavesMesh,1]]){const g=new THREE.BufferGeometry();const s=m.geometry;const P=s.attributes.position,N=s.attributes.normal,p=[],n=[],a=[];for(let i=0;i<P.count;i++){const v=new V().fromBufferAttribute(P,i);const e=new V((v.x-c.x)/z.x*2,(v.y-c.y)/z.y*2,(v.z-c.z)/z.z*2);const l=Math.min(1,e.length());let q=new V().fromBufferAttribute(N,i);if(isL){q=e.clone();q.y+=.35;q.normalize();a.push((.25+.75*Math.pow(l,1.6))*(.75+.25*Math.max(0,Math.min(1,.5+e.y*.6))))}else a.push(v.y<bx.min.y+z.y*.12?.95:.45);p.push(v.x*scale,v.y*scale,v.z*scale);n.push(q.x,q.y,q.z)}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',s.attributes.uv.clone());g.setAttribute('ao',new THREE.Float32BufferAttribute(a,1));g.setIndex(Array.from(s.index.array));parts.push([g,isL?leaf:bark,isL?crown:'bark'+crown])}return{parts}};
const L='ez/package/src/lib/assets/';
const oakL=await tex(L+'leaves/oak_color.png'),aspL=await tex(L+'leaves/aspen_color.png'),oakB=await tex(L+'bark/oak_color_1k.jpg'),birB=await tex(L+'bark/birch_color_1k.jpg');
trees.aspen=await ezt('Aspen Medium',o=>{o.leaves.count=Math.round(o.leaves.count*2.4);o.leaves.size*=1.25;o.branch.sections[0]=6;o.branch.sections[1]=4;o.branch.sections[2]=3;o.branch.segments[1]=4;o.branch.segments[2]=3},birB,aspL,.34,'aspen');
trees.oak=await ezt('Oak Medium',o=>{o.leaves.size*=1.35;o.branch.sections[0]=7;o.branch.sections[1]=5;o.branch.sections[2]=3;o.branch.sections[3]=2;o.branch.segments[1]=5;o.branch.segments[2]=4;o.branch.segments[3]=3},oakB,oakL,.36,'oak');
// ---- impostors
const cell={spruceA:[256,512,8,0],spruceB:[256,512,8,512],aspen:[256,512,8,1024],oak:[512,512,4,1536]};const info={};
const SS=3;const mat=(t,mode,cut)=>new THREE.ShaderMaterial({side:2,uniforms:{t:{value:t}},vertexShader:'attribute float ao;varying vec2 v;varying vec3 n;varying float a;void main(){v=uv;a=ao;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform sampler2D t;varying vec2 v;varying vec3 n;varying float a;void main(){vec4 c=texture2D(t,v);if(c.a<${cut})discard;${mode?'vec3 q=normalize(n);gl_FragColor=vec4(q*.5+.5,1.);':'gl_FragColor=vec4(c.rgb,1.);gl_FragColor.rgb*=mix(.35,1.,a);'}}`});
const atlas=[0,1].map(()=>{const c=document.createElement('canvas');c.width=2048;c.height=2048;return c.getContext('2d',{willReadFrequently:true})});
R.setClearColor(0,0);
for(const[k,[w,h,n,y0]]of Object.entries(cell)){const P=trees[k].parts;const bb=new THREE.Box3();P.forEach(p=>{p[0].computeBoundingBox();bb.union(p[0].boundingBox)});let rad=0;for(const p of P){const q=p[0].attributes.position;for(let i=0;i<q.count;i++)rad=Math.max(rad,Math.hypot(q.getX(i),q.getZ(i)))}
 const Ht=bb.max.y*1.015;const wW=Math.max(rad*2*1.02,Ht*w/h*.999);const hh=wW*h/w;info[k]={w:wW,h:hh,n,y:y0/2048,cw:w/2048,ch:h/2048,H:Ht};
 R.setSize(w*SS,h*SS,false);for(let m=0;m<2;m++){const s=new THREE.Scene();P.forEach(p=>s.add(new THREE.Mesh(p[0],mat(p[1],m,p[2].startsWith('bark')?'0.':'.35'))));for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const c=new THREE.OrthographicCamera(-wW/2,wW/2,hh,0,-50,100);c.position.set(Math.sin(a),0.0,Math.cos(a));c.lookAt(0,0,0);R.render(s,c);const x=atlas[m];x.imageSmoothingQuality='high';x.drawImage(R.domElement,i*w,y0,w,h)}}}
// ---- pack geometry
const packs=[];const add=(name,g,scale=1,recenter)=>{g=g.index?g:g;const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,A2=g.attributes.ao;const v=new V,arr={p:[],n:[],u:[],a:[]};for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);arr.p.push(+(v.x*scale).toFixed(4),+(v.y*scale).toFixed(4),+(v.z*scale).toFixed(4));v.fromBufferAttribute(N,i);arr.n.push(v.x,v.y,v.z);arr.u.push(U.getX(i),U.getY(i));if(A2)arr.a.push(A2.getX(i))}packs.push({name,...arr,i:g.index?Array.from(g.index.array):Array.from({length:P.count},(_,i)=>i)})};
for(const[k,t]of Object.entries(trees))t.parts.forEach((p,i)=>add(k+(i?'_leaf':'_trunk'),p[0]));
const g=await gl.loadAsync('/tools/bake/dl/a/pine.glb');const ns=g.parser.json.nodes;
const world=async(id,name)=>{const n=await g.parser.getDependency('node',ns.findIndex(n=>n.mesh===id));let k=0;const ms=[];n.traverse(m=>m.isMesh&&ms.push(m));const bb=new THREE.Box3();const gs=ms.map(m=>{const q=m.geometry.clone();const s=new V;if(m.isInstancedMesh){const M=new THREE.Matrix4();m.getMatrixAt(0,M);M.premultiply(m.matrixWorld).decompose(new V,new THREE.Quaternion,s)}else s.copy(m.scale);
 const p=q.attributes.position,a=new Float32Array(p.count*3);const uv=q.attributes.uv,ua=new Float32Array(p.count*2);const nn=q.attributes.normal,na=new Float32Array(p.count*3);const tr=m.material.map;tr.updateMatrix();const tv=new THREE.Vector2;for(let i=0;i<p.count;i++){a[i*3]=p.getX(i)*s.x;a[i*3+1]=p.getY(i)*s.y;a[i*3+2]=p.getZ(i)*s.z;tv.set(uv.getX(i),uv.getY(i)).applyMatrix3(tr.matrix);ua[i*2]=tv.x;ua[i*2+1]=tv.y;na[i*3]=nn.getX(i);na[i*3+1]=nn.getY(i);na[i*3+2]=nn.getZ(i)}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(a,3));o.setAttribute('normal',new THREE.BufferAttribute(na,3));o.setAttribute('uv',new THREE.BufferAttribute(ua,2));o.setIndex(q.index);o.computeBoundingBox();bb.union(o.boundingBox);return o});const c=bb.getCenter(new V);gs.forEach((q,i)=>{q.translate(-c.x,-bb.min.y,-c.z);add(name+(i?i:''),q)})};
for(const[id,n]of[[4,'rockA'],[6,'rockB'],[1,'rockC'],[148,'log'],[152,'stump'],[140,'roots'],[99,'fernA'],[101,'fernB'],[115,'grassA'],[133,'grassB'],[131,'grassC']])await world(id,n);
for(const k of[1,2,3]){const q=await gl.loadAsync(`/tools/bake/dl/a/rock${k}.glb`);q.scene.traverse(m=>{if(m.isMesh)add('boulder'+k,m.geometry)});if(k==1){window.bt=null;q.scene.traverse(m=>{if(m.isMesh)window.bt=m.material})}}
{const q=await gl.loadAsync('/tools/bake/dl/a/barr.glb');q.scene.traverse(m=>{if(m.isMesh)add('fish',m.geometry)})}
const T={};const kt=async(i,f)=>texURL(await g.parser.getDependency('texture',i),...f);
for(const[i,n,s,a]of[[4,'x'],[3,'rock_c',1024],[23,'fern',512,1],[29,'grassclump',512,1],[47,'log_c',512],[48,'log_n',512],[50,'stump_c',512]])if(s)T[n+(a?'.webp':'.jpg')]=await kt(i,[s,s,a?'image/webp':'image/jpeg',.86]);
{const im=g.parser.json.images;for(const[i,n]of[[65,'leaves_c'],[66,'leaves_n'],[67,'ground_c'],[68,'ground_n'],[69,'gravel_c'],[70,'gravel_n']]){const bv=await g.parser.getDependency('bufferView',im[i].bufferView);const k=gl.ktx2Loader;const u=URL.createObjectURL(new Blob([bv]));const t=await k.loadAsync(u);T[n+'.jpg']=texURL(t,1024,1024,'image/jpeg',n.endsWith('_n')?.85:.82,'c.a=1.;')}}
if(bt){T['boulder_c.jpg']=texURL(bt.map,1024,1024,'image/jpeg',.85,'c.a=1.;');T['boulder_n.jpg']=texURL(bt.normalMap,1024,1024,'image/jpeg',.85,'c.a=1.;')}
return{info,packs,T,imp:atlas.map(x=>x.canvas.toDataURL('image/png')),st:packs.map(p=>p.name+':'+p.i.length/3).join(' ')}});
console.log(JSON.stringify(r.info),r.st);
const D=u=>Buffer.from(u.split(',')[1],'base64');for(const[k,u]of Object.entries(r.T))fs.writeFileSync('public/tex/'+k,D(u));fs.writeFileSync('/tmp/v/imp0.png',D(r.imp[0]));fs.writeFileSync('/tmp/v/imp1.png',D(r.imp[1]));
// binary: Int16 pos (per-mesh scale), Int8 nrm, Float->Uint16 uv (range), Uint8 ao, Uint16/32 idx
const bufs=[];let off=0;const put=t=>{const b=Buffer.from(t.buffer,t.byteOffset,t.byteLength);const o0=off;bufs.push(b);off+=b.length;const pad=(4-off%4)%4;if(pad){bufs.push(Buffer.alloc(pad));off+=pad}return o0};const meta={};
for(const p of r.packs){const n=p.p.length/3;let mx=0;for(const v of p.p)mx=Math.max(mx,Math.abs(v));let u0=1e9,u1=-1e9;for(const v of p.u){u0=Math.min(u0,v);u1=Math.max(u1,v)}
 meta[p.name]={n,s:mx,u0,u1,p:put(Int16Array.from(p.p,v=>Math.round(v/mx*32767))),m:put(Int8Array.from(p.n,v=>Math.round(Math.max(-1,Math.min(1,v))*127))),u:put(Uint16Array.from(p.u,v=>Math.round((v-u0)/(u1-u0)*65535))),a:p.a.length?put(Uint8Array.from(p.a,v=>Math.round(v*255))):-1,i:put(n<65536?Uint16Array.from(p.i):Uint32Array.from(p.i)),c:p.i.length,w:n<65536?2:4}}
fs.writeFileSync('/tmp/v/models.bin',Buffer.concat(bufs));fs.writeFileSync('/tmp/v/models.json',JSON.stringify({meta,imp:r.info}));console.log('bin',off);await o.close();
