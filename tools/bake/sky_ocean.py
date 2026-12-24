# Bakes the three open-ocean skies (atmosphere + volumetric clouds, clean horizon), upper hemisphere only.
# u = azimuth/2pi, v(top->bottom) = elevation 90..0 with elev=(pi/2)*t^1.7 so the horizon gets most pixels. Stored as sqrt(c/RANGE).
import numpy as np, sys, json
from numba import njit, prange
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
W,H=(4096,1024) if len(sys.argv)<3 else (1024,256)
POW=1.7; RANGE=6.0
rng=np.random.default_rng(7)
def fft_noise3(n,beta,seed):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; k=np.sqrt(f[:,None,None]**2+f[None,:,None]**2+f[None,None,:]**2); k[0,0,0]=1
    a=np.fft.fftn(r.standard_normal((n,n,n)))*k**(-beta/2)*(k>1.5); o=np.fft.ifftn(a).real; return ((o-o.mean())/o.std()).astype(np.float32)
def worley(n,cells,seed):
    r=np.random.default_rng(seed); p=r.random((cells,cells,cells,3)); 
    return _wor(n,cells,p.astype(np.float32))
@njit(parallel=True,fastmath=True)
def _wor(n,c,p):
    o=np.empty((n,n,n),np.float32)
    for i in prange(n):
        for j in range(n):
            for k in range(n):
                x,y,z=i*c/n,j*c/n,k*c/n; m=9.
                for a in range(-1,2):
                    for b in range(-1,2):
                        for d in range(-1,2):
                            ix,iy,iz=int(x)+a,int(y)+b,int(z)+d; q=p[ix%c,iy%c,iz%c]
                            m=min(m,(ix+q[0]-x)**2+(iy+q[1]-y)**2+(iz+q[2]-z)**2)
                o[i,j,k]=1-min(1.,m**.5)
    return o
N=128
base=worley(N,5,1)*.55+worley(N,10,2)*.3+worley(N,20,3)*.15; base=(base-base.min())/np.ptp(base)
det=worley(N,8,4)*.5+worley(N,16,5)*.3+worley(N,32,6)*.2; det=(det-det.min())/np.ptp(det)
def fft2(n,beta,seed,lo=1.5):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; k=np.hypot(f[:,None],f[None,:]); k[0,0]=1
    o=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k**(-beta/2)*(k>lo)).real; return ((o-o.mean())/o.std()).astype(np.float32)
cover=gaussian_filter(fft2(1024,3.1,58,3),7,mode='wrap').astype(np.float32); cover/=cover.std() # smooth, or its fine grain is extruded into vertical streaks
@njit(fastmath=True)
def s3(t,x,y,z):
    n=t.shape[0]; x-=np.floor(x/n)*n; y-=np.floor(y/n)*n; z-=np.floor(z/n)*n
    i,j,k=int(x)%n,int(y)%n,int(z)%n; fx,fy,fz=x-int(x),y-int(y),z-int(z); i1,j1,k1=(i+1)%n,(j+1)%n,(k+1)%n
    return ((t[i,j,k]*(1-fx)+t[i1,j,k]*fx)*(1-fy)+(t[i,j1,k]*(1-fx)+t[i1,j1,k]*fx)*fy)*(1-fz)+((t[i,j,k1]*(1-fx)+t[i1,j,k1]*fx)*(1-fy)+(t[i,j1,k1]*(1-fx)+t[i1,j1,k1]*fx)*fy)*fz
@njit(fastmath=True)
def s2(t,x,y):
    n=t.shape[0]; x-=np.floor(x/n)*n; y-=np.floor(y/n)*n; i,j=int(x)%n,int(y)%n; fx,fy=x-int(x),y-int(y); i1,j1=(i+1)%n,(j+1)%n
    return (t[i,j]*(1-fx)+t[i1,j]*fx)*(1-fy)+(t[i,j1]*(1-fx)+t[i1,j1]*fx)*fy
B0,B1=1.5,3.9
@njit(fastmath=True)
def dens(x,y,z,cov,base,det,cover,fine):
    r2=x*x+z*z; h=y-0. ; hh=(h-B0)/(B1-B0)
    if hh<0 or hh>1: return 0.
    c=s2(cover,x*46+400,z*46+130)*.42+cov
    if c<=0: return 0.
    top=min(1.,.25+c*.9); prof=min(1.,hh*9)*max(0.,1-(hh/top))**.55
    if prof<=0: return 0.
    b=s3(base,x*26,y*30,z*26)
    d=b*min(1.,c*1.5)*prof-.26
    if d<=0: return 0.
    if fine: d-=(1-s3(det,x*95,y*95+hh*20,z*95))*.20*(1-min(1.,d*2.2))+ (1-s3(det,x*330,y*330,z*330))*.05
    return max(0.,d)*3.2
@njit(parallel=True,fastmath=True)
def clouds(W,H,sun,suncol,amb_t,amb_b,cov,base,det,cover,g1,cir):
    o=np.zeros((H,W,4),np.float32); R=6371.
    for j in prange(H):
        t=1-(j+.5)/H; el=(np.pi/2)*t**POW; ce,se=np.cos(el),np.sin(el)
        t0=-R*se+np.sqrt(R*R*se*se+2*R*B0+B0*B0); t1=-R*se+np.sqrt(R*R*se*se+2*R*B1+B1*B1)
        t1=min(t1,t0+14.)
        n=90; dt=(t1-t0)/n
        for i in range(W):
            a=(i+.5)/W*2*np.pi; dx,dz=ce*np.cos(a),ce*np.sin(a)
            mu=dx*sun[0]+se*sun[1]+dz*sun[2]
            ph=.75*(1-g1*g1)/(1+g1*g1-2*g1*mu)**1.5*.25+.25*(1-.09)/(1+.09+.6*mu)**1.5*.6+.32
            T=1.;r=0.;g=0.;b=0.;dist=0.;wt=0.
            jit=((i*0.754877666+j*0.569840296)%1.)
            # high cirrus sheet
            if se>.02:
                tc=8./(se+.06); cx,cz=dx*tc,dz*tc
                q=s2(cover,cx*14+cz*5,cz*50-cx*9)*.5+s2(cover,cx*90+cz*20,cz*210-cx*40)*.22+s2(cover,cx*4+99,cz*4+20)*.6
                q=max(0.,q+cir)*.34; q=min(.55,q)*min(1.,se*7)
            else: q=0.
            if t0<70:
                k=0
                while k<n:
                    tt=t0+(k+jit)*dt; x,z=dx*tt,dz*tt; y=se*tt+(tt*tt*ce*ce)/(2*R)
                    d=dens(x,y,z,cov,base,det,cover,True)
                    if d>0:
                        L=0.;st=.07
                        px,py,pz=x,y,z
                        for m in range(6):
                            px+=sun[0]*st;py+=sun[1]*st;pz+=sun[2]*st
                            L+=dens(px,py,pz,cov,base,det,cover,m<2)*st; st*=1.65
                        ex=np.exp(-L*9.)*.72+np.exp(-L*2.2)*.28
                        pw=1-np.exp(-d*5.-.25); hh=(y-B0)/(B1-B0)
                        sig=d*8.*dt; a_=1-np.exp(-sig)
                        for c in range(3):
                            v=suncol[c]*ex*ph*pw*1.5+amb_b[c]*(1-hh)+amb_t[c]*hh
                            if c==0:r+=T*a_*v
                            elif c==1:g+=T*a_*v
                            else:b+=T*a_*v
                        dist+=T*a_*tt; wt+=T*a_; T*=1-a_
                        if T<.01: break
                    k+=1
            fade=0.
            if wt>0: fade=np.exp(-(dist/wt)/34.)
            al=(1-T)*fade; r*=fade;g*=fade;b*=fade
            cph=.35+ph*.9
            r+=(1-al)*q*suncol[0]*cph*.6; g+=(1-al)*q*suncol[1]*cph*.6; b+=(1-al)*q*suncol[2]*cph*.6; al=al+(1-al)*q
            o[j,i,0]=r;o[j,i,1]=g;o[j,i,2]=b;o[j,i,3]=al
    return o
def atmosphere(W,H,sun,mie,ozone):
    # single scattering, coarse then upsampled
    w,h=256,192; bR=np.array([5.8e-3,13.5e-3,33.1e-3]); bM=np.array([mie]*3); bO=np.array([.65e-3,1.88e-3,.085e-3])*ozone; R=6371.;T=100.
    el=(np.pi/2)*(1-(np.arange(h)+.5)/h)**POW; az=np.arange(w)/w*2*np.pi
    E,A=np.meshgrid(el,az,indexing='ij'); d=np.stack([np.cos(E)*np.cos(A),np.sin(E),np.cos(E)*np.sin(A)],-1); mu=d@sun
    pos=np.array([0,R+.4,0]); b=d@pos; L=-b+np.sqrt(b*b-(pos@pos)+(R+T)**2); n=40; od=np.zeros((h,w,3)); col=np.zeros((h,w,3))
    def dep(p,dr,L,m=12):
        o=np.zeros(p.shape); 
        for i in range(m):
            q=p+dr*(L*((i+.5)/m)**2)[...,None]; dl=L*((((i+1)/m)**2)-((i/m)**2)); hh=np.maximum(np.linalg.norm(q,axis=-1)-R,0)
            o+=dl[...,None]*(bR*np.exp(-hh/8)[...,None]+bM*1.1*np.exp(-hh/1.2)[...,None]+bO*np.maximum(0,1-abs(hh-25)/15)[...,None])
        return o
    pr=3/(16*np.pi)*(1+mu*mu); g=.78; pm=3/(8*np.pi)*((1-g*g)*(1+mu*mu))/((2+g*g)*(1+g*g-2*g*mu)**1.5)
    for i in range(n):
        a0,a1=(i/n)**2.2,((i+1)/n)**2.2; tm=L*(a0+a1)/2; dl=L*(a1-a0); p=pos+d*tm[...,None]; hh=np.maximum(np.linalg.norm(p,axis=-1)-R,0)
        dr=np.exp(-hh/8)[...,None]; dm=np.exp(-hh/1.2)[...,None]; ext=bR*dr+bM*1.1*dm+bO*np.maximum(0,1-abs(hh-25)/15)[...,None]
        od+=ext*dl[...,None]/2; bs=p@sun; Ls=-bs+np.sqrt(np.maximum(bs*bs-(p**2).sum(-1)+(R+T)**2,0)); s=dep(p,sun,Ls)
        tr=np.exp(-(od+s)); ms=np.exp(-(od+s*.35))*.22
        col+=((tr*pr[...,None]+ms/(4*np.pi)*1.6)*bR*dr+(tr*pm[...,None]+ms/(4*np.pi))*bM*dm)*dl[...,None]; od+=ext*dl[...,None]/2
    y=np.clip((np.arange(H)+.5)/H*h-.5,0,h-1); x=(np.arange(W)+.5)/W*w; Y,X=np.meshgrid(y,x,indexing='ij'); c2=np.concatenate([col,col[:,:1]],1)
    sunT=np.exp(-dep(pos[None],sun,np.array([(-pos@sun+np.sqrt((pos@sun)**2-pos@pos+(R+T)**2))])))[0]
    return np.stack([map_coordinates(c2[...,c],[Y,X],order=1,mode='nearest') for c in range(3)],-1).astype(np.float32),sunT
P=dict(
 dawn=dict(el=6.5,az=-70,mie=.008,oz=1.1,cov=.02,cir=.16,expo=27,g=.72,tint=(1.10,.94,1.0)),
 day=dict(el=52,az=-128,mie=.0022,oz=1.1,cov=.10,cir=-.35,expo=15.5,g=.55,tint=(.94,1,1.06)),
 dusk=dict(el=7.5,az=-108,mie=.0085,oz=1.7,cov=.12,cir=.20,expo=26,g=.70,tint=(1.17,.90,.98)))
meta={}
for name in (sys.argv[1].split(',') if sys.argv[1]!='all' else P):
    p=P[name]; el,az=np.radians(p['el']),np.radians(p['az']); sun=np.array([np.cos(el)*np.cos(az),np.sin(el),np.cos(el)*np.sin(az)])
    sky,sT=atmosphere(W,H,sun,p['mie'],p['oz']); sky*=p['expo']*np.array(p['tint'],np.float32)
    sc=sT*np.array(p['tint'])*(3.6 if name!='day' else 3.0); sc=sc/max(sc.max(),1e-6)*(3.2 if name!='day' else 3.1)
    top=sky[:H//3].mean((0,1)); hor=sky[int(H*.8):].mean((0,1))
    if name!='day': sc=np.array([3.3,1.5,.72]) if name=='dawn' else np.array([3.5,1.38,.62])
    amb_t=top*.55+hor*.25; amb_b=(top*.32+hor*.34)*(.8 if name=='day' else .72)
    c=clouds(W,H,sun,sc.astype(np.float64),amb_t.astype(np.float64),amb_b.astype(np.float64),p['cov'],base.astype(np.float32),det.astype(np.float32),cover,p['g'],p['cir'])
    img=sky*(1-c[...,3:])+c[...,:3]
    ph=img[int(H*.93):].mean((0,1)); 
    img=np.maximum(img,0); print(name,'mean',img.mean((0,1)),'p99',np.percentile(img,99.5),'sun',sun.round(3),'suncol',sc.round(3),'hor',ph.round(3))
    enc=np.sqrt(np.clip(img/RANGE,0,1))*255+rng.random(img.shape)-.5
    Image.fromarray(np.clip(enc+.5,0,255).astype(np.uint8)).save((f'public/tex/sky_sea_{name}.jpg' if W>2000 else f'/tmp/v/sky_sea_{name}.jpg'),quality=88,subsampling=0)
    meta[name]=dict(sun=[round(float(v),4) for v in sun],sunCol=[round(float(v),3) for v in sc],hor=[round(float(v),3) for v in ph],top=[round(float(v),3) for v in top])
    a=img; tm=np.clip((a*(2.51*a+.03))/(a*(2.43*a+.59)+.14),0,1)**(1/2.2); Image.fromarray((tm*255).astype(np.uint8)).save(f'/tmp/v/tm_sea_{name}.jpg',quality=90)
json.dump(meta,open('/tmp/v/skyseameta.json','w'),indent=1); print(meta)
