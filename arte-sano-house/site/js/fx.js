import * as T from '../lib/three.module.min.js';
export {T};
const cache={},loader=new T.TextureLoader();
export const tex=(src,cb)=>cache[src]||(cache[src]=loader.load(src,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;cb&&cb(t)}));
export const NOISE=`float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`;
// one canvas, one renderer, sleeps when it leaves the screen
export class Stage{
  constructor(cv,{fov=30,z=12,shadow=false,dpr=1.75}={}){
    this.cv=cv;const r=this.r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,innerWidth<800?1.5:dpr));r.shadowMap.enabled=shadow;
    this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(fov,1,.1,200);this.cam.position.z=z;this.on=[];this.rs=[];this.t=0;this.live=true;this.m={x:0,y:0,sx:0,sy:0};
    const fit=()=>{const b=cv.parentElement.getBoundingClientRect();if(!b.width||!b.height)return;this.W=b.width;this.H=b.height;r.setSize(b.width,b.height,false);this.cam.aspect=b.width/b.height;this.cam.updateProjectionMatrix();this.vh=2*Math.tan(this.cam.fov*Math.PI/360)*z;this.vw=this.vh*this.cam.aspect;this.rs.forEach(f=>f(this));this.draw()};
    this.fit=fit;new ResizeObserver(fit).observe(cv.parentElement);new IntersectionObserver(e=>{this.live=e[0].isIntersecting},{rootMargin:'80px'}).observe(cv.parentElement);
    addEventListener('pointermove',e=>{this.m.x=e.clientX/innerWidth*2-1;this.m.y=-(e.clientY/innerHeight*2-1)},{passive:true});
    let l=performance.now();const loop=n=>{requestAnimationFrame(loop);const d=Math.min((n-l)/1000,.05);l=n;if(!this.live||document.hidden)return;this.t+=d;this.m.sx+=(this.m.x-this.m.sx)*.06;this.m.sy+=(this.m.y-this.m.sy)*.06;for(const f of this.on)f(this.t,d);this.draw()};fit();requestAnimationFrame(loop)}
  draw(){this.r.render(this.scene,this.cam)}
  resize(f){this.rs.push(f);this.W&&f(this)}
  sprite(src,s=1,o={}){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex(src),transparent:true,depthWrite:false,...o}));m.scale.setScalar(s);this.scene.add(m);return m}
}
// full-canvas fragment shader. uv 0..1, asp = width/height
export function shade(cv,frag,uni={},scale=.6){
  const u={t:{value:0},asp:{value:1},m:{value:new T.Vector2(.5,.5)}};for(const k in uni)u[k]={value:uni[k]};
  const r=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:false});r.setPixelRatio(Math.min(devicePixelRatio,1.5)*scale);const sc=new T.Scene(),c=new T.Camera();
  sc.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,transparent:true,premultipliedAlpha:true,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform float t,asp;uniform vec2 m;\n'+Object.entries(uni).map(([k,x])=>`uniform ${x.isTexture?'sampler2D':x.isColor?'vec3':x.isVector2?'vec2':x.isVector3?'vec3':'float'} ${k};`).join('')+NOISE+frag})));
  let live=true;const fit=()=>{const b=cv.parentElement.getBoundingClientRect();if(b.width&&b.height){r.setSize(b.width,b.height,false);u.asp.value=b.width/b.height}};new ResizeObserver(fit).observe(cv.parentElement);fit();new IntersectionObserver(e=>live=e[0].isIntersecting).observe(cv.parentElement);
  let l=performance.now();const loop=n=>{requestAnimationFrame(loop);const d=Math.min((n-l)/1000,.05);l=n;if(!live||document.hidden)return;u.t.value+=d;r.render(sc,c)};r.render(sc,c);requestAnimationFrame(loop);return u}
export const col=h=>new T.Color(h);            // linear, for materials
export const srgb=h=>{const c=new T.Color();c.setStyle(h,T.LinearSRGBColorSpace);return c}; // raw, for shade()
export const tryGL=f=>{try{return f()}catch(e){console.warn('no webgl',e);document.documentElement.classList.add('nogl');return null}};
// a cut-out photo bent over a dome: turn it and near parts move more than far ones
export function relief(cv,src,{calm=false,depth=.95}={}){
  const S=new Stage(cv,{fov:26,z:12}),g=new T.PlaneGeometry(1,1,70,70),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i)*2.1,y=p.getY(i)*2.4,r=x*x+y*y;p.setZ(i,(r<1?Math.sqrt(1-r)*.42:-(Math.sqrt(r)-1)*.25)*depth)}
  const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex(src),transparent:true,alphaTest:.02,side:T.DoubleSide}));S.scene.add(m);S.resize(()=>m.scale.setScalar(Math.min(S.vw,S.vh)*.93));
  let a=0,b=0,va=0,vb=0,hold=0;S.on.push((t,d)=>{const k=60*d;hold=Math.max(0,hold-d);const ta=calm?0:Math.sin(t*.8)*.34+S.m.sx*.16,tb=calm?0:Math.sin(t*.6)*.05-S.m.sy*.08;if(!hold){va+=(ta-a)*.012*k;vb+=(tb-b)*.02*k}va*=.92;vb*=.9;a=Math.max(-.72,Math.min(.72,a+va*k));b=Math.max(-.3,Math.min(.3,b+vb*k));m.rotation.set(b,a,Math.sin(t*.5)*.012);m.position.y=calm?0:Math.sin(t*1.1)*.05});
  return{push(x,y){hold=.35;va+=x*.35;vb+=y*.35},stage:S}}
