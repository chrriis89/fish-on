import numpy as np
from PIL import Image
# tileable caustics by photon splatting through a tiling wave surface
n=512;S=1536;r=np.random.default_rng(2);out=[]
for f in range(1):
    X,Y=np.meshgrid(np.arange(S)/S,np.arange(S)/S,indexing='ij');gx=np.zeros((S,S));gy=np.zeros((S,S))
    for _ in range(46):
        kx,ky=r.integers(-9,10),r.integers(-9,10);k=np.hypot(kx,ky)
        if k<2.5 or k>9.5:continue
        a=1/k**1.35;ph=r.random()*6.28;c=np.cos(6.2832*(kx*X+ky*Y)+ph)*a;gx+=c*kx;gy+=c*ky
    s=.0125/np.std(gx)*1.0;px=((X+gx*s)%1)*n;py=((Y+gy*s)%1)*n;h=np.zeros((n,n))
    i,j=px.astype(int),py.astype(int);fx,fy=px-i,py-j
    for a,b,w in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):np.add.at(h,((i+a)%n,(j+b)%n),w)
    h/=h.mean();h=h/(1+h*.12);print(h.max(),h.mean());out.append(np.clip(h/4,0,1)**.5)
Image.fromarray((out[0]*255).astype(np.uint8)).save('public/tex/caustics.jpg',quality=88)
