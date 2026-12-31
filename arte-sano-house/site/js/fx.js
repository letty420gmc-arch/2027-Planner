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
// 24-frame turntable drawn on a 2d canvas
export function turntable(cv,name='spin/glaseada_',N=24){const c=cv.getContext('2d'),im=[...Array(N)].map((_,i)=>{const m=new Image();m.src=`img/${name}${String(i).padStart(2,'0')}.webp`;return m});let cur=-1;const set=a=>{const i=((Math.round(a)%N)+N)%N;if(i===cur)return;const m=im[i].complete&&im[i].naturalWidth?im[i]:null;if(!m)return;cur=i;c.clearRect(0,0,cv.width,cv.height);c.drawImage(m,0,0,cv.width,cv.height)};cv.width=cv.height=640;im[0].onload=()=>set(0);return{set,N}}
