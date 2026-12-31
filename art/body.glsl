precision highp float;uniform vec2 R;uniform float BACK;uniform float G;uniform vec2 J;
float mid;
float el(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float rc(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 pa=p-a,ba=b-a;float t=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*t)-mix(r1,r2,t);}
float D,D2,ID;
void u(float d,float id,float k){float x=max(k-abs(D-d),0.)/k;if(d<D){D2=D;D=d;ID=id;}else D2=min(D2,d);D-=x*x*k*.25;}
// ids: 0 body 1 chest 2 shoulders 3 triceps 4 biceps 5 core 6 back 7 glutes 8 quads 9 hamstrings 10 calves 11 forearms
float map(vec3 p){p.x=sqrt(p.x*p.x+.00001);D=9.;D2=9.;ID=0.;float k=.022;
 u(el(p-vec3(0,1.675,-.005),vec3(.070,.098,.086)),0.,k);u(el(p-vec3(0,1.615,.026),vec3(.050,.062,.060)),0.,.04);
 u(rc(p,vec3(0,1.44,-.015),vec3(0,1.58,-.005),.052,.045),0.,k);u(rc(p,vec3(.03,1.50,-.03),vec3(.16,1.425,-.025),.030,.030),6.,k);
 u(el(p-vec3(0,1.27,-.005),vec3(.150,.21,.095)),0.,.03);u(el(p-vec3(0,1.06,-.005),vec3(.118,.2,.078)),0.,.03);u(el(p-vec3(0,.925,-.005),vec3(.142,.095,.09)),0.,.03);
 u(rc(p,vec3(.02,1.418,.045),vec3(.15,1.418,.01),.012,.013),0.,.012);
 u(el(p-vec3(.072,1.335,.068),vec3(.078,.058,.043)),1.,.020);
 u(el(p-vec3(.188,1.383,.002),vec3(.055,.068,.060)),2.,.020);
 for(int i=0;i<3;i++)u(el(p-vec3(.030,1.218-float(i)*.062,.083-float(i)*.006),vec3(.029,.029,.022)),5.,.011);
 u(el(p-vec3(.029,.985,.066),vec3(.029,.058,.022)),5.,.020);
 u(el(p-vec3(.098,1.10,.028),vec3(.036,.125,.056)),5.,.020);
 u(el(p-vec3(.115,1.235,-.045),vec3(.055,.15,.05)),6.,.020);u(el(p-vec3(.052,1.355,-.078),vec3(.055,.09,.032)),6.,.020);u(el(p-vec3(.028,1.10,-.075),vec3(.024,.14,.024)),6.,.020);
 u(el(p-vec3(.073,.90,-.060),vec3(.075,.078,.066)),7.,.020);
 u(rc(p,vec3(.205,1.35,0),vec3(.272,1.09,-.005),.038,.030),0.,.012);
 u(el(p-vec3(.236,1.225,.022),vec3(.031,.078,.030)),4.,.020);u(el(p-vec3(.248,1.235,-.022),vec3(.035,.092,.032)),3.,.020);
 u(rc(p,vec3(.274,1.08,0),vec3(.335,.855,.040),.032,.019),0.,.012);u(el(p-vec3(.292,1.015,.012),vec3(.034,.075,.032)),11.,.01);
 u(el(p-vec3(.345,.800,.052),vec3(.016,.043,.032)),0.,.012);
 for(int i=0;i<4;i++)u(rc(p,vec3(.350,.775,.028+float(i)*.016),vec3(.350,.705,.036+float(i)*.015),.0085,.0065),0.,.004);
 u(rc(p,vec3(.338,.81,.078),vec3(.322,.755,.098),.009,.007),0.,.008);
 u(rc(p,vec3(.085,.86,-.002),vec3(.105,.49,-.002),.072,.045),0.,.02);
 u(el(p-vec3(.128,.70,.022),vec3(.043,.165,.045)),8.,.020);u(el(p-vec3(.086,.70,.045),vec3(.034,.16,.036)),8.,.020);u(el(p-vec3(.068,.575,.030),vec3(.030,.075,.032)),8.,.020);
 u(el(p-vec3(.118,.67,-.045),vec3(.037,.16,.040)),9.,.020);u(el(p-vec3(.070,.67,-.045),vec3(.034,.16,.038)),9.,.020);
 u(el(p-vec3(.105,.475,.028),vec3(.030,.036,.026)),0.,.008);
 u(rc(p,vec3(.105,.45,-.004),vec3(.112,.09,-.015),.042,.025),0.,.012);
 u(el(p-vec3(.134,.335,-.028),vec3(.030,.105,.036)),10.,.020);u(el(p-vec3(.087,.325,-.030),vec3(.029,.11,.036)),10.,.020);
 u(el(p-vec3(.120,.040,.045),vec3(.037,.030,.100)),0.,.025);u(el(p-vec3(.112,.055,-.03),vec3(.030,.045,.035)),0.,.02);
 return D;}
vec3 nor(vec3 p){vec2 e=vec2(.0012,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
void main(){vec2 q=(gl_FragCoord.xy+J)/R;vec3 ro=vec3((q.x-.5)*.94,q.y*1.88-.04,1.),rd=vec3(0,0,-1);
 float s=BACK>.5?-1.:1.;float t=.6;float hit=0.;vec3 p;
 for(int i=0;i<70;i++){p=ro+rd*t;p.z*=s;p.x*=s;float d=map(p);if(d<.0006){hit=1.;break;}t+=d*.85;if(t>1.6)break;}
 if(hit<.5){gl_FragColor=vec4(0);return;}
 map(p);float id=ID,cr=smoothstep(.0,.007,D2-D);vec3 N=nor(p);N.z*=s;N.x*=s;
 float ao=0.;for(int i=1;i<5;i++){float r=float(i)*.014;vec3 m=N;m.z*=s;m.x*=s;ao+=(r-map(p+m*r))/pow(1.7,float(i));}ao=clamp(1.-7.*ao,0.,1.);
 vec3 L=normalize(vec3(-.35,.75,.62));float df=max(dot(N,L),0.),fr=pow(1.-max(N.z,0.),2.6),sp=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),28.);
 if(G<0.){vec3 b=vec3(.40,.375,.355);vec3 c=b*(.16+.95*df)*mix(.62,1.,cr)*mix(.4,1.,ao)+sp*.20+fr*vec3(.10,.42,.27)*.8;
  gl_FragColor=vec4(pow(c,vec3(.80)),1);return;}
 if(abs(id-G)>.5){gl_FragColor=vec4(0);return;}
 vec3 c=vec3(.13,.93,.60)*(.52+.65*df)*mix(.72,1.,cr)+sp*.35+fr*vec3(.35,.6,.45);
 float a=mix(.75,1.,cr);gl_FragColor=vec4(min(c,1.)*a,a);}
