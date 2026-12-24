// lost lifts: swallow every end/cancel event for the stick, as a phone does when it loses the finger
await pg.addInitScript(()=>{window.noDraw=1;window.eat=false;for(const k of ['touchend','touchcancel','pointerup','pointercancel','lostpointercapture'])window.addEventListener(k,e=>{if(window.eat)e.stopImmediatePropagation()},true)});await pg.reload();await pg.waitForFunction('window.ready',null,{timeout:100000});
const cdp=await pg.context().newCDPSession(pg);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y,id=0])=>({x,y,id}))});const W=ms=>pg.waitForTimeout(ms);
const box=async s=>{const b=await pg.locator(s).boundingBox();return[b.x+b.width/2,b.y+b.height/2,b.width/2]};const tap=async s=>{const[x,y]=await box(s);await T('touchStart',[[x,y,5]]);await T('touchEnd',[])};
const st=()=>ev(()=>JSON.stringify({x:+G.ui.inp.x.toFixed(2),y:+G.ui.inp.y.toFixed(2),v:+G.boat.v.toFixed(1),knob:document.querySelector('#stick i').style.transform}));
await tap('#play');await W(900);await ev(()=>{G.boat.pos.set(-60,0,150);G.boat.h=3.1});
const[x,y,r]=await box('#stick');const[ax,ay]=[200,330];
const push=async()=>{await T('touchStart',[[x,y,1]]);await T('touchMove',[[x-r*.4,y-r*.7,1]]);await W(1500)};
await push();console.log('holding',await st());await T('touchEnd',[]);await W(1500);console.log('normal lift',await st());
await push();await ev(()=>{eat=true});await T('touchEnd',[]);await W(300);console.log('lift lost',await st());await ev(()=>{eat=false});await T('touchStart',[[ax,ay,7]]);await W(100);console.log('tap elsewhere',await st());await T('touchEnd',[]);
await push();await ev(()=>{eat=true});await T('touchEnd',[]);await ev(()=>{eat=false});await T('touchStart',[[x,y,2]]);await T('touchMove',[[x+r*.5,y+r*.6,2]]);await W(800);console.log('lost, then grab again and steer back',await st());await T('touchEnd',[]);await W(100);console.log('released',await st());
await push();await ev(()=>dispatchEvent(new Event('blur')));await W(100);console.log('app switched away',await st());await T('touchEnd',[]);
await push();await T('touchStart',[[x-r*.4,y-r*.7,1],[ax,ay,3]]);await T('touchMove',[[x-r*.4,y-r*.7,1],[ax+40,ay,3]]);console.log('look + drive',await st(),await ev(()=>G.chase.off.toFixed(2)));await T('touchEnd',[[ax+40,ay,3]]);await W(100);console.log('stick lifted, look held',await st());await T('touchEnd',[]);
await push();const[mx,my]=await box('#mini');await T('touchStart',[[x-r*.4,y-r*.7,1],[mx,my,4]]);await T('touchEnd',[[x-r*.4,y-r*.7,1]]);await W(300);console.log('map opened while driving',await st(),await ev(()=>!!G.ui.sheet));await T('touchEnd',[]);await tap('.close');await W(300);console.log('after map',await st());
