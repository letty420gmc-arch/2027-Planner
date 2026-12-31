precision highp float;uniform vec2 R;uniform float K;uniform vec2 J;
float M;float el(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float cp(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*t)-r;}
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=0.;for(int k=0;k<8;k++){vec3 o=vec3(mod(float(k),2.),mod(floor(float(k)/2.),2.),floor(float(k)/4.));vec3 w=mix(1.-f,f,o);a+=h(i+o)*w.x*w.y*w.z;}return a;}
mat2 r2(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float D;void u(float d,float m){if(d<D){D=d;M=m;}}
float map(vec3 p){D=9.;M=0.;
 if(K<.5){vec3 q=p;q.yz=r2(.62)*q.yz;q-=vec3(-.32,-.12,0);float r=.40+.10*q.y;float o=max(length(q.xz)-r,abs(q.y)-.32);float inr=max(length(q.xz)-r+.05,-(q.y+.26));u(max(o,-inr)-.02,1.);
  float pw=max(length(q.xz)-r+.04,q.y-(.30+.16*(1.-length(q.xz)/.4)+.03*ns(q*18.)));pw=max(pw,-q.y-.2);u(pw*.7,2.);
  vec3 b=q-vec3(.80,.24,0);vec3 e=abs(b)-vec3(.46,.02,.085);u(length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-.03,1.);}
 else if(K<1.5){u(el(p,vec3(.66,.60,.55)),3.);}
 else if(K<2.5){vec3 a=p-vec3(-.30,-.08,.1);a.xy=r2(.35)*a.xy;u(cp(a,vec3(0,-.34,0),vec3(0,.34,0),.25),4.);vec3 b=p-vec3(.30,-.02,-.1);b.xy=r2(-.45)*b.xy;u(cp(b,vec3(0,-.34,0),vec3(0,.34,0),.25),4.);}
 else if(K<3.5){vec3 a=p-vec3(-.28,-.06,.1);a.xy=r2(.55)*a.xy;u(cp(a,vec3(0,-.36,0),vec3(0,.36,0),.22),5.);vec3 b=p-vec3(.30,-.05,-.1);b.xy=r2(-.6)*b.xy;u(cp(b,vec3(0,-.36,0),vec3(0,.36,0),.22),5.);}
 else if(K<4.5){vec3 a=p;a.xy=r2(-.7)*a.xy;float d=cp(a,vec3(0,-.42,0),vec3(0,.42,0),a.y>0.?.30:.285);u(d*.8,a.y>0.?6.:7.);}
 else{vec3 a=p;a.yz=r2(.75)*a.yz;vec2 e=vec2(length(a.xz)-.50,abs(a.y)-.13);float d=length(max(e,0.))+min(max(e.x,e.y),0.)-.08;d=max(d,-(max(abs(a.x)-.018,-(a.y-.17))));u(d,8.);}
 return D;}
vec3 nor(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
void main(){vec2 q=((gl_FragCoord.xy+J)/R-.5)*2.1;vec3 ro=vec3(q.x,q.y+.02,3.);if(K<.5)ro.x+=.12,ro.xy*=1.02;vec3 rd=vec3(0,0,-1);float t=1.5,hit=0.;vec3 p;
 for(int i=0;i<90;i++){p=ro+rd*t;float d=map(p);if(d<.001){hit=1.;break;}t+=d*.8;if(t>5.)break;}
 if(hit<.5){gl_FragColor=vec4(0);return;}
 map(p);float m=M;vec3 N=nor(p);vec3 L=normalize(vec3(-.5,.8,.6));float df=max(dot(N,L),0.),wr=max(dot(N,L)*.5+.5,0.),fr=pow(1.-max(N.z,0.),3.);
 float sp=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),70.),bt=pow(max(dot(N,-L)*.5+.5,0.),2.);
 vec3 c;
 if(m<1.5)c=vec3(.93,.30,.13)*(.25+.8*wr)+sp*.5;else if(m<2.5)c=vec3(.97,.94,.88)*(.35+.7*wr);
 else if(m<3.5)c=mix(vec3(1.,.60,.02),vec3(1.,.84,.18),wr)*(.55+.45*wr)+bt*vec3(.6,.35,.0)+sp*.9;
 else if(m<4.5)c=mix(vec3(.93,.45,.0),vec3(1.,.80,.10),wr)*(.5+.5*wr)+bt*vec3(.75,.45,.02)+sp*.9;
 else if(m<5.5)c=vec3(.96,.92,.80)*(.32+.72*wr)+sp*.35;else if(m<6.5)c=vec3(.86,.14,.16)*(.3+.8*wr)+sp*.8;
 else if(m<7.5)c=vec3(.97,.95,.92)*(.35+.7*wr)+sp*.7;else c=vec3(.42,.80,.48)*(.3+.8*wr)+sp*.25;
 c+=fr*vec3(.10,.22,.16);gl_FragColor=vec4(min(c,1.),1);}
