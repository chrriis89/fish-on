import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
S=1024;b=np.asarray(Image.open('/tmp/v/fish1.jpg').convert('RGB')).astype(np.float32)/255;L=b@np.array([.3,.59,.11],np.float32)
import sys
ONLY=sys.argv[1:] # names to paint; none means all of them, and the normal map too
if not ONLY: Image.open('/tmp/v/fish2.jpg').save('public/tex/fish_n.jpg',quality=88)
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
    if ONLY and name not in ONLY: return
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

# ---- Lake Norman
def rows(n,k0,k1,num,rs,rk,seed,j=.2):
    q=np.random.default_rng(seed);m=np.zeros((S,S),np.float32)
    for r in range(n):
        for i in range(num):
            ss=(i+(r%2)*.5+q.uniform(-j,j))/num*.72+.27;kk=k0+(k1-k0)*r/max(1,n-1)+q.uniform(-.008,.008);d=((s-ss)/rs)**2+((k-kk)/rk)**2;m=np.maximum(m,np.exp(-d**1.6))
    return m
def spb(c):
    band=sm(.10,.035,np.abs(k-.55-.02*np.sin(s*9))+.05*(1-sm(-.2,.7,np.sin(s*62+n12*.6))))*sm(.16,.3,s);c=mix(c,(.06,.09,.05),band*.85)
    c=mix(c,(.10,.14,.06),sm(.5,1.2,np.sin(s*70+n6*.9)*.8+n6*.4)*sm(.66,.8,k)*.6);return mix(c,(.10,.13,.08),rows(5,.14,.42,26,.0095,.022,3)*.8)
make('spotbass',[(0,(.92,.92,.84)),(.28,(.80,.82,.62)),(.5,(.50,.58,.30)),(.75,(.28,.37,.15)),(1,(.11,.16,.07))],[(.25,.26,.13)],spb,(.70,.22,.08))
def stripes(c,amp,brk):
    m=np.zeros((S,S),np.float32)
    for i in range(7): kk=.27+i*.092;m=np.maximum(m,sm(.021,.010,np.abs(k-kk-.012*np.sin(s*5)-(sm(.45,.6,s)*brk*.035*((i%2)*2-1)*(i<4)))))
    cut=sm(-1.5,-.9,np.sin(s*31+n24*2.2)*1.3+n12*.5) if brk else 1
    return mix(c,(.055,.065,.07),m*cut*amp*sm(.20,.27,s))
make('hybrid',[(0,(.97,.97,.95)),(.35,(.88,.90,.89)),(.62,(.66,.71,.72)),(.82,(.32,.38,.40)),(1,(.10,.14,.16))],[(.30,.33,.34)],lambda c:stripes(c,.88,1),(.80,.74,.45))
make('whiteperch',[(0,(.96,.95,.92)),(.35,(.86,.87,.83)),(.62,(.62,.65,.58)),(.84,(.33,.37,.31)),(1,(.14,.17,.14))],[(.33,.33,.31)],lambda c:mix(stripes(c,.16,0),(.70,.62,.82),sm(.5,1.4,n24)*sm(.2,.35,k)*sm(.7,.5,k)*.16),(.75,.68,.42))
def yp(c):
    b=np.zeros((S,S),np.float32)
    for i in range(7): b=np.maximum(b,sm(.034,.014,np.abs(s-(.29+i*.103)-.006*n12)+.040*sm(.62,.18,k)))
    return mix(c,(.09,.13,.06),b*sm(.16,.34,k)*.88)
make('yperch',[(0,(.98,.95,.84)),(.2,(.95,.84,.44)),(.5,(.86,.70,.20)),(.78,(.48,.46,.15)),(1,(.17,.21,.09))],[(.62,.28,.07)],yp,(.80,.72,.35))
# ---- Dana Point, Catalina and San Clemente Island
def cal(c):
    ch=sm(.15,.75,np.sin(s*41+(np.floor(k*7.2)%2)*3.14+n12*.5)+.35*n6)*sm(.42,.56,k);c=mix(c,(.80,.78,.58),ch*.55)
    return mix(c,(.16,.15,.07),sm(.5,1.2,n6+.4*n3)*sm(.3,.5,k)*.45)
make('calico',[(0,(.95,.92,.80)),(.25,(.80,.74,.52)),(.5,(.45,.42,.20)),(.78,(.27,.27,.12)),(1,(.12,.13,.06))],[(.30,.27,.11),spots],cal,(.85,.62,.16))
def shp(c):
    h=sm(.315,.285,s+.01*n12+.03*(k-.5));t=sm(.665,.70,s+.012*n12);c=mix(c,(.045,.042,.05),np.clip(h+t,0,1)*.96)
    return mix(c,(.93,.90,.86),sm(.40,.30,k+s*.75)*sm(.21,.17,s)*.95)
make('sheephead',[(0,(.88,.52,.42)),(.3,(.80,.26,.20)),(.65,(.66,.13,.11)),(1,(.40,.07,.08))],[(.09,.07,.08)],shp,(.82,.16,.08))
make('wsb',[(0,(.98,.98,.97)),(.35,(.88,.90,.92)),(.6,(.64,.70,.76)),(.82,(.36,.45,.54)),(1,(.14,.21,.29))],[(.34,.38,.42)],lambda c:mix(mix(c,(.86,.70,.42),sm(.5,1.4,n24)*sm(.45,.6,k)*.22),(.08,.10,.12),sm(.034,.020,((s-.30)**2+((k-.40)*.4)**2)**.5)*.7),(.80,.72,.42))
def gsb(c):
    q=np.random.default_rng(12);m=np.zeros((S,S),np.float32)
    for _ in range(120):
        ss,kk,r=q.uniform(.24,1),q.uniform(.24,.9),q.uniform(.7,1.5);m=np.maximum(m,np.exp(-(((s-ss)/(.0115*r))**2+((k-kk)/(.030*r))**2)**1.5))
    return mix(mix(c,(.05,.05,.055),m*.80),(.60,.58,.54),sm(.7,1.6,n12)*.16)
make('gsb',[(0,(.72,.70,.66)),(.25,(.48,.47,.45)),(.55,(.30,.30,.30)),(1,(.10,.10,.11))],[(.10,.10,.11)],gsb,(.42,.34,.22))
make('vermil',[(0,(.98,.80,.70)),(.25,(.96,.56,.36)),(.55,(.90,.31,.15)),(1,(.55,.12,.08))],[(.80,.20,.09)],lambda c:mix(mix(c,(.42,.30,.28),sm(.35,1.2,n6*.7+n12*.5)*sm(.35,.55,k)*.55),(.99,.72,.52),sm(.022,.008,np.abs(k-.60-.05*np.sin(s*3)))*sm(.25,.3,s)*.6),(.95,.62,.15))
make('sable',[(0,(.70,.72,.72)),(.25,(.48,.51,.52)),(.5,(.25,.29,.30)),(1,(.07,.09,.095))],[(.13,.15,.155)],lambda c:mix(c,(.42,.47,.47),sm(.5,1.3,n6+.5*n3)*sm(.5,.65,k)*.4),(.62,.64,.52))
