"""Path-traced food, all geometry from code. usage: food.py out_dir item[,item] [size] [samples]"""
import bpy,sys,math,os,numpy as np
from skimage.measure import marching_cubes
HERE=os.path.dirname(os.path.abspath(__file__))
rng=np.random.default_rng(7)
# ---------- noise ----------
def vnoise(p,seed=0):
    p=np.asarray(p,float);i=np.floor(p).astype(np.int64);f=p-i;f=f*f*f*(f*(f*6-15)+10)
    def h(a):
        n=(a[:,0]*374761393+a[:,1]*668265263+a[:,2]*2147483647+seed*1274126177)&0xffffffff
        n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535.
    r=0
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1):
                w=(f[:,0] if dx else 1-f[:,0])*(f[:,1] if dy else 1-f[:,1])*(f[:,2] if dz else 1-f[:,2])
                r=r+w*h(i+np.array([dx,dy,dz]))
    return r*2-1
def fbm(p,o=4,seed=0,g=.5):
    r=0;a=1;t=0
    for k in range(o): r=r+a*vnoise(np.asarray(p)*2**k+17.3*k,seed+k);t+=a;a*=g
    return r/t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t): t=np.asarray(t)[:,None];return np.asarray(a)*(1-t)+np.asarray(b)*t
def lin(h): c=np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# ---------- mesh ----------
def mesh(name,v,f,mat,col=None,uv=None,smooth=True):
    v=np.asarray(v,np.float32);m=bpy.data.meshes.new(name);m.from_pydata(v.tolist(),[],np.asarray(f).tolist() if isinstance(f,np.ndarray) else f);m.update()
    if smooth: m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
    if col is not None:
        a=m.color_attributes.new('C','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[np.clip(col,0,1),np.ones(len(v))].astype(np.float32).ravel())
    if uv is not None:
        l=np.zeros(len(m.loops),int);m.loops.foreach_get('vertex_index',l);u=m.uv_layers.new(name='UV');u.data.foreach_set('uv',np.asarray(uv,np.float32)[l].ravel())
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    if mat: m.materials.append(mat)
    return o
def grid(nu,nv,wrap=True):
    f=[]
    for j in range(nv-1):
        for i in range(nu if wrap else nu-1):
            a=j*nu+i;b=j*nu+(i+1)%nu;f.append((a,b,b+nu,a+nu))
    return f
def revolve(prof,nu=256):
    prof=np.asarray(prof,float);t=np.linspace(0,2*np.pi,nu,endpoint=False);r=prof[:,0][:,None];z=prof[:,1][:,None]
    return np.stack([(r*np.cos(t)).ravel(),(r*np.sin(t)).ravel(),(z+0*t).ravel()],1),grid(nu,len(prof))
def resamp(p,n):
    p=np.asarray(p,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];s=np.linspace(0,d[-1],n);return np.c_[np.interp(s,d,p[:,0]),np.interp(s,d,p[:,1])]
def smoothp(p,n=120,it=30):
    q=resamp(p,n)
    for _ in range(it): q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
    return q
def sdf(fn,lo,hi,res):
    ax=[np.arange(l,h,res) for l,h in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1);s=G.shape[:3];d=fn(G.reshape(-1,3)).reshape(s)
    v,f,_,_=marching_cubes(d,0,spacing=(res,)*3);return v+np.array(lo),f[:,::-1]
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def caps(p,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);d=b-a;h=np.clip(((p-a)@d)/(d@d),0,1);return np.linalg.norm(p-a-h[:,None]*d,axis=1)-(ra+(rb-ra)*h)
# ---------- materials ----------
def mat(name,color=None,rough=.5,sss=0,sssr=(1,.4,.2),sssc=.1,coat=0,coatr=.1,trans=0,ior=1.45,bump=0,bscale=20,spec=.5,img=None,metal=0,bdet=6):
    m=bpy.data.materials.new(name)
    try: m.use_nodes=True
    except Exception: pass
    n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED');I=b.inputs
    if img:
        t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.join(HERE,img));l.new(t.outputs['Color'],I['Base Color'])
    elif color is None:
        a=n.new('ShaderNodeVertexColor');a.layer_name='C';l.new(a.outputs['Color'],I['Base Color'])
    else: I['Base Color'].default_value=(*(lin(color) if isinstance(color,str) else color),1)
    I['Roughness'].default_value=rough;I['Metallic'].default_value=metal;I['IOR'].default_value=ior;I['Specular IOR Level'].default_value=spec
    I['Subsurface Weight'].default_value=sss;I['Subsurface Radius'].default_value=sssr;I['Subsurface Scale'].default_value=sssc
    I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=coatr;I['Transmission Weight'].default_value=trans
    if bump:
        no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=bscale;no.inputs['Detail'].default_value=bdet;bu=n.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bump;bu.inputs['Distance'].default_value=.03
        tc=n.new('ShaderNodeTexCoord');l.new(tc.outputs['Object'],no.inputs['Vector']);l.new(no.outputs[0],bu.inputs['Height']);l.new(bu.outputs['Normal'],I['Normal'])
        # coat keeps the smooth normal, so glaze stays glossy over the crumb
    return m
def put(o,loc=(0,0,0),rot=(0,0,0),s=1): o.location=loc;o.rotation_euler=rot;o.scale=(s,)*3 if np.isscalar(s) else s;return o
# ---------- parts ----------
def seeds(n,R,H,z0,rmax=.8):
    u=np.linspace(0,np.pi,9);w=np.linspace(0,2*np.pi,12,endpoint=False);base=[];
    for a in u:
        for b in w: base.append((math.sin(a)*math.cos(b)*.024*(1-.35*math.cos(a)),math.sin(a)*math.sin(b)*.012,math.cos(a)*.036))
    base=np.array(base);F=np.array(grid(12,9));V={0:[],1:[]};Fs={0:[],1:[]};pts=[];k=0
    while len(pts)<n and k<20000:
        k+=1;r=rmax*math.sqrt(rng.random());t=rng.random()*2*np.pi;x,y=r*math.cos(t),r*math.sin(t)
        if any((x-a)**2+(y-b)**2<.0034 for a,b in pts): continue
        pts.append((x,y))
    for x,y in pts:
        r=math.hypot(x,y);z=z0+H*(1-(r/R)**2.6)**(1/2.1);e=.01;zr=(z0+H*(1-((r+e)/R)**2.6)**(1/2.1)-z)/e
        nr=np.array([-zr*x/(r+1e-6),-zr*y/(r+1e-6),1]);nr/=np.linalg.norm(nr);a=rng.random()*6.28;t=np.cross(nr,[math.cos(a),math.sin(a),0]);t/=np.linalg.norm(t);b=np.cross(nr,t)
        q=base*rng.uniform(.85,1.15);w=q[:,2:3]*t+q[:,0:1]*b+q[:,1:2]*nr+np.array([x,y,z+.006]);c=int(rng.random()<.3)
        Fs[c].append(F+len(V[c])*len(base));V[c].append(w)
    for c,col in((0,'#f0dcae'),(1,'#1d1712')):
        if V[c]: mesh('seed',np.concatenate(V[c]),np.concatenate(Fs[c]),mat('seed%d'%c,col,.35,sss=.2 if c==0 else 0,coat=.3))
def buntop(z=0,glaze=True):
    R,H=1.06,.66
    r=np.linspace(0.0005,1,150)*R;dome=np.c_[r,H*(1-(r/R)**2.6)**(1/2.1)]
    side=[(R*1.0,0),(R*.995,-.05),(R*.96,-.11),(R*.88,-.13),(R*.5,-.12),(0.0005,-.12)]
    p=np.r_[dome,resamp(side,90)];q=p.copy()
    for _ in range(12): q[1:-1]=(q[:-2]+2*q[1:-1]+q[2:])/4
    v,f=revolve(q,320);n=fbm(v*1.5,3,3);rad=np.hypot(v[:,0],v[:,1]);v=v*(1+.022*n[:,None]);v[:,2]+=.012*fbm(v*5,3,9)
    h=v[:,2]/H;c=mix(lin('#e9b468'),lin('#c06a1c'),ss(-.12,.22,h+.10*n));c=mix(c,lin('#8a3d0c'),ss(.25,.95,h+.28*fbm(v*2.2,4,5))*.9);c=mix(c,lin('#f3dcae'),ss(-.03,-.13,h)*(rad<R*1.2))
    o=mesh('top',v+[0,0,z],f,mat('brioche',None,.42,sss=.12,sssr=(1,.5,.2),sssc=.12,coat=.75 if glaze else .25,coatr=.09,bump=.10,bscale=14),c);seeds(210,R,H,z,.86);return o
def bunbot(z=0):
    R=1.03;p=smoothp([(0.0005,-.02),(R*.72,-.02),(R*.98,.05),(R*1.03,.2),(R*.98,.33),(R*.9,.36),(0.0005,.36)],170,10)
    v,f=revolve(p,300);n=fbm(v*1.6,3,31);v[:,:2]*=(1+.02*n)[:,None];v[:,2]+=.02*fbm(v*6,3,8)*ss(.25,.36,v[:,2])
    c=mix(lin('#a9561a'),lin('#dc9a4a'),ss(-.02,.24,v[:,2]+.05*n));c=mix(c,lin('#f6e0b0'),ss(.27,.34,v[:,2]));c=mix(c,lin('#a8642c'),ss(.34,.37,v[:,2])*ss(.0,.35,fbm(v*3,4,2))*.8)
    return mesh('bot',v+[0,0,z],f,mat('bunb',None,.6,sss=.15,sssc=.1,bump=.25,bscale=22),c)
def patty(z=0,seed=0,R=1.08,h=.26):
    p=smoothp([(0.0005,0),(R*.9,0),(R*1.0,h*.3),(R,h*.6),(R*.9,h),(0.0005,h)],220,8);v,f=revolve(p,520);t=np.arctan2(v[:,1],v[:,0]);rad=np.hypot(v[:,0],v[:,1])
    v[:,:2]*=(1+.05*fbm(np.c_[np.cos(t)*2.2,np.sin(t)*2.2,0*t],3,seed+40)*ss(.3,1,rad))[:,None]
    n=fbm(v*7,4,seed+50,.6);cell=np.abs(fbm(v*11,3,seed+60));nn=np.c_[v[:,0]/(rad+1e-6)*ss(.75*R,R,rad),v[:,1]/(rad+1e-6)*ss(.75*R,R,rad),np.sign(v[:,2]-h/2)*(1-ss(.8*R,R,rad))]
    d=.075*n-.05*cell;v+=nn*d[:,None]
    c=mix(lin('#2a1108'),lin('#6a3115'),ss(-.35,.4,n));c=mix(c,lin('#8f4a22'),ss(.2,.6,n)*.7)
    return mesh('patty',v+[0,0,z],f,mat('meat',None,.45,coat=.35,coatr=.22,bump=.9,bscale=26,bdet=8),c)
def cheese(z=0,rot=.4,s=1.0,R=1.2,col='#f59a12'):
    n=150;u=np.linspace(-1,1,n);X,Y=np.meshgrid(u,u);x=X.ravel()*s;y=Y.ravel()*s;c0,s0=math.cos(rot),math.sin(rot);x,y=x*c0-y*s0,x*s0+y*c0;r=np.hypot(x,y);e=np.maximum(r-R*.93,0)
    drop=e*.9+e**2*1.5;k=np.where(r>R*.93,(R*.93+e*.5)/np.maximum(r,1e-6),1)
    v=np.c_[x*k,y*k,-drop+.02*fbm(np.c_[x,y,0*x]*2,2,4)];f=grid(n,n,False);o=mesh('cheese',v+[0,0,z],f,mat('ched',col,.28,sss=.45,sssr=(1,.45,.08),sssc=.14,coat=.45,coatr=.18,bump=.04,bscale=8))
    m=o.modifiers.new('s','SOLIDIFY');m.thickness=.045;m.offset=1;b=o.modifiers.new('b','BEVEL');b.width=.014;b.segments=3;return o
def lettuce(z=0,seed=0,R0=.5,R=1.27,amp=.13):
    nu,nv=900,60;t=np.linspace(0,2*np.pi,nu,endpoint=False);w=np.linspace(0,1,nv);T,W=np.meshgrid(t,w);T=T.ravel();W=W.ravel();cir=np.c_[np.cos(T),np.sin(T),0*T]
    edge=1+.07*fbm(cir*3,3,seed);r=R0+(R*edge-R0)*W;ph=6*fbm(cir*1.6,3,seed+5)
    a=amp*1.25*W**1.9*(np.sin(T*13+ph*2+W*1.5)+.55*np.sin(T*29+ph*3))*(.75+.6*fbm(cir*2.5,2,seed+9));zz=a-.10*W**2.4*(1+.7*fbm(cir*2,2,seed+3))
    r+=.035*W**2*np.sin(T*47+ph)
    v=np.c_[r*np.cos(T),r*np.sin(T),zz];rib=np.abs(np.sin(T*11+ph*.8+2*W))**14
    c=mix(lin('#cfe07a'),lin('#5fa51e'),ss(.2,.75,W));c=mix(c,lin('#2f7a12'),ss(.7,1,W+.25*fbm(v*4,3,seed)));c=mix(c,lin('#dcebA0'.lower()),rib*(1-W*.7)*.7)
    o=mesh('let',v+[0,0,z],grid(nu,nv),mat('let',None,.36,sss=.35,sssr=(.3,1,.1),sssc=.05,coat=.3,coatr=.2,bump=.35,bscale=11),c);o.modifiers.new('s','SOLIDIFY').thickness=.014;return o
def tomato(z=0,x=0,y=0,R=.56,h=.12,rot=0):
    n=260;p=smoothp([(0.0005,h/2),(R*.94,h/2),(R*1.0,h*.25),(R*1.0,-h*.25),(R*.94,-h/2),(0.0005,-h/2)],200,3);v,f=revolve(p,n);t=np.arctan2(v[:,1],v[:,0]);r=np.hypot(v[:,0],v[:,1])/R
    k=5;a=((t/(2*np.pi)*k)%1)-.5;pod=ss(.30,.22,np.sqrt((a*1.35*np.clip(r,.2,1))**2*1.0+((r-.58)*1.0)**2)+.03*fbm(v*8,2,3));sd=ss(.35,.55,vnoise(np.c_[v[:,0]*17/R,v[:,1]*17/R,0*t],4))*pod
    c=mix(lin('#e2371c'),lin('#c21c0c'),ss(.80,.9,r));c=mix(c,lin('#f07a4a'),ss(.25,.05,r)*.8);c=mix(c,lin('#b8200b'),pod*.75);c=mix(c,lin('#f0c26a'),sd*.95);v[:,2]*=1-.18*pod*(1-sd)
    return put(mesh('tom',v,f,mat('tom',None,.12,sss=.35,sssr=(1,.2,.1),sssc=.1,coat=.8,coatr=.04,bump=.07,bscale=16),c),(x,y,z),(0,0,rot))
def onion(z=0,x=0,y=0,R=.5,rings=3,h=.09):
    for i in range(rings):
        r=R-i*.095;p=[(r+.036*math.cos(a),h/2*math.sin(a)*1.05) for a in np.linspace(0,2*np.pi,28)];v,f=revolve(p,200);t=np.arctan2(v[:,1],v[:,0]);rr=np.hypot(v[:,0],v[:,1]);v[:,:2]*=(1+.03*np.sin(t*2+i))[:,None];c=mix(lin('#f3e6f0'),lin('#8f2a6a'),ss(r+.012,r+.034,rr))
        put(mesh('on',v,f,mat('on',None,.15,sss=.5,sssr=(1,.6,.9),sssc=.08,coat=.6,coatr=.05),c),(x+.01*i,y,z+.006*i))
def pickle(z=0,x=0,y=0,R=.27,h=.075,tilt=(0,0,0)):
    p=smoothp([(0.0005,h/2),(R*.93,h/2),(R,h*.2),(R,-h*.2),(R*.93,-h/2),(0.0005,-h/2)],90,2);v,f=revolve(p,240);t=np.arctan2(v[:,1],v[:,0]);r=np.hypot(v[:,0],v[:,1])/R;v[:,:2]*=(1+.035*np.sin(t*18)*ss(.8,1,r))[:,None]
    c=mix(lin('#c9cf5a'),lin('#a3b233'),ss(.3,.75,r));c=mix(c,lin('#3f6212'),ss(.88,.97,r));c=mix(c,lin('#e6e6a0'),ss(.4,.6,vnoise(np.c_[v[:,0]*40,v[:,1]*40,0*t],2))*ss(.6,.3,r)*.8)
    return put(mesh('pk',v,f,mat('pk',None,.15,sss=.4,sssr=(.6,1,.2),sssc=.06,coat=.7,coatr=.05,bump=.06),c),(x,y,z),tilt)
SA='#f2a65a'
def sauce(z=0,R=.95,drips=11,col='#e8873a',seed=0,h=.07,mx=.42,res=.022):
    r=np.random.default_rng(seed);D=[(a+r.uniform(-.2,.2),r.uniform(.08,mx),r.uniform(.045,.085)) for a in np.linspace(0,2*np.pi,drips,endpoint=False)]
    def fn(p):
        rad=np.hypot(p[:,0],p[:,1]);t=np.arctan2(p[:,1],p[:,0]);Rr=R*(1+.05*np.sin(3*t+seed)+.04*np.sin(7*t));q=np.stack([np.maximum(rad-Rr,0),np.maximum(np.abs(p[:,2])-h*.35,0)],1);d=np.linalg.norm(q,axis=1)-h*.65
        for a,L,w in D:
            c,s=math.cos(a),math.sin(a);k=R*1.02;d=smin(d,caps(p,(c*k*.93,s*k*.93,0),(c*k*1.03,s*k*1.03,-.03),w,w),.06);d=smin(d,caps(p,(c*k*1.03,s*k*1.03,-.02),(c*k*1.06,s*k*1.06,-L),w*.62,w*.98),.05)
        return d
    v,f=sdf(fn,(-1.35,-1.35,-.65),(1.35,1.35,.2),res);return mesh('sauce',v+[0,0,z],f,mat('sauce',col,.12,sss=.35,sssr=(1,.5,.2),sssc=.12,coat=1,coatr=.03,bump=.03,bscale=7))
def tender(seed=0,L=1.0,W=.27,dip=None):
    r=np.random.default_rng(seed);b=r.uniform(-.25,.25);b2=r.uniform(-.1,.1);nu,nv=420,520;t=np.linspace(0,2*np.pi,nu,endpoint=False);s=np.linspace(-1,1,nv);T,S=np.meshgrid(t,s);T=T.ravel();S=S.ravel()
    wd=W*(1-np.abs(S)**3.2)**.5*(1+.16*np.sin(S*2+seed)+.12*np.sin(S*5+seed*2));x=S*L;y=b*(1-S*S)+wd*np.cos(T)*1.12;z=b2*(1-S*S)+wd*np.sin(T)*.74;v=np.c_[x,y,z];n=np.c_[.35*S,np.cos(T)/1.12,np.sin(T)/.74];n/=np.linalg.norm(n,axis=1)[:,None]
    lo=fbm(v*3.2,3,seed);q=v+.06*np.c_[fbm(v*5,2,seed+1),fbm(v*5,2,seed+2),fbm(v*5,2,seed+3)];rid=1-np.abs(fbm(q*6.5,3,seed+11));fl=1-np.abs(fbm(q*14,3,seed+21));d=.05*lo+.13*(rid**3-.45)+.055*(fl**3-.4);d*=ss(1.0,.93,np.abs(S));v+=n*d[:,None]
    m=ss(.02,.95,rid**3*.65+fl**3*.35);c=mix(lin('#a4500f'),lin('#dd8d2a'),m);c=mix(c,lin('#f3c26a'),ss(.55,.95,m));c=mix(c,lin('#7d3408'),ss(.1,.6,fbm(v*2.6,3,seed+31))*.55);spk=ss(.5,.62,vnoise(v*42,seed));c=mix(c,lin('#4a1c06'),spk*.55)
    o=mesh('ten',v,grid(nu,nv),mat('crust',None,.5,sss=.12,sssr=(1,.5,.2),sssc=.06,coat=.22,coatr=.25,bump=.7,bscale=30,bdet=8),c);return o
def fillet(z=0,seed=3):
    o=tender(seed,1.12,.62);o.rotation_euler=(0,0,.3);o.scale=(1.02,1.35,.42);o.location=(0,0,z+.2);return o
_fr=0
def fry(L=1.3,w=.105,seed=0):
    r=np.random.default_rng(seed);nu,nv=40,70;a=np.linspace(0,2*np.pi,nu,endpoint=False);pr=np.c_[np.sign(np.cos(a))*np.abs(np.cos(a))**.32,np.sign(np.sin(a))*np.abs(np.sin(a))**.32]*w;s=np.linspace(-1,1,nv);b=r.uniform(-.09,.09);b2=r.uniform(-.06,.06);V=[]
    for u in s:
        k=(1-abs(u)**22)**.5 if abs(u)<1 else .02;V.append(np.c_[pr[:,0]*k+b*(1-u*u),pr[:,1]*k+b2*(1-u*u),np.full(nu,u*L/2)])
    v=np.concatenate(V);n=fbm(v*4,3,seed);v[:,:2]*=(1+.09*n+.03*fbm(v*13,2,seed+3))[:,None];ed=np.tile(ss(1.05,1.32,np.hypot(pr[:,0],pr[:,1])/w),nv);en=ss(.44,.5,np.abs(v[:,2])/L)
    c=mix(lin('#f7cd62'),lin('#e09c2c'),np.clip(ed*.65+en*.6+.5*ss(.1,.6,n),0,1));c=mix(c,lin('#a9601a'),en*ss(.0,.5,fbm(v*7,2,seed+7)))
    return mesh('fry',v,grid(nu,nv)+[tuple(range(nu))[::-1],tuple(range((nv-1)*nu,nv*nu))],mat('fry',None,.42,sss=.3,sssr=(1,.6,.2),sssc=.09,coat=.25,coatr=.2,bump=.3,bscale=24),c)
def cup(R=.42,h=.36,col='#ea5a2a',herbs=True,seed=0):
    g=smoothp([(0.0005,0),(R*.78,0),(R*.82,.02),(R,h),(R*1.06,h+.01),(R*1.06,h+.03),(R*.985,h+.03),(R*.80,.045),(0.0005,.04)],160,2);v,f=revolve(g,160);mesh('cup',v,f,mat('pl','#ffffff',.08,trans=.75,ior=1.35,sss=0)).visible_shadow=False
    n=130;pr=np.linspace(0,1,n);p=[(max(r*R*.95,.0005),h*.86+.018*math.cos(r*11)*(1-r)) for r in pr]+[(R*.80,.06),(0.0005,.055)];v,f=revolve(p,200);t=np.arctan2(v[:,1],v[:,0]);rr=np.hypot(v[:,0],v[:,1])/R;top=v[:,2]>h*.6;v[:,2]+=top*(.022*np.sin(t+rr*9)*ss(1,.6,rr)+.012*fbm(v*5,2,seed))
    c=np.tile(lin(col),(len(v),1));
    if herbs:
        s=ss(.48,.56,vnoise(v*[34,34,8],seed+2))*top;c=mix(c,lin('#2f5a14'),s*.9)
    mesh('sauce',v,f,mat('dip',None,.14,sss=.35,sssr=(1,.6,.4),sssc=.1,coat=.9,coatr=.05,bump=.05,bscale=10),c)
def parent(new,loc=(0,0,0),rot=(0,0,0),s=1):
    e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e)
    for o in new:
        if o.parent is None and o is not e: o.parent=e
    return put(e,loc,rot,s)
def group(fn,*a,loc=(0,0,0),rot=(0,0,0),s=1,**k):
    b=set(bpy.data.objects);fn(*a,**k);return parent([o for o in bpy.data.objects if o not in b],loc,rot,s)
def glassbody(R0,R1,H,th=.045,base=.12):
    p=resamp([(0.0005,0),(R0*.94,0),(R0,.03),(R1,H-.02),(R1-.5*th,H),(R1-th,H-.02),(R0-th,base),(0.0005,base)],220);return revolve(p,200)
def cube(s=.3,seed=0):
    bpy.ops.mesh.primitive_cube_add(size=s);o=bpy.context.object;b=o.modifiers.new('b','BEVEL');b.width=s*.13;b.segments=5;o.data.polygons.foreach_set('use_smooth',np.ones(6,bool));o.data.materials.append(mat('ice','#f4fbff',.04,trans=.96,ior=1.31,bump=.25,bscale=4));o.visible_shadow=False;return o
def bean(seed=0):
    nu,nv=120,90;t=np.linspace(0,2*np.pi,nu,endpoint=False);s=np.linspace(-1,1,nv);T,S=np.meshgrid(t,s);T=T.ravel();S=S.ravel();w=np.sqrt(np.maximum(1-S*S,0));x=S*.5;y=.36*w*np.cos(T);z=.25*w*np.sin(T);fl=z>0;z=np.where(fl,z*.6,z);g=np.exp(-((y-.03*np.sin(S*5))/.035)**2)*fl*w;z-=g*.12
    v=np.c_[x,y,z];v*=(1+.02*fbm(v*5,3,seed))[:,None];c=mix(lin('#5a2c12'),lin('#2c1206'),ss(-.4,.5,fbm(v*3,3,seed)));c=mix(c,lin('#a06a3a'),g*.7);return mesh('bean',v,grid(nu,nv),mat('bean',None,.32,coat=.5,coatr=.15,bump=.18,bscale=18),c)
def paperflat(R=1.7,z=0,seed=0,crump=.09,s=2):
    n=420;u=np.linspace(-1,1,n);X,Y=np.meshgrid(u,u);p=np.c_[X.ravel()*R,Y.ravel()*R,0*X.ravel()];d=np.abs(fbm(p*1.1,4,seed));e=np.maximum(np.abs(p[:,0]),np.abs(p[:,1]))/R;p[:,2]=crump*(1-d*2.5)+.35*ss(.72,1.05,e)*(.6+.8*fbm(p*1.3,2,seed+4))+z
    uv=np.c_[X.ravel(),Y.ravel()]*.5+.5;return mesh('pap',p,grid(n,n,False),mat('pap',None,.75,img='paper.png',spec=.25),uv=uv)
# ---------- assembled dishes ----------
def P(part,z,**k): return dict(top=buntop,bot=bunbot,let=lettuce,pat=patty,ch=cheese,sa=sauce)[part](z,**k)
def rings(z): onion(z,-.28,-.5,.46);onion(z+.01,.42,-.3,.42);onion(z,.0,.45,.46)
def toms(z): tomato(z,-.42,-.38,.55);tomato(z+.03,.44,-.36,.55,rot=1);tomato(z+.01,0,.45,.55,rot=2)
def pks(z): pickle(z,-.5,-.72,tilt=(.1,0,0));pickle(z+.01,.1,-.86,tilt=(.12,0,0));pickle(z,.62,-.55);pickle(z,0,0);pickle(z,-.6,.4);pickle(z,.5,.5)
STACK=[('bot',lambda z:bunbot(z)),('let',lambda z:lettuce(z+.10,1)),('tom',toms),('pat',lambda z:patty(z,1)),('ch',lambda z:cheese(z+.02,.5)),('pat2',lambda z:patty(z,2)),('ch2',lambda z:cheese(z+.02,1.1)),('pk',pks),('sa',lambda z:sauce(z,.93,12,seed=4)),('top',lambda z:buntop(z))]
ZS=dict(bot=0,let=.36,tom=.55,pat=.60,ch=.86,pat2=.87,ch2=1.13,pk=1.17,sa=1.23,top=1.36)
def burger():
    for n,f in STACK: f(ZS[n])
def glaseada(): # the saucy one from the feed: glaze poured over the bun
    bunbot(0);lettuce(.44,1);patty(.52,1);cheese(.80,.5);patty(.81,2);cheese(1.09,1.2);patty(1.10,5);sauce(1.36,.95,13,'#c9641c',seed=2,mx=.5);buntop(1.47)
    R,H=1.06,.66
    def fn(p):
        rad=np.hypot(p[:,0],p[:,1]);t=np.arctan2(p[:,1],p[:,0]);r=np.minimum(rad,1.03);z=H*(1-(r/R)**2.6)**(1/2.1);lim=.70+.13*np.sin(3*t+1)+.10*np.sin(5*t+.5)+.12*np.maximum(np.sin(8*t),0)
        thick=.05*ss(lim,lim-.09,rad)-.03*ss(lim-.03,lim+.03,rad);return (np.abs(p[:,2]-z)-thick)*.6
    v,f=sdf(fn,(-1.1,-1.1,.1),(1.1,1.1,.8),.02);mesh('gl',v+[0,0,1.475],f,mat('gl','#b04a10',.1,sss=.25,sssc=.1,coat=1,coatr=.02))
def crispy():
    bunbot(0);lettuce(.46,8);pickle(.5,-.4,-.85);pickle(.51,.35,-.9);fillet(.40);sauce(.93,.86,9,'#f7ead2',seed=9,mx=.34);cheese(.97,.2,.95,1.08);rings(1.05);buntop(1.13)
def tenders():
    paperflat(1.75,0,2);r=[(-.55,.15,.36,.35,1),(.05,.45,.36,-.2,2),(.5,.1,.40,.55,3),(-.2,-.15,.78,-.5,4),(.35,.2,.92,.15,6)]
    for x,y,z,a,s in r: put(tender(s,.92,.25),(x,y,z),(.1*s,.12*(s%3-1),a+.9))
    group(cup,.36,.32,'#f6eedd',seed=1,loc=(-.62,-1.0,.12));group(cup,.36,.32,'#d8401a',False,seed=2,loc=(.12,-1.18,.12));group(cup,.36,.32,'#eea62a',seed=3,loc=(.85,-.98,.12))
def fries():
    n=60;prof=resamp([(.52,0),(.86,1.45)],60);v,f=revolve(prof,300);t=np.arctan2(v[:,1],v[:,0]);v[:,2]*=1+.10*np.sin(t);v[:,:2]*=(1+.012*fbm(v*3,3,2))[:,None];uv=np.c_[((t/(2*np.pi)+.25)%1)*2.0,v[:,2]*.42+.05]
    uv=np.c_[np.abs(((t+np.pi/2)/np.pi+1)%2-1)*1.05+.02,v[:,2]*.40+.05]
    o=mesh('cone',v,f,mat('conp',None,.6,img='paper.png',spec=.3),uv=uv);o.modifiers.new('s','SOLIDIFY').thickness=.025
    r=np.random.default_rng(5)
    for i in range(58):
        a=r.random()*6.28;q=.60*math.sqrt(r.random());L=r.uniform(1.2,1.6);put(fry(L,.092,i),(q*math.cos(a),q*math.sin(a),1.42+r.uniform(0,.38)+(.45-q)*.4),(-math.sin(a)*q*.42+r.uniform(-.06,.06),math.cos(a)*q*.42+r.uniform(-.06,.06),r.random()*3))
def latte():
    p=smoothp([(0.0005,0),(.42,0),(.46,.05),(.62,.2),(.84,.55),(.92,.95),(.925,.98),(.90,.99),(.87,.95),(.78,.55),(.56,.24),(0.0005,.2)],260,4);v,f=revolve(p,260);k=mat('cer','#111010',.22,coat=.6,coatr=.05);mesh('cup',v,f,k)
    v,f=revolve([(max(r,.0005),.86+.018*ss(.7,.85,np.array([r]))[0]) for r in np.linspace(0,.855,80)],200);uv=np.c_[v[:,0],v[:,1]]/.86*.5+.5;mesh('cof',v,f,mat('cof',None,.22,img='latte.png',sss=.2,sssc=.05,coat=.5,coatr=.08),uv=uv)
    a=np.linspace(-1.25,1.25,60);pa=np.c_[.80+.42*np.cos(a),0*a,.55+.30*np.sin(a)];V=[];w=np.linspace(0,2*np.pi,24,endpoint=False)
    for i,q in enumerate(pa):
        tg=pa[min(i+1,59)]-pa[max(i-1,0)];tg/=np.linalg.norm(tg);nn=np.array([tg[2],0,-tg[0]]);V.append(q+np.outer(np.cos(w)*.055,nn)+np.outer(np.sin(w)*.085,[0,1,0]))
    o=mesh('han',np.concatenate(V),grid(24,60),k);o.rotation_euler=(0,0,-.5)
    s=smoothp([(0.0005,-.03),(.55,-.03),(.75,.0),(1.42,.17),(1.46,.19),(1.42,.215),(.78,.05),(.5,.03),(0.0005,.03)],200,3);v,f=revolve(s,300);mesh('sau',v-[0,0,.03],f,k)
    # printed mark on the cup front
    n=60;u=np.linspace(-.30,.30,n);V=[];UV=[]
    for zz in np.linspace(.33,.87,n):
        R=np.interp(zz,p[:130,1],p[:130,0])+.006
        for q in np.linspace(-.31,.31,n): V.append((R*math.sin(q/R*1.0),-R*math.cos(q/R),zz));UV.append((q/.62+.5,(zz-.33)/.54))
    m=mat('dec',None,.4,img='logo_crema.png');t=next(x for x in m.node_tree.nodes if x.type=='TEX_IMAGE');b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED');m.node_tree.links.new(t.outputs['Alpha'],b.inputs['Alpha']);mesh('dec',V,grid(n,n,False),m,uv=UV)
    put(bean(1),(-1.1,-.75,.16),(.2,.1,.8),.36);put(bean(2),(-.82,-1.0,.13),(2.6,0,.1),.36);put(bean(3),(1.05,-.8,.15),(.2,.3,2.2),.36)
def iced():
    H=2.5;v,f=glassbody(.62,.86,H);mesh('gl',v,f,mat('glass','#ffffff',.0,trans=1,ior=1.45)).visible_shadow=False
    z=np.linspace(.125,2.05,160);p=[(0.0005,.125)]+[(.62-.047+(a/H)*.24,a) for a in z]+[(0.0005,2.05)];p=np.r_[p[:-1],[( r,2.05) for r in np.linspace(p[-2][0],.0005,40)]];v,f=revolve(p,240);t=np.arctan2(v[:,1],v[:,0]);h=(v[:,2]-.12)/1.93
    q=np.c_[np.cos(t)*1.3,np.sin(t)*1.3,v[:,2]*1.5];w=h+.20*fbm(q,4,3)+.07*fbm(q*3+2*fbm(q,2,8)[:,None],3,5);c=mix(lin('#f8ead2'),lin('#d2a06a'),ss(.18,.45,w));c=mix(c,lin('#7a3f17'),ss(.42,.68,w));c=mix(c,lin('#451c0b'),ss(.66,.95,w))
    mesh('liq',v,f,mat('liq',None,.08,sss=.25,sssr=(1,.6,.3),sssc=.08,coat=.5,coatr=.02),c)
    for x,y,zz,a,b,s in[(-.3,-.3,2.08,.3,.5,.44),(.28,-.36,2.14,.9,.2,.42),(.05,.25,2.12,.2,.9,.46),(-.38,.25,2.05,.6,1.2,.4),(.42,.2,2.05,1.2,.4,.4),(0,-.05,2.34,.5,.7,.4)]: put(cube(s),(x,y,zz),(a,b,a+b))
    r=np.random.default_rng(3);bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=8,radius=1);d=bpy.context.object;d.data.materials.append(mat('drop','#ffffff',0,trans=1,ior=1.33));d.data.polygons.foreach_set('use_smooth',np.ones(len(d.data.polygons),bool))
    for i in range(330):
        zz=r.uniform(.1,2.2);R=.62+(zz/H)*.24;a=r.uniform(-np.pi,0);s=r.uniform(.006,.02)*(1.7 if r.random()<.1 else 1);o=bpy.data.objects.new('d',d.data);bpy.context.collection.objects.link(o);put(o,(R*math.cos(a),R*math.sin(a),zz),(0,0,a),(s*.6,s,s*1.15))
    bpy.data.objects.remove(d);a=np.linspace(0,1,2)
    st=mat('straw','#141212',.3,coat=.4);bpy.ops.mesh.primitive_cylinder_add(radius=.07,depth=3.2,vertices=48);o=bpy.context.object;o.data.materials.append(st);o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool));put(o,(.22,.12,1.95),(.06,.17,0))
def splash(col='#e8873a',seed=1):
    r=np.random.default_rng(seed);C=[]
    a=np.linspace(-.5,3.4,46);pts=np.c_[1.25*np.cos(a),.25*np.sin(a*1.3),1.0*np.sin(a)+.12*np.sin(a*4)];w=.17*np.sin(np.linspace(.12,np.pi-.05,46))**.8+.02
    drops=[(np.array([1.25*math.cos(x),r.uniform(-.2,.2),1.0*math.sin(x)])*r.uniform(1.12,1.5),r.uniform(.025,.085)) for x in r.uniform(-.7,3.7,20)]
    spikes=[(i,r.uniform(.2,.5),r.uniform(.03,.05)) for i in range(3,44,5)]
    def fn(p):
        d=np.full(len(p),9.)
        for i in range(45): d=smin(d,caps(p*[1,1,1],pts[i],pts[i+1],w[i],w[i+1]),.05)
        for i,L,q in spikes: n=pts[i]/np.linalg.norm(pts[i]);d=smin(d,caps(p,pts[i],pts[i]*1+n*L,q*1.7,q*.5),.08);d=smin(d,np.linalg.norm(p-(pts[i]+n*L),axis=1)-q*1.25,.05)
        for c,q in drops: d=np.minimum(d,np.linalg.norm(p-c,axis=1)-q)
        return d
    v,f=sdf(fn,(-2,-.6,-1.1),(2.0,.6,1.8),.024);mesh('spl',v,f,mat('spl',col,.1,sss=.35,sssr=(1,.6,.3),sssc=.12,coat=1,coatr=.02))
def leaf():
    n=200;u=np.linspace(-1,1,n);X,Y=np.meshgrid(u,u);x=X.ravel();y=Y.ravel();a=np.arctan2(y,x);rr=np.maximum(np.abs(x),np.abs(y));e=.85+.16*fbm(np.c_[np.cos(a)*3,np.sin(a)*3,0*a],3,3);k=rr/np.maximum(np.hypot(x,y),1e-6);px=x*k*.78*e;py=y*k*1.08*e;w=rr
    ph=5*fbm(np.c_[np.cos(a),np.sin(a),0*a],2,6);z=.17*w**2.4*(np.sin(a*11+ph*2)+.5*np.sin(a*25+ph))+.28*(px**2)-.12*py**2;v=np.c_[px,py,z];rib=np.exp(-(px/.045)**2)*ss(1.05,-.7,py)+.5*np.exp(-(((np.abs(px)*.9-py*.8)%.42-.21)/.03)**2)*ss(.95,.2,w)
    c=mix(lin('#a9cc3c'),lin('#4f9a1a'),ss(.25,.8,w));c=mix(c,lin('#2d7510'),ss(.75,1,w));c=mix(c,lin('#e3efb0'),np.clip(rib,0,1)*.75);v[:,2]+=.03*rib
    o=mesh('leaf',v,grid(n,n,False),mat('leaf',None,.35,sss=.35,sssr=(.3,1,.1),sssc=.05,coat=.35,coatr=.15,bump=.35,bscale=9),c);o.modifiers.new('s','SOLIDIFY').thickness=.012;return o
T=(1.15,0,.35)
ITEMS={ # name:(builder,ortho height,centre z,camera elevation deg,aspect)
 'burger':(burger,3.05,.93,9,1),'glaseada':(glaseada,3.15,.98,9,1),'crispy':(crispy,2.95,.86,9,1),'tenders':(tenders,3.9,.42,34,1),'fries':(fries,3.3,1.35,12,1),'latte':(latte,3.2,.42,33,1),'iced':(iced,3.95,1.8,9,1),
 'i_leaf':(lambda:put(leaf(),rot=(1.1,.25,.5)),2.5,0,10,1),'i_tomato':(lambda:put(tomato(0,0,0,.95,.2),rot=T),2.3,0,10,1),'i_onion':(lambda:group(onion,0,0,0,.9,4,.16,rot=(1.0,.2,.2)),2.2,0,10,1),
 'i_pickle':(lambda:pickle(0,0,0,.9,.2,(1.1,.1,.3)),2.2,0,10,1),'i_cheese':(lambda:put(cheese(0,.0,.95,1.25),rot=(1.0,.3,.4)),2.7,0,10,1),'i_fry':(lambda:put(fry(2,.17,3),rot=(.3,.9,.2)),2.2,0,10,1),'i_tender':(lambda:put(tender(3,1,.3),rot=(.35,-.7,.2)),2.3,0,10,1),
 'i_bean':(lambda:put(bean(2),rot=(1.15,.35,.6),s=2),2.4,0,10,1),'i_ice':(lambda:put(cube(1.2),rot=(.6,.5,.3)),2.4,0,10,1),'i_dip1':(lambda:cup(.9,.75,'#f6eedd'),2.4,.35,32,1),'i_dip2':(lambda:cup(.9,.75,'#d8401a',False),2.4,.35,32,1),'i_dip3':(lambda:cup(.9,.75,'#eea62a'),2.4,.35,32,1),
 'i_splash':(lambda:splash('#e07a2c',1),3.7,.3,4,1),'i_milk':(lambda:splash('#fbf1df',4),3.7,.3,4,1),'i_red':(lambda:splash('#d3301a',6),3.7,.3,4,1),'i_coffee':(lambda:splash('#4a2110',8),3.7,.3,4,1)}
for n,f in STACK: ITEMS['L_'+n]=((lambda f=f,n=n:f(ZS[n])),3.05,.93,9,1)
def scene(size,samples):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=samples;c.use_adaptive_sampling=True;c.adaptive_threshold=.02;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=10;c.transmission_bounces=10;c.film_transparent_glass=True;c.caustics_reflective=False;c.caustics_refractive=False
    s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=size;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard';s.view_settings.look='None';s.view_settings.exposure=-.05
    w=bpy.data.worlds.new('w');s.world=w
    try: w.use_nodes=True
    except Exception: pass
    b=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND');b.inputs[0].default_value=(1,.95,.9,1);b.inputs[1].default_value=.38
    def area(loc,sz,e,col,tgt=(0,0,.8)):
        l=bpy.data.lights.new('a','AREA');l.shape='DISK';l.size=sz;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);s.collection.objects.link(o);o.location=loc;from mathutils import Vector;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    area((-4,-4.2,5.2),2.6,430,(1,.93,.84));area((4.6,2.6,3.6),2.2,520,(1,.86,.70));area((-3.8,3.6,2.4),1.6,190,(1,.95,.92));area((3.4,-5,1.2),3.4,95,(1,.94,.9))
def cam(h,z,el,az=0):
    from mathutils import Vector
    s=bpy.context.scene;c=bpy.data.cameras.new('c');c.lens=85;c.sensor_width=36;o=bpy.data.objects.new('c',c);s.collection.objects.link(o);d=h/(36/85);e=math.radians(el);a=math.radians(az)
    o.location=(d*math.cos(e)*math.sin(a),-d*math.cos(e)*math.cos(a),z+d*math.sin(e));o.rotation_euler=(Vector((0,0,z))-o.location).to_track_quat('-Z','Y').to_euler();s.camera=o
def ground(z=0): # soft contact shadow only
    bpy.ops.mesh.primitive_plane_add(size=30,location=(0,0,z));bpy.context.object.is_shadow_catcher=True
if __name__=='__main__':
    out,items=sys.argv[1],sys.argv[2].split(',');size=int(sys.argv[3]) if len(sys.argv)>3 else 500;smp=int(sys.argv[4]) if len(sys.argv)>4 else 48;os.makedirs(out,exist_ok=True)
    for it in items:
        spin=it.startswith('spin:');n=it[5:] if spin else it;fn,h,z,el,_=ITEMS[n];scene(size,smp);fn();K=24 if spin else 1
        if spin:
            root=parent([o for o in bpy.data.objects if o.type!='LIGHT'])
        cam(h,z,el)
        for k in range(K):
            if spin: root.rotation_euler=(0,0,k/K*2*math.pi)
            bpy.context.scene.render.filepath=os.path.join(out,f'{n}_{k:02d}.png' if spin else f'{n}.png');bpy.ops.render.render(write_still=True)
        print('done',it,flush=True)
