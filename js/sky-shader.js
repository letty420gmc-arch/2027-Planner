// Aurora shader source. js/sky.js animates it; art/render.js uses it for the still fallback.
window.SKY_GLSL = `
precision highp float;
uniform vec2 R; uniform float T;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float f(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec2 bz(vec2 p,vec2 a,vec2 b,vec2 c){ // nearest point on a quadratic curve: signed distance, t
  float best=9.,bt=0.;vec2 q,pt=a,pp=a;
  for(int i=0;i<=20;i++){float t=float(i)/20.;q=mix(mix(a,b,t),mix(b,c,t),t);
    vec2 d=q-pp;float u=i==0?0.:clamp(dot(p-pp,d)/dot(d,d),0.,1.);vec2 r=pp+d*u;float e=length(p-r);
    if(e<best){best=e;bt=t-(1.-u)/20.;pt=d;vec2 w=p-r;best=e;if(i>0)q=q;}
    pp=q;}
  float t=clamp(bt,0.,1.);vec2 g=2.*(1.-t)*(b-a)+2.*t*(c-b);vec2 o=mix(mix(a,b,t),mix(b,c,t),t);
  return vec2(best*sign(g.x*(p.y-o.y)-g.y*(p.x-o.x)),t);}
void main(){
  vec2 p=gl_FragCoord.xy/R;p.y=1.-p.y;float asp=1.6;p.x*=asp;
  float t=T*.05;
  vec2 w=p+.045*vec2(f(p*2.2+vec2(t,-t*.6))-.5,f(p*2.+vec2(7.-t*.7,t))-.5)*2.;
  vec3 c=mix(vec3(.085,.125,.185),vec3(.075,.14,.175),p.y);
  c=mix(c,vec3(.17,.17,.27),smoothstep(.75,1.5,p.x)*smoothstep(1.,.1,p.y)*.75);
  c=mix(c,vec3(.03,.17,.14),smoothstep(1.,.0,p.x)*.75);
  float ray=.72+.5*f(vec2(w.x*5.+w.y*2.6,w.y*.7+t));
  // the big fold: sweeps in from the left, bends, and falls behind the peak
  vec2 a=bz(w,vec2(.30,.30),vec2(.95,.17),vec2(.93,.66));
  float side=a.x>0.?1.:0.;
  float wd=side>.5?mix(.15,.21,a.y):mix(.075,.055,a.y);
  float fold=exp(-pow(abs(a.x)/wd,1.55))*smoothstep(-.02,.45,a.y)*mix(1.,.72,smoothstep(.75,1.,a.y));
  float halo=exp(-pow(abs(a.x)/.24,1.4))*.36*smoothstep(-.1,.4,a.y);
  // the curtain pouring from the top left
  vec2 b=bz(w,vec2(.30,-.12),vec2(.47,.10),vec2(.74,.20));
  float cur=exp(-pow(abs(b.x)/.12,1.5))*mix(.95,.22,b.y);
  float cur2=exp(-pow(abs(b.x)/.2,1.5))*.34;
  // faint far curtain on the right
  vec2 d=bz(w,vec2(1.08,.1),vec2(1.02,.45),vec2(1.12,.8));
  float far=exp(-pow(abs(d.x)/.09,1.5))*.13;
  float g=(fold*1.05+cur*.82)*ray+halo+cur2+far*ray;
  g*=1.+.10*sin(T*.32+p.x*4.);
  vec3 au=vec3(.025,.66,.17)*g+vec3(.07,.20,.07)*pow(max(g,0.),3.)*.35;
  c+=au*.95;c=mix(c,c*vec3(.75,.95,1.),.2);
  c+=.012*(h(gl_FragCoord.xy+T)-.5);
  gl_FragColor=vec4(c,1);}
`;
