// Motor gráfico propio en WebGL2: sombras, piel animada, césped, red e iluminación de campo abierto.
import { M, V, clamp } from './mates.js';
import { HUESOS } from './anim.js';
/** partes del cuerpo que dan sombra de contacto */
export const SEGS = 7;
const VERT_LIT = `out vec3 vP,vN;out vec2 vU;out vec4 vC;`;
const SOL = V.norm([.50, .70, .42]);
const COMMON = `
uniform vec3 uCam;uniform mat4 uSM;uniform highp sampler2DShadow tShadow;uniform float uShOn,uShTexel,uTime,uFlash,uNoche;
const vec3 SOL=vec3(.5221,.7310,.4386);
// uNoche: 0 = día, 1 = anochecer con focos. De noche la luz principal viene de los mástiles y se apaga fuera del campo
vec3 luzP(vec3 P){return mix(vec3(3.05,2.78,2.36),vec3(2.72,2.80,2.95)*mix(1.,.10,smoothstep(20.,62.,length(P.xz))),uNoche);}
#define LS luzP(vP)
float mapS(highp sampler2DShadow t,mat4 m,vec3 P,float px,float bi){vec4 q=m*vec4(P,1.);vec3 s=q.xyz*.5+.5;if(s.x<.004||s.x>.996||s.y<.004||s.y>.996||s.z>1.)return 1.;s.z-=bi;float a=0.;
 a+=texture(t,s+vec3(-.6,-.35,0)*px);a+=texture(t,s+vec3(.35,-.6,0)*px);a+=texture(t,s+vec3(.6,.35,0)*px);a+=texture(t,s+vec3(-.35,.6,0)*px);return a*.25;}
float shadow(vec3 P,vec3 N){if(uShOn<.5)return 1.;return mapS(tShadow,uSM,P+N*.02,uShTexel,.0008);}
vec3 cielo(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.66,.78,.90),vec3(.16,.34,.70),pow(h,.55));c*=mix(vec3(1.),vec3(.34,.30,.38),uNoche);return r.y<0.?mix(vec3(.40,.47,.42),vec3(.075,.115,.045),smoothstep(0.,-.22,r.y))*mix(1.,.45,uNoche):c;}
vec3 lit(vec3 alb,vec3 N,vec3 P,float rough,float f0,float ao,float sh,float wrap){vec3 E=normalize(uCam-P);float h=N.y*.5+.5;
 vec3 amb=mix(vec3(.135,.165,.085),vec3(.42,.55,.78),h*h*(3.-2.*h))*mix(vec3(1.),vec3(.46,.44,.56),uNoche);vec3 c=alb*amb*ao*(.72+.28*sh);
 float n=dot(N,SOL),d=clamp((n+wrap)/(1.+wrap),0.,1.);vec3 H=normalize(SOL+E);float nh=max(dot(N,H),0.),lh=max(dot(SOL,H),.1),a=rough*rough,a2=a*a,q=nh*nh*(a2-1.)+1.,sp=a2/(4.*q*q*max(.1,lh*lh)*(rough+.5))*f0;
 c+=alb*luzP(P)*uNoche*.26*max(dot(N,vec3(-.60,.50,-.62)),0.)*ao;c+=luzP(P)*sh*(alb*d*.86+min(sp,4.)*clamp(n*4.,0.,1.)*.8)*mix(1.,ao,.35);float ne=max(dot(N,E),0.),fr=f0+(1.-f0)*pow(1.-ne,5.);c+=cielo(reflect(-E,N))*fr*(1.-rough*.85)*ao*(.5+.5*sh);return c;}
vec3 outc(vec3 c,vec3 P){vec3 v=P-uCam;float d=length(v);c=mix(c,mix(vec3(.60,.73,.88),vec3(.115,.110,.165),uNoche),(1.-exp(-max(0.,d-60.)*.0034))*.95);c*=.80+uFlash*.3;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 bump(vec3 N,vec3 P,vec2 uv,vec3 t,float k){vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));return normalize(T*m*t.x*k+B*m*t.y*k+N*t.z);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
/** césped: tono, franjas de corte y líneas calculados por punto; no hay textura que se repita ni que pierda nitidez de cerca */
const PASTO = `
uniform vec4 uCampo,uBola,uCaja[4],uSA[${SEGS * 4}],uSB[${SEGS * 4}];
// sombra de contacto: cada parte del cuerpo cercana al suelo tapa la luz del cielo justo debajo, según su forma y su altura
float contacto(vec2 p){float b=1.;for(int k=0;k<4;k++){vec4 C=uCaja[k];vec2 e=p-C.xy;if(C.w<.5||dot(e,e)>C.z*C.z)continue;for(int i=k*${SEGS};i<k*${SEGS}+${SEGS};i++){vec4 A=uSA[i],B=uSB[i];vec2 d=B.xz-A.xz;float t=clamp(dot(p-A.xz,d)/max(dot(d,d),A.w*A.w),0.,1.),r=mix(A.w,B.w,t),h=max(0.,mix(A.y,B.y,t)-r),q=length(p-A.xz-d*t)/(r*1.15+h*.75);b*=1.-.74*exp(-q*q)/(1.+h*h*70.);}}
 float q=length(p-uBola.xy)/uBola.z;return b*(1.-uBola.w*exp(-q*q*2.2));}
float raya(float d,float w){float h=max(.06,min(w*.62,.13));return 1.-smoothstep(h-w*.45,h+.005+w*.45,abs(d));}          // de lejos la línea nunca mide menos de un píxel: no se transparenta
float lineas(vec2 p,vec2 w){vec2 q=abs(p);vec4 C=uCampo;if(q.x>C.x+.5||q.y>C.y+.5)return 0.;float l=raya(q.x-C.x,w.x)*step(q.y,C.y+.05);l=max(l,raya(q.y-C.y,w.y)*step(q.x,C.x+.05));l=max(l,raya(p.y,w.y)*step(q.x,C.x));
 l=max(l,raya(q.x-C.z,w.x)*step(C.y-C.w-.05,q.y));l=max(l,raya(q.y-C.y+C.w,w.y)*step(q.x,C.z+.05));l=max(l,raya(q.x-3.9,w.x)*step(C.y-2.25,q.y));l=max(l,raya(q.y-C.y+2.2,w.y)*step(q.x,3.95));
 float r=length(p);l=max(l,raya(r-3.5,dot(q/max(r,.01),w)));l=max(l,1.-smoothstep(.10,.12+max(w.x,w.y),r));vec2 e=q-C.xy;float re=length(e);return max(l,raya(re-.6,max(w.x,w.y))*step(e.x,0.)*step(e.y,0.));}
float banda(float x,float w){return clamp(sin(x*1.2566)*min(9.,.9/max(w,.02)),-1.,1.);}
vec3 pasto(vec2 p,vec2 w,float d,out float lin,out float corte){
 float n1=vn(p*.037+3.7),n2=vn(p*.14+vec2(9.1,2.3)),n3=mix(.5,vn(p*.62),smoothstep(70.,25.,d)),n4=mix(.5,vn(p*2.9),smoothstep(22.,6.,d));
 vec3 c=mix(vec3(.034,.098,.014),vec3(.066,.150,.022),clamp(n1*.5+n2*.35+n3*.25-.05,0.,1.));c*=.86+.28*n4;
 c=mix(c,vec3(.125,.158,.036),smoothstep(.56,.86,n2*.45+n3*.35+n1*.2)*.42);c=mix(c,vec3(.022,.082,.018),smoothstep(.60,.85,1.-n1*.45-n3*.55)*.35);
 float m=max(abs(p.x),abs(p.y)),z=1.-.62*smoothstep(26.,75.,m);corte=banda(p.y,w.y)*z;c*=1.+corte*.115+banda(p.x+1.25,w.x)*.035*z;
 vec2 q=vec2(p.x/1.9,(abs(p.y)-uCampo.y+.8)/1.0);float g=exp(-dot(q,q))*(.35+.9*n3)*(.6+.7*n4);c=mix(c,vec3(.150,.140,.062),clamp(g*.62,0.,.6));
 lin=clamp(lineas(p,w)*(.93+.12*n4),0.,1.);return mix(c,vec3(.96,.97,.95),lin);}
`;
const SRC = {
  piel: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in vec4 c;layout(location=4)in vec4 j;layout(location=5)in vec4 w;uniform vec4 uB[${HUESOS * 3}];uniform mat4 uVP;uniform int uMat;uniform float uShell,uTime;uniform vec4 uAire;out vec3 vP,vN,vL;out vec2 vU;out vec4 vC;
void main(){vec3 q=p;if(uMat==3)q+=(n*uShell+vec3(0.,.0,.35)*uShell*uShell*step(p.z,.03))*.032*c.g;else if(uMat==0&&c.r>.01){float k=c.r*uAire.w;q+=n*k*(sin(p.y*17.+p.x*23.+uTime*11.)*.5+sin(p.y*31.-p.z*27.+uTime*17.)*.3)*.013;}
 mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=int(j[i])*3;m+=mat3x4(uB[k],uB[k+1],uB[k+2])*w[i];}vP=vec4(q,1.)*m;if(uMat==0)vP-=uAire.xyz*c.r*c.r*.02;vN=vec4(n,0.)*m;vU=u;vC=c;vL=p;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN,vL;in vec2 vU;in vec4 vC;uniform sampler2D tA,tN;uniform int uMat;uniform vec3 uPelo;uniform float uShell;out vec4 o;
void main(){vec3 N=normalize(vN);bool dentro=uMat==0&&!gl_FrontFacing;if(dentro)N=-N;float sh=dentro?0.:shadow(vP,N);vec3 E=normalize(uCam-vP);float ao=vC.a*mix(1.,.55+.45*smoothstep(.0,.30,vP.y),.8);vec3 c;          // cerca del césped llega menos luz
 if(dentro){c=lit(texture(tA,vU).rgb*.40,N,vP,.95,.01,.5,0.,.2);}
 else if(uMat==0){vec3 t=texture(tN,vU*vec2(9.,4.6)).xyz*2.-1.;N=bump(N,vP,vU,t,.55);vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,.70,.035,ao,sh,.06);c+=a*pow(1.-max(dot(N,E),0.),3.)*vec3(.30,.36,.46)*ao;}
 else if(uMat==1){vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,.52,.030,ao,sh,.22);float n=dot(N,SOL);c+=a*vec3(.80,.30,.16)*smoothstep(-.30,.02,n)*smoothstep(.42,.05,n)*.14*sh*ao;}
 else if(uMat==2){c=lit(texture(tA,vU).rgb*.8,N,vP,.10,.05,.7,sh,.1);}
 else if(uMat==3){vec2 g=vec2(atan(vL.x,vL.z+.01)*62.,vL.y*430.);vec2 id=floor(g);float r=h21(id),r2=h21(id+7.7);float alto=.35+.65*r;if(vC.b<.06+.55*r2*(1.-vC.b*.6))discard;if(uShell>0.&&(uShell>alto||length(fract(g)-.5)>.66*(1.15-uShell/alto)))discard;
  vec3 T=normalize(cross(N,vec3(1.,.2,0.)));vec3 H=normalize(SOL+E);float th=dot(T,H),sp=pow(sqrt(max(0.,1.-th*th)),48.);vec3 a=uPelo*vC.r*(.55+.9*r2)*(.42+.75*uShell);c=lit(a,N,vP,.75,.02,ao*(.45+.55*uShell),sh,.15)+LS*sh*sp*.06*(uPelo*3.+.08)*max(dot(N,SOL),0.);}
 else{vec3 t=texture(tN,vU).xyz*2.-1.;N=bump(N,vP,vU,t,uMat==4?1.1:.8);vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,uMat==4?.62:.36,uMat==4?.035:.05,ao,sh,uMat==4?.10:.0);}
 o=vec4(outc(c,vP),1.);}`],
  solido: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in vec4 c;uniform mat4 uM,uVP;${VERT_LIT}void main(){vP=(uM*vec4(p,1.)).xyz;vN=mat3(uM)*n;vU=u;vC=c;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN;in vec2 vU;in vec4 vC;uniform sampler2D tA,tN;uniform int uMat;uniform float uAlpha;out vec4 o;
void main(){vec3 N=normalize(vN);vec3 c;vec3 E=normalize(uCam-vP);float ao=vC.a;
 if(uMat==1){float sh=shadow(vP,N);ao=mix(ao,1.,.55);float bl=smoothstep(.7,.9,vC.g);c=lit(mix(vC.rgb*.92,vec3(1.),bl),N,vP,.30,.045,ao,mix(sh,1.,bl*.35),bl*.35)+vec3(.26,.27,.28)*bl*mix(1.,.55,uNoche);}
 else if(uMat==6){vec3 r=reflect(-E,N);float sh=shadow(vP,N),f=pow(1.-max(dot(N,E),0.),5.);vec3 env=cielo(r)*1.25+luzP(vP)*(pow(max(dot(r,SOL),0.),60.)*3.*sh+pow(max(dot(r,normalize(vec3(-SOL.x,.55,SOL.z))),0.),24.)*.55+pow(max(dot(r,normalize(vec3(.2,.4,1.))),0.),7.)*.22);c=env*mix(vC.rgb,vec3(1.),f)*(.35+.65*ao)+vC.rgb*.06;}
 else if(uMat==7){c=mix(vec3(.55,.60,.66),vec3(9.,9.4,10.),uNoche);}
 else if(uMat==5){vec3 a=texture(tA,vU).rgb;vec3 t=texture(tN,vU).xyz*2.-1.;N=bump(N,vP,vU,t,.9);float sh=shadow(vP,N);c=lit(a,N,vP,.40,.045,mix(.55,1.,smoothstep(-.9,.3,N.y)),sh,.05);}
 else{if(dot(N,E)<0.)N=-N;float n=dot(N,SOL);c=lit(vC.rgb,N,vP,.65,.035,ao,shadow(vP,N),.1)+vC.rgb*LS*max(-n,0.)*.28;}
 o=vec4(outc(c,vP),uAlpha);}`],
  cesped: [`layout(location=0)in vec3 p;uniform mat4 uVP;out vec3 vP;void main(){vP=p;gl_Position=uVP*vec4(p,1.);}`,
  `in vec3 vP;uniform sampler2D tN,tG;out vec4 o;
void main(){float dist=length(uCam-vP);vec2 p=vP.xz,w=fwidth(p),r=mat2(.8,.6,-.6,.8)*p;float lin,corte;vec3 a=pasto(p,w,dist,lin,corte);const vec3 ME=vec3(.056,.102,.019);
 vec3 g1=texture(tG,p*.93).rgb/ME,g2=texture(tG,r*.41+.37).rgb/ME,g3=texture(tG,(r+p*.3)*.093).rgb/ME;float k=smoothstep(16.,3.,dist),k2=smoothstep(60.,14.,dist);
 vec3 det=mix(vec3(1.),g1,.78*k)*mix(vec3(1.),g2,.35+.35*k2)*mix(vec3(1.),g3,.38);det=mix(det,vec3(clamp(dot(det,vec3(.33)),.80,1.12)),lin);det=mix(det,vec3(1.),lin*.6);
 vec3 t=texture(tN,p*.93).xyz*2.-1.,t2=texture(tN,r*.41+.37).xyz*2.-1.;vec3 N=normalize(vec3(t.x*.6*k+t2.x*.32*k2,1.,-t.y*.6*k-t2.y*.32*k2));vec3 E=normalize(uCam-vP);
 a*=1.+corte*clamp(E.z*1.5,-1.,1.)*.085*(1.-lin);
 vec3 U=vec3(0,1,0);float sh=shadow(vP,U),bl=contacto(p);
 a*=det;float nube=mix(1.,.80+.30*smoothstep(.30,.68,vn(p*.045+vec2(uTime*.016,uTime*.009))),smoothstep(3.,14.,dist));sh*=mix(nube,1.,uNoche);vec3 c=lit(a,normalize(mix(N,U,lin*.7)),vP,.92,.016,bl,sh,.25);c+=vec3(.20,.21,.20)*lin*mix(1.,.5,uNoche);float gz=pow(1.-max(E.y,0.),3.);c+=a*vec3(.8,1.,.5)*gz*(.08+.26*sh*max(0.,dot(normalize(vec3(-E.x,.0,-E.z)),SOL)))*bl;
 o=vec4(outc(c,vP),1.);}`],
  brizna: [`layout(location=0)in vec4 p;layout(location=1)in vec3 b;uniform mat4 uVP;uniform float uTime;uniform vec3 uFoco;out vec3 vP;out vec3 vA;out float vH;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
${PASTO}void main(){float T=9.;vec2 w=uFoco.xy+mod(p.xy-uFoco.xy+T*.5,T)-T*.5;vec2 e=abs(w-uFoco.xy)/(T*.5);float bo=smoothstep(1.,.72,max(e.x,e.y))*uFoco.z,s=b.y*20.;
 vec3 q=vec3(w.x,0.,w.y)+b*bo;float r=sin(uTime*.7+w.x*.35+w.y*.22);q.x+=(sin(uTime*1.9+w.x*1.7+w.y*1.1)*.006*(1.+r)+sin(uTime*4.1+w.y*3.)*.002)*s*bo;vP=q;vH=s;gl_Position=uVP*vec4(q,1.);if(b.y>0.||bo<.01||abs(gl_Position.x)<gl_Position.w*1.1){float l,c;vA=pasto(w,vec2(.03),4.,l,c)*p.z*(1.+(p.w-.5)*vec3(.5,.12,.2))*(.25+.75*contacto(w));}}`,
  `in vec3 vP,vA;in float vH;out vec4 o;void main(){float sh=shadow(vP,vec3(0,1,0));vec3 E=normalize(uCam-vP);vec3 c=lit(vA*(.50+.85*vH),vec3(0,1,0),vP,.8,.02,.6+.4*vH,sh,.25);c+=vA*LS*sh*vH*.34*max(0.,-dot(E,normalize(vec3(SOL.x,0.,SOL.z))));o=vec4(outc(c,vP),1.);}`],
  arbol: [`layout(location=0)in vec2 q;layout(location=1)in vec4 t;uniform mat4 uVP;uniform vec3 uCam2;out vec2 vU;out vec3 vP;out float vK;void main(){int k=int(t.w);float al=(k==0?8.8:k==1?8.5:k==2?9.5:9.9)*t.z,an=al*.8;vec2 d=normalize(uCam2.xz-t.xy);vec3 r=vec3(d.y,0.,-d.x);vP=vec3(t.x,0.,t.y)+r*q.x*an*.5+vec3(0.,(q.y*.5+.5)*al-.06,0.);vU=vec2((float(k)+(fract(t.x*7.)>.5?-1.:1.)*q.x*.49+.5)*.25,.5-q.y*.5);vK=.82+.3*fract(t.y*3.7);gl_Position=uVP*vec4(vP,1.);}`,
  `in vec2 vU;in vec3 vP;in float vK;uniform sampler2D tA;out vec4 o;void main(){vec4 a=texture(tA,vU);float w=fwidth(a.a);float k=clamp((a.a-.42)/max(w,.02)+.5,0.,1.);if(k<.05)discard;float b=smoothstep(0.,1.6,vP.y);o=vec4(outc(a.rgb*vK*1.25*(.6+.4*b)*mix(vec3(1.),vec3(.16,.17,.24),uNoche),vP),k);}`],
  red: [`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in float g;uniform mat4 uM,uVP;uniform vec3 uCam2;uniform float uPx;out vec3 vP;out float vE,vF,vL;void main(){vec3 A=(uM*vec4(a,1.)).xyz,B=(uM*vec4(b,1.)).xyz;vec3 P=mix(A,B,q.y),d=normalize(B-A+1e-6),e=normalize(uCam2-P);float D=length(uCam2-P);vec3 s=normalize(cross(d,e));float r=mix(.0036,.0068,g),w=max(r,uPx*D*.60);vF=clamp(r/(uPx*D*.60),.46,1.);P+=s*q.x*w+d*(q.y*2.-1.)*.002;vE=q.x;vL=q.y*length(b-a)*130.;vP=P;gl_Position=uVP*vec4(P,1.);}`,
  `in vec3 vP;in float vE,vF,vL;uniform float uAlpha,uSom;out vec4 o;void main(){if(uSom>.5){o=vec4(.01,.03,.01,uAlpha*vF*(1.-.5*vE*vE));return;}vec3 E=normalize(uCam-vP);float sh=shadow(vP,E*2.),t=mix(1.,.86+.14*sin(vL+vE*2.2),smoothstep(.75,1.,vF));vec3 c=vec3(1.)*(vec3(.62,.67,.74)*mix(1.,.62,uNoche)+vec3(1.02,.98,.90)*sh)*(1.-.30*vE*vE)*t;o=vec4(outc(c,vP),uAlpha*vF);}`],
  nudo: [`layout(location=0)in vec2 q;layout(location=1)in vec3 a;uniform mat4 uM,uV,uVP;out vec2 v;out vec3 vP;out float vF;void main(){v=q;vec3 P=(uM*vec4(a,1.)).xyz;float D=gl_VertexID>=0?-(uV*vec4(P,1.)).z:0.;vF=smoothstep(11.,6.,D);vec3 r=vec3(uV[0][0],uV[1][0],uV[2][0]),u=vec3(uV[0][1],uV[1][1],uV[2][1]);P+=(r*q.x+u*q.y)*.0085;vP=P;gl_Position=uVP*vec4(P,1.);}`,
  `in vec2 v;in vec3 vP;in float vF;out vec4 o;void main(){float r=dot(v,v);if(r>1.)discard;float sh=shadow(vP,normalize(uCam-vP)*2.);vec3 c=vec3(1.)*(vec3(.62,.67,.74)*mix(1.,.62,uNoche)+vec3(1.02,.98,.90)*sh)*(.78+.26*v.y)*(1.-.25*r);o=vec4(outc(c,vP),vF*smoothstep(1.,.7,r));}`],
  estela: [`layout(location=0)in vec3 a;layout(location=1)in vec2 k;uniform mat4 uVP;out vec2 vK;void main(){vK=k;gl_Position=uVP*vec4(a,1.);}`, `in vec2 vK;uniform float uA;out vec4 o;void main(){float b=1.-abs(vK.y),t=vK.x;o=vec4(1.,1.,.97,uA*(1.-t)*(1.-t)*smoothstep(0.,.8,b));}`],
  sombraPiel: [`layout(location=0)in vec3 p;layout(location=4)in vec4 j;layout(location=5)in vec4 w;uniform vec4 uB[${HUESOS * 3}];uniform mat4 uVP;void main(){mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=int(j[i])*3;m+=mat3x4(uB[k],uB[k+1],uB[k+2])*w[i];}gl_Position=uVP*vec4(vec4(p,1.)*m,1.);}`, `void main(){}`],
  sombra: [`layout(location=0)in vec3 p;uniform mat4 uM,uVP;void main(){gl_Position=uVP*uM*vec4(p,1.);}`, `void main(){}`],
  cielo: [`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,.99999,1.);}`, `in vec2 v;uniform mat4 uInv;uniform sampler2D tA;out vec4 o;void main(){vec4 a=uInv*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);float el=asin(clamp(d.y,-1.,1.));vec3 c=textureLod(tA,vec2(atan(d.x,d.z)/6.28318+1.,1.-sqrt(max(el,.0004)/1.5708)),0.).rgb;float m=max(dot(d,SOL),0.);float az=atan(d.x,d.z);for(int i=0;i<2;i++){float f=float(i),h=(.034-.014*f)*(.45+.55*sin(az*(3.+f*2.)+1.7+f*2.)*sin(az*2.+f))+.010*vn(vec2(cos(az),sin(az))*(9.+f*9.)+f*7.)+.004;c=mix(c,mix(vec3(.42,.57,.72),vec3(.36,.52,.50),f),smoothstep(h+.0012,h-.0012,d.y)*.8);}c+=vec3(1.,.93,.78)*(pow(m,900.)*3.+pow(m,60.)*.22);c=mix(c,vec3(.60,.73,.88),.35*exp(-max(d.y,0.)*14.));if(uNoche>0.){float y=max(d.y,0.),nu=dot(c,vec3(.33)),oc=.5+.5*dot(normalize(vec2(d.x,d.z+1e-4)),normalize(vec2(-.6,-.8)));vec3 n=mix(vec3(.050,.075,.190),vec3(.62,.27,.13)*(.35+.65*oc),exp(-y*6.5));n+=vec3(.42,.17,.12)*smoothstep(.45,.95,nu)*(.25+.75*oc)*exp(-y*2.2)*.55;n=mix(n,vec3(.055,.060,.095),smoothstep(.030,.010,d.y)*.75);c=mix(c,n,uNoche);}c*=.98;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`],
  mira: [`layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec3 uC;uniform float uR;out vec2 v;void main(){v=q;gl_Position=uVP*vec4(uC+vec3(q.x,q.y,0.)*uR,1.);}`, `in vec2 v;uniform vec4 uCol;uniform float uPow;out vec4 o;void main(){float r=length(v),a=atan(v.x,v.y)/6.28318;a=a<0.?a+1.:a;float w=fwidth(r)*1.2;float ring=smoothstep(.9+w,.9,r)*smoothstep(.76-w,.76,r);float arc=step(a,uPow);float in_=smoothstep(.16+w,.16,r);float t=0.;vec2 q=abs(v);t=smoothstep(.05+w,.05,min(q.x,q.y))*step(.4,r)*step(r,.70);float bg=smoothstep(.9+w,.9,r)*.16;vec3 c=mix(vec3(1.),uCol.rgb,max(arc*ring,in_));o=vec4(c,max(max(ring*(.55+.45*arc),in_),max(t*.85,bg))*uCol.a);}`],
  zona: [`layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec3 uC;uniform float uR;out vec2 v;void main(){v=q*1.06;gl_Position=uVP*vec4(uC+vec3(q.x,q.y,0.)*uR*1.06,1.);}`, `in vec2 v;uniform vec3 uCol;uniform float uLuz,uA,uN;out vec4 o;void main(){float r=length(v),w=fwidth(r)*1.2;if(r>1.05)discard;float an=smoothstep(1.+w,1.,r)*smoothstep(.86-w,.86,r),k=an;for(float i=1.;i<uN;i++){float c=.86-i*.24;k=max(k,(1.-smoothstep(.045,.045+w,abs(r-c)))*.8);}k=max(k,smoothstep(.10+w,.10,r));float bg=smoothstep(1.+w,1.,r)*mix(.20,.75,uLuz);vec3 c=mix(uCol,vec3(1.),max(uLuz*.6,smoothstep(.10+w,.10,r)));o=vec4(c,max(k*.95,bg)*uA);}`],
  flecha: [`layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec3 uC;uniform vec2 uD;uniform float uL,uK;out vec2 v;void main(){float s=(q.y*.5+.5)*uL;v=vec2(q.x,s);vec2 p=uC.xz+(uD*(s+.24)+vec2(-uD.y,uD.x)*q.x*.42)*uK;gl_Position=uVP*vec4(p.x,uC.y,p.y,1.);}`,
  `in vec2 v;uniform float uL,uPow,uA,uT;out vec4 o;void main(){float x=abs(v.x),s=v.y,w=fwidth(s)*1.2+.004,wx=fwidth(v.x)*1.2,P=.47,n=floor((s+x*.42)/P),f=(s+x*.42)-n*P,N=floor(uL/P)-1.;
 float an=.50+.32*n/max(N,1.),g=smoothstep(an+wx,an-wx,x)*smoothstep(0.,w,f)*smoothstep(.31+w,.31,f)*step(-.5,n)*step(n,N+.5);
 float bo=smoothstep(an+wx,an-wx,x*.86)*smoothstep(-.03,-.03+w,f)*smoothstep(.345+w,.345,f)*step(-.5,n)*step(n,N+.5);
 float on=step((n+.5)/(N+1.),uPow+.001),pu=.5+.5*sin(6.2832*(n/6.-uT*1.1));vec3 c=mix(vec3(.98,.99,.93),vec3(1.,.74,.12),smoothstep(.15,.6,n/max(N,1.)));c=mix(c,vec3(.95,.27,.10),smoothstep(.82,.97,n/max(N,1.)));
 vec3 k=mix(vec3(.06,.10,.09),c*(.90+.12*pu),g*mix(.35,1.,on));o=vec4(k,uA*max(g*mix(.42,.96,on),bo*.5));}`],
  brillo: [`layout(location=0)in vec2 q;layout(location=1)in vec3 a;uniform mat4 uV,uVP;uniform float uR;out vec2 v;void main(){v=q;vec3 r=vec3(uV[0][0],uV[1][0],uV[2][0]),u=vec3(uV[0][1],uV[1][1],uV[2][1]);gl_Position=uVP*vec4(a+(r*q.x*1.25+u*q.y)*uR,1.);}`, `in vec2 v;uniform float uA;out vec4 o;void main(){float r=length(v),f=max(0.,1.-r);float k=f*f*f*.55+exp(-r*r*26.)*.9+exp(-abs(v.y)*46.)*f*f*.35;o=vec4(vec3(.86,.93,1.)*k*uA,1.);}`],
  confeti: [`layout(location=0)in vec2 q;layout(location=1)in vec4 a;uniform mat4 uVP;uniform float uT;uniform vec3 uO;out vec3 vC;void main(){float r=a.w,t=uT-r*2.2,v=.85+.6*fract(r*7.3),y=4.6-t*v;float vi=step(0.,t);y=y<.02?.02:y;float m=step(.021,y),an=(uT*(3.+4.*fract(r*13.))*m+r*40.);vec3 c=uO+vec3(a.x+sin(uT*1.7*m+r*30.)*.22,y,a.z+cos(uT*1.3*m+r*50.)*.22),X=vec3(cos(an),0.,sin(an)),Y=vec3(-sin(an)*sin(an*.7),m*cos(an*.7),cos(an)*sin(an*.7));if(m<.5)Y=vec3(-X.z,0.,X.x);vec3 P=c+(X*q.x*.022+Y*q.y*.034)*vi;int k=int(r*5.);vC=(k==0?vec3(1.,.76,.18):k==1?vec3(.97):k==2?vec3(.08,.60,.48):k==3?vec3(.90,.30,.10):vec3(.98,.85,.40))*(.62+.38*abs(cos(an*.7)));gl_Position=uVP*vec4(P,1.);}`, `in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}`],
  linea: [`layout(location=0)in vec3 p;layout(location=1)in vec4 c;uniform mat4 uVP;out vec4 vC;void main(){vC=c;gl_Position=uVP*vec4(p,1.);}`, `in vec4 vC;out vec4 o;void main(){o=vC;}`],
  // decorado de los menús. pintura: letras blancas sobre el césped, con la misma luz y sombras del campo. valla: paneles LED que brillan solos
  pintura: [`layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec4 uR;out vec2 v;out vec3 vP;void main(){v=q*.5+.5;vP=vec3(mix(uR.x,uR.z,v.x),.012,mix(uR.y,uR.w,v.y));gl_Position=uVP*vec4(vP,1.);}`, `in vec2 v;in vec3 vP;uniform sampler2D tA;out vec4 o;void main(){float a=texture(tA,v).a,n=vn(vP.xz*42.)*.5+vn(vP.xz*130.)*.5;a*=smoothstep(.05,.55,n+.26);if(a<.01)discard;vec3 c=lit(vec3(.80,.84,.78)*(.82+.3*n),vec3(0.,1.,0.),vP,.95,.02,1.,shadow(vP,vec3(0.,1.,0.)),0.);o=vec4(outc(c,vP),a*.90);}`],
  valla: [`layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec4 uR;uniform float uH,uRep;out vec2 v;out vec3 vP;void main(){v=vec2((q.x*.5+.5)*uRep,.5-q.y*.5);vP=vec3(mix(uR.x,uR.z,q.x*.5+.5),(q.y*.5+.5)*uH,mix(uR.y,uR.w,q.x*.5+.5));gl_Position=uVP*vec4(vP,1.);}`, `in vec2 v;in vec3 vP;uniform sampler2D tA;out vec4 o;void main(){vec3 c=texture(tA,vec2(v.x+uTime*.018,v.y)).rgb;vec2 g=fract(v*vec2(512.,40.)),w=fwidth(v*vec2(512.,40.));float d=smoothstep(.62,.35,length(g-.5)),k=smoothstep(.7,.25,max(w.x,w.y));c*=mix(.82,.45+.8*d,k);o=vec4(outc(c*1.05,vP),1.);}`],
  punto: [`layout(location=0)in vec4 p;uniform mat4 uVP;uniform float uSz;out float a;void main(){gl_Position=uVP*vec4(p.xyz,1.);gl_PointSize=uSz/gl_Position.w;a=p.w;}`, `in float a;uniform vec4 uCol;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.);o=vec4(uCol.rgb,uCol.a*a*smoothstep(1.,.7,r));}`]
};
export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true,  alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) throw new Error('webgl2');
  const lost = () => location.reload(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); try { localStorage.setItem('duelo10-calidad', '0'); } catch (_) {} setTimeout(lost, 400); });
  const P = {}, HD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  for (const k in SRC) {
    const lit = !['sombra', 'sombraPiel', 'mira', 'zona', 'punto', 'estela', 'flecha', 'brillo', 'confeti', 'linea'].includes(k), pr = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); return o; };
    const a = sh(gl.VERTEX_SHADER, HD + SRC[k][0]), b = sh(gl.FRAGMENT_SHADER, HD + (lit ? COMMON : '') + (k === 'cesped' ? PASTO : '') + SRC[k][1]); gl.linkProgram(pr); P[k] = { pr, a, b, u: {} };
  }
  for (const k in P) { const p = P[k]; if (!gl.getProgramParameter(p.pr, gl.LINK_STATUS)) throw new Error(k + ': ' + gl.getProgramInfoLog(p.pr) + gl.getShaderInfoLog(p.a) + gl.getShaderInfoLog(p.b)); const n = gl.getProgramParameter(p.pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p.pr, i).name; p.u[q.replace('[0]', '')] = gl.getUniformLocation(p.pr, q); } }
  const buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  const attr = (l, b, n, type = gl.FLOAT, st = 0, off = 0, div = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, false, st, off); if (div) gl.vertexAttribDivisor(l, div); };
  function mesh(g) {
    const bufs = [], nb = (...a) => { const b = buf(...a); bufs.push(b); return b; }, vao = gl.createVertexArray(); gl.bindVertexArray(vao); const nv = g.pos.length / 3; attr(0, nb(g.pos), 3); attr(1, nb(g.nor), 3); if (g.uv) attr(2, nb(g.uv), 2); if (g.col) attr(3, nb(g.col), 4); if (g.joi) { attr(4, nb(g.joi), 4, gl.UNSIGNED_BYTE); attr(5, nb(g.wei), 4); }
    const idx = nv < 65536 ? Uint16Array.from(g.idx) : Uint32Array.from(g.idx); nb(idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: idx.length, t: nv < 65536 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, name: g.name, node: g.node, bufs };
  }
  /** libera un modelo que ya no se usa: solo quedan en memoria los arqueros recientes */
  const suelta = (mallas, texs) => { for (const m of mallas) { gl.deleteVertexArray(m.vao); m.bufs.forEach(b => gl.deleteBuffer(b)); } texs.forEach(t => gl.deleteTexture(t)); };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  function texture(img, { srgb = true, repeat = false } = {}) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  }
  // --- mapa de sombras ---
  const sh = { fb: gl.createFramebuffer(), tex: null, n: 0 };
  function shadowSize(n) {
    if (sh.n === n) return; sh.n = n; if (sh.tex) gl.deleteTexture(sh.tex); sh.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sh.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n || 4, n || 4);
    for (const [a, b] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sh.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sh.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** cámara del sol ajustada a una caja del mundo: toda la resolución del mapa cae donde hace falta */
  const sol = (x, y, z) => { const L = M.look(V.mul(SOL, 60), [0, 0, 0], [0, 0, 1]), a = [9, 9, 9e9], b = [-9e9, -9e9, -9e9]; a[0] = a[1] = 9e9; for (let i = 0; i < 8; i++) { const p = [i & 1 ? x : -x, i & 2 ? y : 0, i & 4 ? z : -z], q = [0, 1, 2].map(r => L[r] * p[0] + L[4 + r] * p[1] + L[8 + r] * p[2] + L[12 + r]); for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], q[k]); b[k] = Math.max(b[k], q[k]); } } return M.mul(M.ortho(a[0], b[0], a[1], b[1], -b[2] - .5, -a[2] + .5), L); };
  let SMVP = sol(12.8, 2.7, 16.4); const I4 = M.tq([0, 0, 0], [0, 0, 0, 1]);
  let cur = null; const F = { cam: [0, 3, 8], t: 0, flash: 0, hype: 0, noche: 0, vp: I4, view: I4, inv: I4, px: .001 };
  function use(k) {
    const p = P[k]; if (cur !== k) { gl.useProgram(p.pr); cur = k; }
    const u = p.u; if (p.f !== F.t || p.frame !== F.frame) { p.frame = F.frame; p.f = F.t; if (u.uCam) gl.uniform3fv(u.uCam, F.cam); if (u.uCam2) gl.uniform3fv(u.uCam2, F.cam); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, SMVP); if (u.tShadow) gl.uniform1i(u.tShadow, 0); if (u.tG) gl.uniform1i(u.tG, 4); if (u.uShOn) gl.uniform1f(u.uShOn, sh.n ? 1 : 0); if (u.uShTexel) gl.uniform1f(u.uShTexel, 1.5 / (sh.n || 1)); if (u.uTime) gl.uniform1f(u.uTime, F.t); if (u.uFlash) gl.uniform1f(u.uFlash, F.flash); if (u.uNoche) gl.uniform1f(u.uNoche, F.noche); if (u.uCampo) gl.uniform4fv(u.uCampo, F.campo); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, F.vp); if (u.tA) gl.uniform1i(u.tA, 1); if (u.tN) gl.uniform1i(u.tN, 2); }
    return u;
  }
  const bind = (s, t) => { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(gl.TEXTURE_2D, t); };
  const draw = m => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); };
  // --- geometrías auxiliares ---
  const R = { gl, F, P, mesh, texture, buf, attr, shadowSize, use, bind, draw, suelta, SOL, I4, sh, get SMVP() { return SMVP; }, /** la caja de sombra se ajusta al largo del campo */ campo(L) { SMVP = sol(12.8, 2.7, L + 3.9); cur = null; F.frame = (F.frame || 0) + 1; } };
  const quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), rib = buf(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1])); R.miraV = gl.createVertexArray(); gl.bindVertexArray(R.miraV); attr(0, quad, 2); const empty = gl.createVertexArray();
  R.netVAO = red => { const E = red.E, v = gl.createVertexArray(), b = gl.createBuffer(), nv = gl.createVertexArray(), nb = gl.createBuffer(); gl.bindVertexArray(nv); attr(0, quad, 2); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, red.N * 12, gl.DYNAMIC_DRAW); attr(1, nb, 3, gl.FLOAT, 0, 0, 1); gl.bindVertexArray(v); attr(0, rib, 2); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, E * 24, gl.DYNAMIC_DRAW); attr(1, b, 3, gl.FLOAT, 24, 0, 1); attr(2, b, 3, gl.FLOAT, 24, 12, 1); attr(3, buf(Float32Array.from(red.gruesa)), 1, gl.FLOAT, 0, 0, 1); gl.bindVertexArray(null); return { v, b, n: E, nv, nb, nn: red.nudos }; };
  R.grass = n => { // briznas en una baldosa de 9 m que sigue a la cámara: la densidad está siempre donde se mira
    const pp = new Float32Array(n * 12), b = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const x = Math.random() * 9, z = Math.random() * 9, a = Math.random() * 6.28, h = .022 + Math.random() * Math.random() * .034, k = .75 + Math.random() * .55, w = .0024 + Math.random() * .0022, c = Math.cos(a) * w, s = Math.sin(a) * w, lx = (Math.random() - .5) * .036, lz = (Math.random() - .5) * .036, r = Math.random(); for (let j = 0; j < 3; j++) pp.set([x, z, k, r], (i * 3 + j) * 4); b.set([-c, 0, -s, c, 0, s, lx, h, lz], i * 9); }
    const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, buf(pp), 4); attr(1, buf(b), 3); gl.bindVertexArray(null); return { v, n: n * 3 }; };
  R.trees = arr => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, quad, 2); attr(1, buf(new Float32Array(arr.flat())), 4, gl.FLOAT, 0, 0, 1); gl.bindVertexArray(null); return { v, n: arr.length }; };
  R.drawTrees = t => { const u = use('arbol'); gl.bindVertexArray(t.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, t.n); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  const ptB = gl.createBuffer(), ptV = gl.createVertexArray(); gl.bindVertexArray(ptV); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferData(gl.ARRAY_BUFFER, 16 * 80, gl.DYNAMIC_DRAW); attr(0, ptB, 4); gl.bindVertexArray(null);
  const esB = gl.createBuffer(), esV = gl.createVertexArray(), esD = new Float32Array(24 * 10); gl.bindVertexArray(esV); gl.bindBuffer(gl.ARRAY_BUFFER, esB); gl.bufferData(gl.ARRAY_BUFFER, esD.byteLength, gl.DYNAMIC_DRAW); attr(0, esB, 3, gl.FLOAT, 20, 0); attr(1, esB, 2, gl.FLOAT, 20, 12); gl.bindVertexArray(null);
  /** cinta que se afina hacia atrás, siempre de cara a la cámara */
  R.estela = (P, r, a) => { if (a < .02) return; const n = Math.min(24, P.length); for (let i = 0; i < n; i++) { const p = P[i], d = V.sub(P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]), t = i / (n - 1), s = V.mul(V.norm(V.cross(d, V.sub(F.cam, p))), r * (1 - .75 * t)); esD.set([p[0] + s[0], p[1] + s[1], p[2] + s[2], t, -1, p[0] - s[0], p[1] - s[1], p[2] - s[2], t, 1], i * 10); } const u = use('estela'); gl.uniform1f(u.uA, a); gl.bindVertexArray(esV); gl.bindBuffer(gl.ARRAY_BUFFER, esB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, esD); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); };
  R.points = (arr, col, size) => { const u = use('punto'); gl.uniform4fv(u.uCol, col); gl.uniform1f(u.uSz, size * canvas.height); gl.bindVertexArray(ptV); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(arr)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, arr.length / 4); gl.depthMask(true); gl.disable(gl.BLEND); };
  // resplandor de los focos y confeti: todo el movimiento se calcula en la GPU
  const brV = gl.createVertexArray(), brB = gl.createBuffer(); let brN = 0; R.focos = L => { const d = new Float32Array(L.flat()); brN = L.length; gl.bindVertexArray(brV); attr(0, quad, 2); gl.bindBuffer(gl.ARRAY_BUFFER, brB); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); attr(1, brB, 3, gl.FLOAT, 0, 0, 1); gl.bindVertexArray(null); };
  R.brillo = (r, a) => { const u = use('brillo'); gl.uniformMatrix4fv(u.uV, false, F.view); gl.uniform1f(u.uR, r); gl.uniform1f(u.uA, a); gl.bindVertexArray(brV); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, brN); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); };
  const cfV = gl.createVertexArray(), cfN = 420; gl.bindVertexArray(cfV); attr(0, quad, 2); attr(1, buf(Float32Array.from({ length: cfN * 4 }, (_, i) => i % 4 === 3 ? Math.random() * .999 : (Math.random() - .5) * 7.5)), 4, gl.FLOAT, 0, 0, 1); gl.bindVertexArray(null);
  R.confeti = (o, t) => { const u = use('confeti'); gl.uniform1f(u.uT, t); gl.uniform3fv(u.uO, o); gl.bindVertexArray(cfV); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cfN); gl.enable(gl.CULL_FACE); };
  R.reticle = (c, r, col, pow) => { const u = use('mira'); gl.uniform3fv(u.uC, c); gl.uniform1f(u.uR, r); gl.uniform4fv(u.uCol, col); gl.uniform1f(u.uPow, pow); gl.bindVertexArray(R.miraV); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); };
  /** r: [x0, z0, x1, z1] en el suelo; la textura va con el pie de las letras hacia z1 */
  R.pintura = (t, r) => { const u = use('pintura'); bind(1, t); gl.uniform4fv(u.uR, r); gl.bindVertexArray(R.miraV); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); };
  R.valla = (t, L) => { const u = use('valla'); bind(1, t); gl.uniform1f(u.uH, .95); gl.bindVertexArray(R.miraV); gl.disable(gl.CULL_FACE); for (const r of L) { gl.uniform4fv(u.uR, r); gl.uniform1f(u.uRep, Math.hypot(r[2] - r[0], r[3] - r[1]) / 15); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.enable(gl.CULL_FACE); };
  /** zona objetivo en el plano del arco. Respeta la profundidad: el arquero y el balón siempre quedan delante */
  R.zona = (c, r, col, anillos, luz, a) => { const u = use('zona'); gl.uniform3fv(u.uC, c); gl.uniform1f(u.uR, r); gl.uniform3fv(u.uCol, col); gl.uniform1f(u.uN, anillos); gl.uniform1f(u.uLuz, luz); gl.uniform1f(u.uA, a); gl.bindVertexArray(R.miraV); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); };
  /** flecha de galones sobre el césped. Lo que tapa el arquero se ve tenue a través de él */
  R.flecha = (c, dir, pow, a, k = 1) => { const u = use('flecha'); gl.uniform3fv(u.uC, c); gl.uniform2f(u.uD, Math.sin(dir), -Math.cos(dir)); gl.uniform1f(u.uL, 5.2); gl.uniform1f(u.uK, k); gl.uniform1f(u.uPow, pow); gl.uniform1f(u.uT, F.t); gl.bindVertexArray(R.miraV); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); for (const [f, b] of [[gl.GREATER, .62], [gl.LEQUAL, 1]]) { gl.depthFunc(f); gl.uniform1f(u.uA, a * b); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.depthFunc(gl.LESS); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); };
  /** líneas de la vista de depuración: [x, y, z, r, g, b, a] por vértice, siempre por encima de todo. Los búferes se crean la primera vez que se usa */
  let lnV, lnB; R.lineas = d => { if (!lnV) { lnV = gl.createVertexArray(); lnB = gl.createBuffer(); gl.bindVertexArray(lnV); attr(0, lnB, 3, gl.FLOAT, 28, 0); attr(1, lnB, 4, gl.FLOAT, 28, 12); } use('linea'); gl.bindVertexArray(lnV); gl.bindBuffer(gl.ARRAY_BUFFER, lnB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.LINES, 0, d.length / 7); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); };
  R.sky = () => { const u = use('cielo'); gl.uniformMatrix4fv(u.uInv, false, F.inv); gl.bindVertexArray(empty); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); };
  R.camera = (eye, tgt, fov, asp) => { F.cam = eye; F.view = M.look(eye, tgt); const p = M.persp(fov, asp, .12, 520); F.vp = M.mul(p, F.view); F.px = 2 * Math.tan(fov / 2) / canvas.height; F.inv = invert(F.vp); F.frame = (F.frame || 0) + 1; };
  R.shadowBegin = (o = sh) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.viewport(0, 0, o.n, o.n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); };
  R.shadowEnd = () => { gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(.6, .74, .9, 1); return R;
}
export function invert(m) {
  const a = Array.from(m), r = new Float32Array(16), n = 4, A = [], B = []; for (let i = 0; i < 4; i++) { A.push([a[i], a[4 + i], a[8 + i], a[12 + i]]); B.push([+(i === 0), +(i === 1), +(i === 2), +(i === 3)]); }
  for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i; [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]]; const d = A[c][c] || 1e-12; for (let k = 0; k < n; k++) { A[c][k] /= d; B[c][k] /= d; } for (let i = 0; i < n; i++) if (i !== c) { const f = A[i][c]; for (let k = 0; k < n; k++) { A[i][k] -= f * A[c][k]; B[i][k] -= f * B[c][k]; } } }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[k * 4 + i] = B[i][k]; return r;
}
