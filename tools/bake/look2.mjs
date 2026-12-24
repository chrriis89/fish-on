import {open} from './serve.mjs';import fs from 'fs';
const o=await open('tools/bake/bake.html');await o.pg.waitForFunction('window.ready');
const r=await o.pg.evaluate(async()=>{const g=await gl.loadAsync('/tools/bake/dl/a/pine.glb');const ns=g.parser.json.nodes;R.setSize(1800,1200,false);R.setClearColor(0x8899aa,1);R.autoClear=false;R.setScissorTest(true);R.clear();
const pick=[82,135,136,137,138,139,142,143,144,149,150,151,153,154,155,156,157,158,13,31,140,141,148,152,99,101,113,115,117,120,122,131,133,153,103,104,107,108,1,4,6,8,10,11,116,145,142,14];const info=[];
const s=new THREE.Scene();s.add(new THREE.HemisphereLight(0xffffff,0x666644,3));const d=new THREE.DirectionalLight(0xffffff,3);d.position.set(2,3,3);s.add(d);
let i=0;for(const id of pick){const ni=ns.findIndex(n=>n.mesh===id);const n=await g.parser.getDependency('node',ni);const ob=new THREE.Group();n.traverse(m=>{if(m.isMesh){const q=new THREE.Mesh(m.geometry,m.material);q.scale.copy(m.scale);if(m.isInstancedMesh){const M=new THREE.Matrix4();m.getMatrixAt(0,M);const p=new THREE.Vector3,Q=new THREE.Quaternion,S=new THREE.Vector3;M.premultiply(m.matrixWorld).decompose(p,Q,S);q.quaternion.copy(Q);q.scale.copy(S)}ob.add(q)}});
s.add(ob);const b=new THREE.Box3().setFromObject(ob),c=b.getCenter(new THREE.Vector3),z=b.getSize(new THREE.Vector3),h=Math.max(z.x,z.y,z.z)/2*1.05;const cam=new THREE.OrthographicCamera(-h,h,h,-h,-100,200);cam.position.copy(c).add(new THREE.Vector3(0,.35,1));cam.lookAt(c);
const W=150,H=200;R.setViewport(i%12*W,1200-(Math.floor(i/12)+1)*300,W,W);R.setScissor(i%12*W,1200-(Math.floor(i/12)+1)*300,W,W);R.render(s,cam);s.remove(ob);info.push(id+':'+z.toArray().map(v=>v.toFixed(1)).join('x'));i++}
return{info:info.join(' '),u:R.domElement.toDataURL('image/jpeg',.9)}});
console.log(r.info);fs.writeFileSync('/tmp/v/mod.jpg',Buffer.from(r.u.split(',')[1],'base64'));await o.close();
