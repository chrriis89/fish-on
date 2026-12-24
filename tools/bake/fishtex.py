import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
S=1024;b=np.asarray(Image.open('/tmp/v/fish1.jpg').convert('RGB')).astype(np.float32)/255;L=b@np.array([.3,.59,.11],np.float32)
Image.open('/tmp/v/fish2.jpg').save('public/tex/fish_n.jpg',quality=88)
u=(np.arange(S)+.5)/S;X,Y=np.meshgrid(u,u);low=Y>.503;Yf=np.where(low,1.006-Y,Y)
xs=[.03,.06,.1,.2,.3,.42,.5,.65,.75,.82,.99];top=[.27,.225,.195,.135,.105,.098,.108,.15,.195,.19,.18];bot=[.29,.325,.345,.385,.41,.425,.42,.385,.348,.35,.40]
T=np.interp(X,xs,top);B=np.interp(X,xs,bot);k=(B-Yf)/(B-T);s=np.clip((X-.03)/.80,0,1.2)
sm=lambda a,c,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(c-a),0,1))
body=sm(-.02,.03,k)*sm(1.02,.97,k)*sm(.835,.80,X)
fin=1-body;eye=((X-.095)**2+(Yf-.247)**2)**.5;eyeM=sm(.0125,.0105,eye)
Lb=gaussian_filter(L,14);det=np.clip(L/np.maximum(Lb,.05),.45,1.9);det=1+(det-1)*1.05
rays=np.clip(L/.075,.35,2.1);rays=np.where((L>.33),.8,rays)
def nz(sc,seed): 
    q=np.random.default_rng(seed);a=gaussian_filter(q.standard_normal((S,S)),sc,mode='wrap');a/=a.std();return np.where(low,a[::-1],a)
def grad(stops): 
    ks=[c[0] for c in stops];return np.stack([np.interp(k,ks,[c[1][i] for c in stops]) for i in range(3)],-1).astype(np.float32)
def make(name,stops,finc,pat,eyec=(.75,.45,.12),gain=1.0):
    c=grad(stops);c=pat(c) if pat else c;c=c*det[...,None]*gain
    head=sm(.27,.22,s);c=c*(1-head[...,None]*.10)
    f=np.array(finc[0],np.float32)*rays[...,None]*.9;edge=sm(.0,.5,np.clip(rays-.6,0,1));f=f*(.75+.5*edge[...,None]);
    if len(finc)>1: f=finc[1](f)
    o=c*body[...,None]+f*fin[...,None]
    ir=np.where((eye<.0048)[...,None],np.array([.01,.01,.012]),np.array(eyec)*(1-.5*(eye/.0125)[...,None]));o=o*(1-eyeM[...,None])+ir*eyeM[...,None]
    Image.fromarray((np.clip(o,0,1)**(1/1.0)*255).astype(np.uint8)).save(f'public/tex/fish_{name}.jpg',quality=88,subsampling=0)
mix=lambda c,col,m:c*(1-m[...,None])+np.array(col,np.float32)*m[...,None]
n6,n3,n12,n24=nz(6,1),nz(3,2),nz(12,3),nz(24,4)
def lm(c): band=sm(.13,.05,np.abs(k-.52-.03*np.sin(s*9))+.02*n6)*sm(.16,.3,s);c=mix(c,(.07,.10,.05),band*np.clip(.72+.35*n6,0,1)*.88);c=mix(c,(.09,.13,.05),sm(.7,1.5,n6)*sm(.6,.75,k)*.6);return c
def sml(c): bars=sm(.25,.9,np.sin(s*46+n12*.8)+.35*n6)*sm(.2,.4,k)*sm(.95,.8,k);c=mix(c,(.17,.115,.045),bars*.62);return mix(c,(.17,.12,.05),sm(.03,.0,np.abs(k-.62-(s-.12)*.8))*sm(.3,.26,s)*.6)
def blg(c): bars=sm(.1,.9,np.sin(s*38+n24*.4))*sm(.35,.6,k);c=mix(c,(.07,.09,.10),bars*.45);ear=((s-.285)**2*1.9+(k-.60)**2*.25)**.5;c=mix(c,(.02,.025,.05),sm(.035,.022,ear));g=sm(.26,.2,s)*sm(.45,.2,k);return mix(c,(.16,.42,.62),g*.6)
def crp(c): sp=sm(.45,.95,n6*.7+n3*.55)*sm(.12,.35,k);return mix(c,(.035,.045,.045),sp*.86)
def pik(c): ov=np.zeros_like(s)
def pike(c):
    q=np.random.default_rng(5);m=np.zeros((S,S),np.float32)
    for r in range(9):
        for i in range(24):
            ss=(i+(r%2)*.5+q.uniform(-.2,.2))/24*.95+.14;kk=.18+r*.088+q.uniform(-.02,.02);d=((s-ss)/.015)**2+((k-kk)/.028)**2;m=np.maximum(m,np.exp(-d**1.6))
    return mix(c,(.80,.82,.48),np.clip(m*1.2,0,1)*sm(.10,.2,k)*.85)
def wal(c): sad=sm(.3,1.0,np.sin(s*25+1+n24*.5)+.3*n6)*sm(.55,.75,k);c=mix(c,(.10,.085,.035),sad*.7);return mix(c,(.72,.60,.20),sm(.5,1.4,n3)*sm(.25,.45,k)*.42)
def trt(c): st=sm(.15,.04,np.abs(k-.50))*sm(.02,.18,s);c=mix(c,(.86,.30,.34),st*.72);q=np.random.default_rng(9);m=np.zeros((S,S),np.float32)
def trout(c):
    st=sm(.17,.04,np.abs(k-.50))*sm(.0,.18,s);c=mix(c,(.88,.33,.36),st*.72);q=np.random.default_rng(9);m=np.zeros((S,S),np.float32)
    for _ in range(330):
        ss,kk,r=q.uniform(.05,1),q.uniform(.42,.99)**.8,q.uniform(.5,1.05);m=np.maximum(m,np.exp(-(((s-ss)/(.0062*r))**2+((k-kk)/(.017*r))**2)**1.5))
    return mix(c,(.05,.055,.045),m*.92)
def cat(c): return mix(c,(.10,.11,.12),sm(1.1,1.8,n6)*sm(.3,.5,k)*.5)
def spots(f): return f*(1-.6*sm(.4,1.0,np.sin(X*230)*np.sin(Yf*260))[...,None])
W=(.86,.86,.78)
make('largemouth',[(0,W),(.25,(.74,.76,.55)),(.5,(.42,.50,.23)),(.75,(.24,.33,.12)),(1,(.10,.15,.06))],[(.20,.22,.10)],lm)
make('smallmouth',[(0,(.84,.80,.66)),(.25,(.66,.56,.32)),(.55,(.48,.37,.16)),(1,(.18,.13,.055))],[(.26,.20,.10)],sml,(.72,.16,.07))
make('bluegill',[(0,(.90,.52,.12)),(.22,(.86,.46,.13)),(.42,(.52,.44,.24)),(.65,(.27,.36,.34)),(1,(.11,.17,.17))],[(.17,.20,.17)],blg,(.45,.14,.06))
make('crappie',[(0,(.90,.92,.90)),(.4,(.76,.82,.78)),(.75,(.42,.50,.46)),(1,(.15,.21,.18))],[(.30,.32,.28),spots],crp,(.70,.60,.25))
make('pike',[(0,(.90,.88,.74)),(.18,(.66,.68,.40)),(.45,(.33,.42,.17)),(1,(.13,.20,.07))],[(.46,.27,.11),spots],pike,(.78,.68,.20))
make('walleye',[(0,(.92,.90,.80)),(.2,(.80,.70,.40)),(.5,(.60,.48,.16)),(1,(.22,.18,.06))],[(.42,.35,.15),spots],wal,(.78,.80,.72))
make('trout',[(0,(.92,.92,.90)),(.3,(.80,.80,.76)),(.6,(.56,.60,.44)),(.8,(.34,.42,.25)),(1,(.16,.23,.12))],[(.44,.36,.24),spots],trout)
make('catfish',[(0,(.88,.86,.80)),(.25,(.60,.62,.62)),(.55,(.36,.39,.41)),(1,(.14,.16,.18))],[(.24,.25,.27)],cat,(.55,.5,.3))

def snp(c): return mix(c,(.98,.62,.52),sm(.35,.9,np.sin(Yf*620+n12*.6))*sm(.15,.4,k)*sm(1,.7,k)*.30)
def grp(c):
    q=np.random.default_rng(4);m=np.zeros((S,S),np.float32)
    for r in range(7):
        for i in range(15):
            ss=(i+(r%2)*.5+q.uniform(-.2,.2))/15*.95+.16;kk=.22+r*.105+q.uniform(-.02,.02);d=((s-ss)/.026)**2+((k-kk)/.040)**2;m=np.maximum(m,np.exp(-d**2))
    return mix(c,(.13,.10,.08),np.clip(m,0,1)*.72+sm(.8,1.6,n12)*.2)
make('snapper',[(0,(.98,.80,.74)),(.25,(.95,.50,.40)),(.55,(.86,.24,.18)),(1,(.52,.09,.08))],[(.72,.16,.12)],snp,(.80,.10,.06))
make('grouper',[(0,(.74,.66,.56)),(.3,(.54,.45,.36)),(.6,(.36,.29,.22)),(1,(.16,.13,.10))],[(.20,.16,.13),spots],grp,(.70,.55,.25))
