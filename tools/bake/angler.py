# The angler on his knees, tending the bait tank: a body without arms, plus an upper arm and a forearm with hand that the game poses itself.
# Run from this folder: python3 angler.py, then node anglerpack.mjs
import numpy as np, json
from sdf import *
R=lambda a:rot('x',np.radians(a))
HIP=np.array([0,.06,-.02]);NECK=np.array([0,.585,-.02])
def body(p):
    two=lambda f:np.minimum(f(1),f(-1)); parts=[]
    q=(p-HIP)@R(15)+HIP          # torso leans over the tank
    h=(q-NECK)@R(24)+NECK        # and the head looks down into it
    fold=.004*np.sin(q[...,1]*70+np.sin(q[...,0]*40)*1.5)*np.sin(q[...,2]*33)
    t=smin(ell(q,(0,.17,-.02),(.175,.17,.13)),ell(q,(0,.40,-.03),(.195,.20,.125)),.09); t=smin(t,two(lambda s:ell(q,(s*.180,.500,-.03),(.080,.074,.076))),.05); parts.append((t+fold,SHIRT))
    v=smin(ell(q,(0,.20,-.02),(.195,.17,.158)),ell(q,(0,.38,-.03),(.200,.175,.155)),.08); v=np.maximum(v,-two(lambda s:ell(q,(s*.245,.46,-.02),(.085,.13,.10)))); v=np.maximum(v,q[...,1]-.50+np.abs(q[...,0])*.25); v=np.maximum(v,.055-q[...,1]); v=np.maximum(v,-ell(q,(0,.56,.08),(.085,.14,.12)))
    k=np.abs(((q[...,1]-.06)/.105)%1-.5)*.105; v=v+np.clip(.008-k,0,1)*.9; v=np.maximum(v,-np.maximum(np.abs(q[...,0])-.004,-q[...,2])); parts.append((v,VEST))
    parts.append((np.minimum(np.maximum(np.abs(q[...,1]-.17)-.012,v-.006),np.maximum(np.abs(q[...,1]-.31)-.012,v-.006)),STRAP))
    parts.append((smin(cap(h,(0,.50,-.03),(0,.64,-.005),.055,.052),ell(h,(0,.735,.005),(.078,.108,.095)),.03),SKIN))
    parts.append((smin(ell(h,(0,.70,.085),(.018,.022,.022)),two(lambda s:ell(h,(s*.079,.725,-.005),(.013,.03,.02))),.004),SKIN))
    parts.append((np.maximum(ell(h,(0,.735,-.015),(.086,.112,.098)),np.maximum(h[...,2]-.02,.655-h[...,1])),HAIR))
    crown=np.maximum(ell(h,(0,.775,-.002),(.092,.098,.108)),.765-h[...,1]); brim=np.maximum(ell(h,(0,.772,.10),(.082,.018,.115)),.05-h[...,2]); parts.append((smin(crown,brim,.008),CAP)); parts.append((ell(h,(0,.874,-.002),(.010,.007,.010)),TRIM))
    parts.append((np.maximum(np.maximum(np.abs(ell(h,(0,.735,.005),(.085,.114,.101)))-.004,np.abs(h[...,1]-.742)-.017),.02-h[...,2]),(.02,.02,.025)))
    leg=two(lambda s:smin(cap(p,(s*.09,.05,-.01),(s*.145,-.345,.07),.092,.070),cap(p,(s*.145,-.350,.07),(s*.130,-.362,-.34),.064,.050),.035)); parts.append((smin(leg,ell(p,(0,.045,-.03),(.175,.10,.135)),.05)+fold*1.2,PANTS))
    parts.append((two(lambda s:smin(ell(p,(s*.130,-.350,-.455),(.047,.062,.085)),cap(p,(s*.130,-.362,-.30),(s*.130,-.360,-.40),.057),.02)),BOOT))
    return parts
def upper(p):
    fold=.003*np.sin(p[...,2]*85+p[...,0]*30); return [(cap(p,(0,0,-.01),(0,0,.225),.060,.048)+fold,SHIRT)]
def fore(p): # elbow at the origin, a closed glove at z .30, thumb side up
    fold=.0025*np.sin(p[...,2]*90+p[...,0]*50); parts=[(cap(p,(0,0,0),(0,0,.215),.049,.037)+fold,SHIRT),(cap(p,(0,0,.205),(0,0,.232),.040,.038),(.13,.14,.15))]
    g=smin(cap(p,(0,0,.22),(0,0,.262),.027,.030),ell(p,(0,.002,.292),(.024,.042,.034)),.015)
    for i,y in enumerate((.030,.010,-.010,-.029)):
        r=.0115 if i<3 else .010; pts=[(.014,y,.312),(.000,y,.336),(-.022,y,.332),(-.030,y,.310),(-.020,y,.298)]
        for a,b in zip(pts[:-1],pts[1:]): g=smin(g,cap(p,a,b,r),.005)
    g=smin(g,smin(cap(p,(-.006,.036,.276),(-.024,.050,.300),.0135,.012),cap(p,(-.024,.050,.300),(-.026,.040,.326),.012,.0105),.006),.010); parts.append((g,GLOVE)); return parts
json.dump(dict(body=mesh(body,(-.34,-.46,-.60),(.34,.94,.46),.0105),upper=mesh(upper,(-.08,-.08,-.10),(.08,.08,.30),.009),fore=mesh(fore,(-.07,-.07,-.07),(.07,.08,.37),.0045)),open('/tmp/v/angler.json','w'))
