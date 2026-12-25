# Sculpts the angler and the gloved casting hand from signed distance shapes, then meshes them.
import numpy as np, json
from skimage.measure import marching_cubes
def cap(p,a,b,ra,rb=None):
    a,b=np.array(a,float),np.array(b,float); rb=ra if rb is None else rb; ba=b-a; h=np.clip(((p-a)@ba)/(ba@ba),0,1); return np.linalg.norm(p-a-h[...,None]*ba,axis=-1)-(ra+(rb-ra)*h)
def ell(p,c,r,ax=None):
    q=p-np.array(c,float); 
    if ax is not None: q=q@np.array(ax).T
    r=np.array(r,float); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-9)
def box(p,c,b,r):
    q=np.abs(p-np.array(c,float))-np.array(b,float)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def rot(ax,t): c,s=np.cos(t),np.sin(t); return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
SHIRT=(.16,.30,.40);VEST=(.62,.16,.09);SKIN=(.55,.34,.24);PANTS=(.30,.27,.21);BOOT=(.10,.08,.07);CAP=(.10,.14,.17);HAIR=(.10,.065,.04);GLOVE=(.07,.075,.085);TRIM=(.75,.72,.62);STRAP=(.05,.05,.055)
def driver(p):
    parts=[]
    m=lambda f:None
    def two(f,k=None): return np.minimum(f(1),f(-1))
    torso=smin(ell(p,(0,.17,-.02),(.175,.17,.13)),ell(p,(0,.40,-.03),(.195,.20,.125)),.09)
    torso=smin(torso,two(lambda s:ell(p,(s*.175,.505,-.03),(.075,.07,.075))),.05)
    arm=two(lambda s:smin(cap(p,(s*.205,.50,-.03),(s*.265,.29,.10),.058,.047),cap(p,(s*.265,.29,.10),(s*.165,.345,.375),.046,.034),.03))
    fold=.004*np.sin(p[...,1]*70+np.sin(p[...,0]*40)*1.5)*np.sin(p[...,2]*33)
    parts.append((smin(torso,arm,.035)+fold,SHIRT))
    vest=smin(ell(p,(0,.20,-.02),(.195,.17,.158)),ell(p,(0,.38,-.03),(.200,.175,.155)),.08)
    vest=np.maximum(vest,-(two(lambda s:ell(p,(s*.245,.46,-.02),(.085,.13,.10))))); vest=np.maximum(vest,p[...,1]-.50+np.abs(p[...,0])*.25); vest=np.maximum(vest,.055-p[...,1])
    vest=np.maximum(vest,-ell(p,(0,.56,.08),(.085,.14,.12)))
    q=np.abs(((p[...,1]-.06)/.105)%1-.5)*.105; vest=vest+np.clip(.008-q,0,1)*.9; vest=np.maximum(vest,-np.maximum(np.abs(p[...,0])-.004,-p[...,2]))
    parts.append((vest,VEST))
    parts.append((np.minimum(np.maximum(np.abs(p[...,1]-.17)-.012,vest-.006),np.maximum(np.abs(p[...,1]-.31)-.012,vest-.006)),STRAP))
    parts.append((smin(cap(p,(0,.52,-.03),(0,.64,-.005),.055,.052),ell(p,(0,.735,.005),(.078,.108,.095)),.03),SKIN))
    parts.append((smin(ell(p,(0,.70,.085),(.018,.022,.022)),two(lambda s:ell(p,(s*.079,.725,-.005),(.013,.03,.02))),.004),SKIN))
    parts.append((np.maximum(ell(p,(0,.735,-.015),(.086,.112,.098)),np.maximum(p[...,2]-.02,.655-p[...,1])),HAIR))
    crown=np.maximum(ell(p,(0,.775,-.002),(.092,.098,.108)),.765-p[...,1]); brim=np.maximum(ell(p,(0,.772,.10),(.082,.018,.115)),.05-p[...,2]); parts.append((smin(crown,brim,.008),CAP)); parts.append((ell(p,(0,.874,-.002),(.010,.007,.010)),TRIM))
    parts.append((np.maximum(np.maximum(np.abs(ell(p,(0,.735,.005),(.085,.114,.101)))-.004,np.abs(p[...,1]-.742)-.017),.02-p[...,2]),(.02,.02,.025)))
    leg=two(lambda s:smin(cap(p,(s*.085,.075,.02),(s*.13,.115,.45),.088,.066),cap(p,(s*.13,.115,.45),(s*.135,-.30,.52),.062,.050),.03)); parts.append((smin(leg,ell(p,(0,.06,-.03),(.175,.09,.13)),.05)+fold*1.2,PANTS))
    parts.append((two(lambda s:smin(ell(p,(s*.14,-.375,.59),(.048,.045,.115)),cap(p,(s*.135,-.26,.515),(s*.135,-.36,.53),.056),.02)),BOOT))
    parts.append((two(lambda s:smin(ell(p,(s*.155,.365,.41),(.036,.036,.045)),cap(p,(s*.165,.345,.36),(s*.158,.36,.40),.034),.015)),GLOVE))
    return parts
def hand(p):
    # right fist around a grip running along +Y at the origin; forearm leaves toward -Z,-Y
    parts=[]; g=None
    palm=smin(ell(p,(.030,-.005,-.012),(.022,.046,.036)),ell(p,(.012,-.012,-.034),(.030,.040,.018)),.02)
    for i,y in enumerate((.031,.009,-.013,-.034)):
        r=.0108 if i<3 else .0095; R=.0265-(.001*i); pts=[(R*np.cos(t),y+.002*np.sin(t),R*np.sin(t)) for t in np.linspace(-.5,3.35,7)]
        f=None
        for a,b in zip(pts[:-1],pts[1:]): c=cap(p,a,b,r); f=c if f is None else smin(f,c,.004)
        palm=smin(palm,f,.0045)
    th=smin(cap(p,(.018,.020,-.034),(-.008,.046,-.024),.0135,.0115),cap(p,(-.008,.046,-.024),(-.012,.064,-.002),.0115,.0100),.006); palm=smin(palm,th,.010)
    wrist=cap(p,(.016,-.018,-.036),(.026,-.060,-.085),.024,.026); gl=smin(palm,wrist,.02); parts.append((gl,GLOVE))
    cuff=np.maximum(cap(p,(.022,-.045,-.068),(.030,-.075,-.105),.031,.034),0*p[...,0]-1); parts.append((cuff,(.13,.14,.15)))
    fold=.0025*np.sin(np.linalg.norm(p-np.array([.03,-.07,-.1]),axis=-1)*95+p[...,0]*60)
    parts.append((smin(cap(p,(.030,-.078,-.108),(.075,-.24,-.36),.038,.056),cap(p,(.075,-.24,-.36),(.10,-.34,-.52),.056,.062),.02)+fold,SHIRT)); return parts
def mesh(fn,lo,hi,s):
    ax=[np.arange(l,h+s,s) for l,h in zip(lo,hi)]; P=np.stack(np.meshgrid(*ax,indexing='ij'),-1); D=np.stack([d for d,_ in fn(P)]).min(0)
    v,f,_,_=marching_cubes(D,0,spacing=(s,)*3); v+=np.array(lo); ds=fn(v); ids=np.stack([d for d,_ in ds]).argmin(0); col=np.array([c for _,c in ds])[ids]
    e=s*.6; g=lambda q:np.stack([d for d,_ in fn(q)]).min(0); n=np.stack([g(v+np.eye(3)[k]*e)-g(v-np.eye(3)[k]*e) for k in range(3)],-1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    ao=np.ones(len(v)); 
    for k,w in((3,.5),(8,.35),(16,.25)): ao-=w*np.clip(1-g(v+n*s*k)/(s*k),0,1)
    return dict(p=v.round(5).ravel().tolist(),n=n.round(4).ravel().tolist(),c=(col*np.clip(ao,.25,1)[:,None]).round(4).ravel().tolist(),i=f.ravel().tolist())
if __name__=='__main__': json.dump(dict(driver=mesh(driver,(-.42,-.46,-.24),(.42,.92,.74),.0105),hand=mesh(hand,(-.06,-.42,-.60),(.18,.09,.05),.0036)),open('/tmp/v/sdf.json','w'))
