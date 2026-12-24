# procedural textures: conifer bough, birch-ish leaf spray, reeds, lily pad, water normals, planks, etc
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
r=np.random.default_rng(3)
def bough(path,W=1024,H=512,S=3,base=(40,60,36)):
    im=Image.new('RGBA',(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(im); nm=Image.new('RGB',(W*S,H*S),(128,128,255)); 
    layers=[]
    def twig(x0,y0,ang,L,depth):
        n=int(L*S/3.2); pts=[]; x,y=x0,y0; a=ang; cur=r.normal(0,.0009)*(1 if depth else .25)
        for i in range(n):
            x+=np.cos(a)*3.2;y+=np.sin(a)*3.2;a+=cur*(1 if depth else .3);pts.append((x,y,a,i/n))
        layers.append((depth,pts,L))
        if depth<2:
            k=.0
            step=(46 if depth==0 else 36)*S/3.2; i=step*.6; side=1
            while i<n*.97:
                x,y,a,t=pts[int(i)]
                l=L*((.40*min(1,t*5+.35)*(1-t)**.8+.05) if depth==0 else (.42*(1-t)+.08))*r.uniform(.8,1.12)
                twig(x,y,a+side*r.uniform(.72,.98),l,depth+1); side*=-1; i+=step*r.uniform(.38,.62)
    twig(6*S,H*S/2,0,W*.93,0)
    layers.sort(key=lambda l:-l[0])
    for depth,pts,L in layers:
        shade=r.uniform(.72,1.12)
        for q,(x,y,a,t) in enumerate(pts):
            if q%1==0:
                tip=min(1,(1-t)*5+.35); nl=(15 if depth else 13)*S*tip*(1 if depth<2 else .85)
                for s in(-1,1):
                    for _ in range(2):
                        an=a+s*r.uniform(.45,1.15); l=nl*r.uniform(.7,1.1); g=shade*r.uniform(.6,1.35)*(1+.45*t*(depth>0)); warm=r.uniform(-6,10)
                        c=(int(min(255,(base[0]+warm+18*t)*g)),int(min(255,(base[1]+warm*.5+22*t)*g)),int(min(255,base[2]*g)),255)
                        d.line((x,y,x+np.cos(an)*l,y+np.sin(an)*l),fill=c,width=max(2,int(S*1.15)))
        w0=(5.5 if depth==0 else 2.6 if depth==1 else 1.6)*S
        for i in range(0,len(pts)-1,2): 
            x,y,a,t=pts[i];x2,y2=pts[min(i+2,len(pts)-1)][:2]; d.line((x,y,x2,y2),fill=(72,54,38,255),width=max(1,int(w0*(1-t*.8))))
    im=im.resize((W,H),Image.LANCZOS); return bleed(im)
def bleed(im):
    a=np.asarray(im).astype(np.float32); al=a[...,3:]/255; rgb=a[...,:3]*al; w=al.copy(); out=a[...,:3].copy(); fill=np.zeros_like(rgb); have=np.zeros_like(al)
    for s in (2,4,8,16,32,64,128):
        def bl(z): return np.stack([np.asarray(Image.fromarray(z[...,c]).resize((max(1,z.shape[1]//s),max(1,z.shape[0]//s)),Image.BOX).resize((z.shape[1],z.shape[0]),Image.BILINEAR)) for c in range(z.shape[2])],-1)
        x,y=bl(rgb),bl(w); m=(have<.5)&(y>.02); fill=np.where(m,x/np.maximum(y,1e-4),fill); have=np.where(m,1.,have)
    out=np.where(al>.5,out,fill); return Image.fromarray(np.concatenate([out,a[...,3:]],-1).clip(0,255).astype(np.uint8))
b=bough(None); b.save('/tmp/v/bough.png')
# ---- weathered planks, shingles, noise
from scipy.ndimage import gaussian_filter,sobel
def fnoise(h,w,bx,by,seed,lo=0):
    q=np.random.default_rng(seed);fy=np.fft.fftfreq(h)*h;fx=np.fft.fftfreq(w)*w;k=np.hypot(fx[None]*bx,fy[:,None]*by)+1e-6;o=np.fft.ifft2(np.fft.fft2(q.standard_normal((h,w)))*k**-1.1*(k>lo)).real;return (o-o.mean())/o.std()
def nrm(h,s): gx,gy=sobel(h,1,mode='wrap')*s,sobel(h,0,mode='wrap')*s;n=np.stack([-gx,gy,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return Image.fromarray(((n*.5+.5)*255).astype(np.uint8))
def planks():
    S=1024;P=8;g=fnoise(S,S,1.6,.16*1,5)[:, :]; g=fnoise(S,S,6,.35,5);f=fnoise(S,S,14,1.2,6);big=fnoise(S,S,1,1,7)
    y=np.arange(S)/S*P;pi=y.astype(int);fr=y-pi;q=np.random.default_rng(8);tone=q.uniform(.80,1.14,P)[pi][:,None];warm=q.uniform(-.035,.05,P)[pi][:,None]
    H=g*.35+f*.22
    for p in range(P): H[p*S//P:(p+1)*S//P]=np.roll(H[p*S//P:(p+1)*S//P],q.integers(0,S),1)
    edge=np.minimum(fr,1-fr)[:,None];gap=np.clip((edge-.018)/.03,0,1);v=np.clip(.50+.085*H,.12,.95)*tone*(.35+.65*gap)+big*.02
    c=np.stack([v*(1.05+warm),v*.97,v*(.86-warm)],-1);X,Y=np.meshgrid(np.arange(S),np.arange(S))
    for p in range(P):
        for x in (60,570): 
            for o in(.25,.75): d=np.hypot(X-x-p*7%30,Y-(p+o)*S/P);c*=(1-.75*np.exp(-(d/5)**4))[...,None];c*=(1-.25*np.exp(-(np.abs(X-x-p*7%30)/6)**2-np.clip(Y-(p+o)*S/P,0,1e9)/30*(Y>(p+o)*S/P)-50*(Y<(p+o)*S/P)))[...,None]
    Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save('public/tex/planks_c.jpg',quality=86);nrm(gaussian_filter(H*.10+gap*1.3,.7),.9).resize((512,512),1).save('public/tex/planks_n.jpg',quality=86)
def shingles():
    S=512;R=8;C=8;out=np.zeros((S,S,3));H=np.zeros((S,S));q=np.random.default_rng(3);g=fnoise(S,S,.5,2.4,9)
    for r_ in range(R):
        for c_ in range(C):
            y0,y1=r_*S//R,(r_+1)*S//R;off=(r_%2)*S//C//2;xs=(np.arange(S//C)+c_*S//C+off)%S;t=q.uniform(.7,1.2);w=q.uniform(-.02,.03);yy=np.linspace(0,1,y1-y0)[:,None];e=np.minimum(np.arange(S//C),S//C-1-np.arange(S//C))[None]
            v=.30*t*(.45+.55*np.clip(yy*4,0,1))*np.clip(.3+e/3,0,1)*(1-.65*(yy>.95));out[y0:y1,xs]=np.stack([v*(1.05+w),v,v*(.93-w)],-1);H[y0:y1,xs]=yy*1.2*np.clip(e/3,0,1)
    out*=(1+.16*g)[...,None];moss=np.clip(fnoise(S,S,1,1,12)-.8,0,1)[...,None];out=out*(1-moss*.7)+np.array([.16,.22,.09])*moss*.7
    Image.fromarray((np.clip(out*1.35,0,1)*255).astype(np.uint8)).save('public/tex/shingle_c.jpg',quality=85);nrm(gaussian_filter(H,.8),1.4).save('public/tex/shingle_n.jpg',quality=85)
planks();shingles()
