precision highp float;uniform vec2 R;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float rg(vec2 p){float a=.5,s=0.,w=1.;for(int i=0;i<8;i++){float v=1.-abs(2.*n(p)-1.);v*=v;s+=a*v*w;w=clamp(v*1.6,0.,1.);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.52;}return s;}
float sg(float x,vec2 a,vec2 b){return mix(a.y,b.y,clamp((x-a.x)/(b.x-a.x),0.,1.));}
float ridge(float x){float y;
 if(x<.11)y=sg(x,vec2(0,.485),vec2(.11,.458));else if(x<.18)y=sg(x,vec2(.11,.458),vec2(.18,.448));
 else if(x<.23)y=sg(x,vec2(.18,.448),vec2(.23,.46));else if(x<.365)y=sg(x,vec2(.23,.46),vec2(.365,.447));
 else if(x<.42)y=sg(x,vec2(.365,.447),vec2(.42,.487));else if(x<.485)y=sg(x,vec2(.42,.487),vec2(.485,.457));
 else if(x<.508)y=sg(x,vec2(.485,.457),vec2(.508,.437));else if(x<.545)y=sg(x,vec2(.508,.437),vec2(.545,.535));
 else if(x<.60)y=sg(x,vec2(.545,.535),vec2(.60,.645));else if(x<.72)y=sg(x,vec2(.60,.645),vec2(.72,.735));
 else y=sg(x,vec2(.72,.735),vec2(1.,.80));
 return y+.010*(rg(vec2(x*16.,2.))-.45)+.004*(n(vec2(x*160.,5.))-.5);}
float H(vec2 p){ // relief of the face, stretched down the fall line
 float d=p.y-ridge(p.x);vec2 q=vec2(p.x*1.6+d*.35,p.y);
 return rg(q*vec2(5.5,4.)+1.7)*.62+rg(q*vec2(17.,11.)+9.)*.22+rg(q*vec2(55.,38.))*.07;}
void main(){vec2 p=gl_FragCoord.xy/R;p.y=1.-p.y;float r=ridge(p.x),d=p.y-r;
 float al=smoothstep(-.0007,.0007,d);
 vec2 e=vec2(.0011,0);float a=H(p);vec3 N=normalize(vec3((H(p-e)-H(p+e))*11.,(H(p-e.yx)-H(p+e.yx))*9.,.62));
 float peak=smoothstep(.435,.505,p.x+.15*(p.y-.45));
 float snow=smoothstep(.42,.70,N.z+.35*(n(p*vec2(60.,40.))-.5)-.20*peak)*(1.-.72*peak);
 vec3 col=mix(vec3(.030,.036,.040),vec3(.36,.43,.48),snow);
 float key=max(dot(N,normalize(vec3(-.45,-.75,.5))),0.),grn=max(dot(N,normalize(vec3(.75,-.6,.25))),0.);
 col*=.30+.95*key; col+=vec3(.02,.20,.075)*grn*(.25+.8*snow)*exp(-d*5.);
 col+=vec3(.03,.30,.10)*exp(-d*170.)*smoothstep(.36,.5,p.x)*.5;
 col=mix(col,vec3(.05,.085,.09),smoothstep(.0,.5,d)*.45);
 col*=mix(1.,.40,smoothstep(.16,.42,d));
 gl_FragColor=vec4(col*al,al);}
