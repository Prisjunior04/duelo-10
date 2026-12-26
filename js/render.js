// Motor gráfico propio en WebGL2: sombras, piel animada, césped, red, público e iluminación de estadio.
import { M, V, clamp } from './mates.js';
const VERT_LIT = `out vec3 vP,vN;out vec2 vU;out vec4 vC;`;
const SOL = V.norm([.50, .70, .42]);
const COMMON = `
uniform vec3 uCam;uniform mat4 uSM,uSE;uniform highp sampler2DShadow tShadow,tEstat;uniform float uShOn,uShTexel,uTime,uFlash;
const vec3 SOL=vec3(.5221,.7310,.4386);const vec3 LS=vec3(3.05,2.78,2.36);
float mapS(highp sampler2DShadow t,mat4 m,vec3 P,float px,float bi){vec4 q=m*vec4(P,1.);vec3 s=q.xyz*.5+.5;if(s.x<.004||s.x>.996||s.y<.004||s.y>.996||s.z>1.)return 1.;s.z-=bi;float a=0.;
 a+=texture(t,s+vec3(-.6,-.35,0)*px);a+=texture(t,s+vec3(.35,-.6,0)*px);a+=texture(t,s+vec3(.6,.35,0)*px);a+=texture(t,s+vec3(-.35,.6,0)*px);return a*.25;}
float shadow(vec3 P,vec3 N){if(uShOn<.5)return 1.;return mapS(tShadow,uSM,P+N*.02,uShTexel,.0008);}
float sombraE(vec3 P,vec3 N){return mapS(tEstat,uSE,P+N*.06,.0009,.0010);}
vec3 cielo(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.66,.78,.90),vec3(.16,.34,.70),pow(h,.55));return r.y<0.?mix(vec3(.40,.47,.42),vec3(.075,.115,.045),smoothstep(0.,-.22,r.y)):c;}
vec3 lit(vec3 alb,vec3 N,vec3 P,float rough,float f0,float ao,float sh,float wrap){vec3 E=normalize(uCam-P);float h=N.y*.5+.5;
 vec3 amb=mix(vec3(.135,.165,.085),vec3(.42,.55,.78),h*h*(3.-2.*h));vec3 c=alb*amb*ao*(.72+.28*sh);
 float n=dot(N,SOL),d=clamp((n+wrap)/(1.+wrap),0.,1.);vec3 H=normalize(SOL+E);float nh=max(dot(N,H),0.),lh=max(dot(SOL,H),.1),a=rough*rough,a2=a*a,q=nh*nh*(a2-1.)+1.,sp=a2/(4.*q*q*max(.1,lh*lh)*(rough+.5))*f0;
 c+=LS*sh*(alb*d*.86+min(sp,4.)*clamp(n*4.,0.,1.)*.8)*mix(1.,ao,.35);float ne=max(dot(N,E),0.),fr=f0+(1.-f0)*pow(1.-ne,5.);c+=cielo(reflect(-E,N))*fr*(1.-rough*.85)*ao*(.5+.5*sh);return c;}
vec3 outc(vec3 c,vec3 P){vec3 v=P-uCam;float d=length(v);c=mix(c,vec3(.60,.73,.88),(1.-exp(-max(0.,d-16.)*.0062))*.9);c*=.80+uFlash*.3;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 bump(vec3 N,vec3 P,vec2 uv,vec3 t,float k){vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));return normalize(T*m*t.x*k+B*m*t.y*k+N*t.z);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
const CAN = 'vec2((vP.x+9.2)/18.4,(vP.z+12.65)/25.3)';
const SRC = {
  piel: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in vec4 c;layout(location=4)in vec4 j;layout(location=5)in vec4 w;uniform vec4 uB[159];uniform mat4 uVP;uniform int uMat;uniform float uShell,uTime;uniform vec4 uAire;out vec3 vP,vN,vL;out vec2 vU;out vec4 vC;
void main(){vec3 q=p;if(uMat==3)q+=(n*uShell+vec3(0.,.0,.35)*uShell*uShell*step(p.z,.03))*.032*c.g;else if(uMat==0&&c.r>.01){float k=c.r*uAire.w;q+=n*k*(sin(p.y*17.+p.x*23.+uTime*11.)*.5+sin(p.y*31.-p.z*27.+uTime*17.)*.3)*.013;}
 mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=int(j[i])*3;m+=mat3x4(uB[k],uB[k+1],uB[k+2])*w[i];}vP=vec4(q,1.)*m;if(uMat==0)vP-=uAire.xyz*c.r*c.r*.02;vN=vec4(n,0.)*m;vU=u;vC=c;vL=p;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN,vL;in vec2 vU;in vec4 vC;uniform sampler2D tA,tN;uniform int uMat;uniform vec3 uPelo;uniform float uShell;out vec4 o;
void main(){vec3 N=normalize(vN);float sh=shadow(vP,N);vec3 E=normalize(uCam-vP);float ao=vC.a;vec3 c;
 if(uMat==0){vec3 t=texture(tN,vU*vec2(9.,4.6)).xyz*2.-1.;N=bump(N,vP,vU,t,.42);vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,.74,.035,ao,sh,.06);c+=a*pow(1.-max(dot(N,E),0.),3.)*vec3(.30,.36,.46)*ao;}
 else if(uMat==1){vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,.52,.030,ao,sh,.22);float n=dot(N,SOL);c+=a*vec3(.80,.30,.16)*smoothstep(-.30,.02,n)*smoothstep(.42,.05,n)*.14*sh*ao;}
 else if(uMat==2){c=lit(texture(tA,vU).rgb*.8,N,vP,.10,.05,.7,sh,.1);}
 else if(uMat==3){vec2 g=vec2(atan(vL.x,vL.z+.01)*62.,vL.y*430.);vec2 id=floor(g);float r=h21(id),r2=h21(id+7.7);float alto=.35+.65*r;if(vC.b<.06+.55*r2*(1.-vC.b*.6))discard;if(uShell>0.&&(uShell>alto||length(fract(g)-.5)>.66*(1.15-uShell/alto)))discard;
  vec3 T=normalize(cross(N,vec3(1.,.2,0.)));vec3 H=normalize(SOL+E);float th=dot(T,H),sp=pow(sqrt(max(0.,1.-th*th)),48.);vec3 a=uPelo*vC.r*(.55+.9*r2)*(.42+.75*uShell);c=lit(a,N,vP,.75,.02,ao*(.45+.55*uShell),sh,.15)+LS*sh*sp*.06*(uPelo*3.+.08)*max(dot(N,SOL),0.);}
 else{vec3 t=texture(tN,vU).xyz*2.-1.;N=bump(N,vP,vU,t,uMat==4?1.1:.8);vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,uMat==4?.62:.36,uMat==4?.035:.05,ao,sh,uMat==4?.10:.0);}
 o=vec4(outc(c,vP),1.);}`],
  solido: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in vec4 c;uniform mat4 uM,uVP;${VERT_LIT}void main(){vP=(uM*vec4(p,1.)).xyz;vN=mat3(uM)*n;vU=u;vC=c;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN;in vec2 vU;in vec4 vC;uniform sampler2D tA,tN;uniform int uMat;uniform float uAlpha;out vec4 o;
void main(){vec3 N=normalize(vN);vec3 c;vec3 E=normalize(uCam-vP);float ao=vC.a;
 if(uMat==0){float sh=sombraE(vP,N);if(abs(vP.x)<8.4&&abs(vP.z)<11.6)sh=min(sh,shadow(vP,N));vec2 g=abs(N.y)>.6?vP.xz:vec2(vP.x+vP.z,vP.y);float m=vn(g*1.7)*.6+vn(g*9.)*.4;float gris=1.-smoothstep(.02,.10,max(vC.r,max(vC.g,vC.b))-min(vC.r,min(vC.g,vC.b)));c=lit(vC.rgb*mix(1.,.72+.56*m,gris),N,vP,.78,.035,ao,sh,.0);}
 else if(uMat==1){float sh=min(shadow(vP,N),sombraE(vP,N));c=lit(vC.rgb*.92,N,vP,.30,.045,ao,sh,.0);}
 else if(uMat==2){if(dot(N,E)<0.)N=-N;float sh=min(sombraE(vP,N),shadow(vP,N));vec3 a=texture(tA,vU).rgb;c=lit(a*(.90+.12*vn(vP.xz*2.+vP.y*3.)),N,vP,.50,.04,mix(.6,1.,smoothstep(.0,.35,vP.y)),sh,.0);}
 else if(uMat==3){c=vC.rgb*1.7;}
 else if(uMat==4){vec3 r=reflect(-E,N);float sh=sombraE(vP,N);c=vC.rgb*.5+cielo(r)*(.10+.5*pow(1.-max(dot(N,E),0.),4.))*(.45+.55*sh);}
 else if(uMat==5){vec3 a=texture(tA,vU).rgb;vec3 t=texture(tN,vU).xyz*2.-1.;N=bump(N,vP,vU,t,.9);float sh=shadow(vP,N);c=lit(a,N,vP,.40,.045,mix(.55,1.,smoothstep(-.9,.3,N.y)),sh,.05);}
 else if(uMat==7){if(dot(N,E)<0.)N=-N;float sh=sombraE(vP,N);float n=dot(N,SOL);c=lit(vC.rgb,N,vP,.70,.035,.8,sh,.0)+vC.rgb*LS*max(-n,0.)*.28;}
 else{c=texture(tA,vec2(vU.x,1.-vU.y)).rgb*1.5;}
 o=vec4(outc(c,vP),uAlpha);}`],
  cesped: [`layout(location=0)in vec3 p;uniform mat4 uVP;out vec3 vP;void main(){vP=p;gl_Position=uVP*vec4(p,1.);}`,
  `in vec3 vP;uniform sampler2D tA,tN,tG;uniform vec4 uBlob[7];out vec4 o;
void main(){vec3 a=texture(tA,${CAN}).rgb;float dist=length(uCam-vP);vec2 p=vP.xz;vec2 r=mat2(.8,.6,-.6,.8)*p;
 vec3 g1=texture(tG,p*.93).rgb/vec3(.056,.102,.019),g2=texture(tG,r*.41+.37).rgb/vec3(.056,.102,.019);float k=smoothstep(15.,3.,dist);
 vec3 det=mix(vec3(1.),g1,.80*k)*mix(vec3(1.),g2,.55+.15*(1.-k));float dirt=smoothstep(.92,1.25,a.r/max(a.g,.01)),linea=smoothstep(.30,.55,a.b);det=mix(det,vec3(dot(det,vec3(.33))),max(dirt*.8,linea*.85));det=mix(det,vec3(1.),dirt*.35);
 float big=vn(p*.35)*.6+vn(p*1.3)*.4;a*=.86+.28*big;if(max(abs(vP.x)-9.,abs(vP.z)-12.4)>0.)a*=.80+.4*vn(p*.12);
 vec3 t=texture(tN,p*.93).xyz*2.-1.,t2=texture(tN,r*.41+.37).xyz*2.-1.;vec3 N=normalize(vec3(t.x*.55*k+t2.x*.30,1.,-t.y*.55*k-t2.y*.30));vec3 E=normalize(uCam-vP);
 float st=sign(sin(vP.z*1.5708))*step(abs(vP.x),6.5)*step(abs(vP.z),8.6);a*=1.+st*clamp(E.z*1.4,-1.,1.)*.085*(1.-dirt);
 vec3 U=vec3(0,1,0);float sh=min(shadow(vP,U),max(abs(vP.x)-6.,abs(vP.z)-9.)>0.?sombraE(vP,U):1.),bl=1.;for(int i=0;i<7;i++){vec4 b=uBlob[i];if(b.w<=0.)continue;float q=length(p-b.xy)/b.z;bl*=1.-b.w*exp(-q*q*2.2);}
 a*=det;a=mix(vec3(dot(a,vec3(.3,.6,.1))),a,.84)*vec3(1.,.94,1.);vec3 c=lit(a,N,vP,.92,.02,bl,sh,.25);float gz=pow(1.-max(E.y,0.),3.);c+=a*vec3(.9,1.,.55)*gz*(.10+.30*sh*max(0.,dot(normalize(vec3(-E.x,.0,-E.z)),SOL)))*bl*(1.-dirt);
 o=vec4(outc(c,vP),1.);}`],
  brizna: [`layout(location=0)in vec4 p;layout(location=1)in vec3 b;uniform mat4 uVP;uniform float uTime;uniform vec3 uFoco;uniform sampler2D tA;out vec3 vP;out vec3 vA;out float vH;void main(){float T=9.;vec2 w=uFoco.xy+mod(p.xy-uFoco.xy+T*.5,T)-T*.5;vec2 e=abs(w-uFoco.xy)/(T*.5);float bo=smoothstep(1.,.72,max(e.x,e.y))*uFoco.z;
 vec3 a=textureLod(tA,vec2((w.x+9.2)/18.4,(w.y+12.65)/25.3),1.).rgb;float dirt=smoothstep(.92,1.2,a.r/max(a.g,.01));bo*=step(p.w,1.-dirt*.9);float s=b.y*20.;vec3 q=vec3(w.x,0.,w.y)+b*bo;q.x+=(sin(uTime*1.6+w.x*1.7+w.y*1.1)*.006+sin(uTime*3.7+w.y*3.)*.002)*s*bo;vP=q;vH=s;a=mix(vec3(dot(a,vec3(.3,.6,.1))),a,.84);vA=a*p.z;gl_Position=uVP*vec4(q,1.);}`,
  `in vec3 vP,vA;in float vH;out vec4 o;void main(){float sh=shadow(vP,vec3(0,1,0));vec3 E=normalize(uCam-vP);vec3 c=lit(vA*(.55+.80*vH),vec3(0,1,0),vP,.8,.02,.65+.35*vH,sh,.25);c+=vA*LS*sh*vH*.30*max(0.,-dot(E,normalize(vec3(SOL.x,0.,SOL.z))));o=vec4(outc(c,vP),1.);}`],
  arbol: [`layout(location=0)in vec2 q;layout(location=1)in vec4 t;uniform mat4 uVP;uniform vec3 uCam2;out vec2 vU;out vec3 vP;out float vK;void main(){int k=int(t.w);float al=(k==0?8.8:k==1?8.5:k==2?9.5:9.9)*t.z,an=al*.8;vec2 d=normalize(uCam2.xz-t.xy);vec3 r=vec3(d.y,0.,-d.x);vP=vec3(t.x,0.,t.y)+r*q.x*an*.5+vec3(0.,(q.y*.5+.5)*al-.06,0.);vU=vec2((float(k)+(fract(t.x*7.)>.5?-1.:1.)*q.x*.49+.5)*.25,.5-q.y*.5);vK=.82+.3*fract(t.y*3.7);gl_Position=uVP*vec4(vP,1.);}`,
  `in vec2 vU;in vec3 vP;in float vK;uniform sampler2D tA;out vec4 o;void main(){vec4 a=texture(tA,vU);float w=fwidth(a.a);float k=clamp((a.a-.42)/max(w,.02)+.5,0.,1.);if(k<.05)discard;float b=smoothstep(0.,1.6,vP.y);o=vec4(outc(a.rgb*vK*1.25*(.6+.4*b),vP),k);}`],
  red: [`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;uniform mat4 uM,uVP;uniform vec3 uCam2;uniform float uPx;out vec3 vP;out float vE,vF;void main(){vec3 A=(uM*vec4(a,1.)).xyz,B=(uM*vec4(b,1.)).xyz;vec3 P=mix(A,B,q.y),d=normalize(B-A+1e-6),e=normalize(uCam2-P);float D=length(uCam2-P);vec3 s=normalize(cross(d,e));float w=max(.0042,uPx*D*.62);vF=clamp(.0042/(uPx*D*.62),.38,1.);P+=s*q.x*w+d*(q.y*2.-1.)*.003;vE=q.x;vP=P;gl_Position=uVP*vec4(P,1.);}`,
  `in vec3 vP;in float vE,vF;uniform float uAlpha;out vec4 o;void main(){vec3 E=normalize(uCam-vP);float sh=shadow(vP,E*2.);vec3 c=vec3(.90,.91,.90)*(vec3(.34,.40,.50)+vec3(.86,.80,.70)*sh)*(1.-.40*abs(vE));o=vec4(outc(c,vP),uAlpha*vF);}`],
  fan: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=3)in vec4 c;layout(location=4)in vec4 t;layout(location=5)in vec4 s;layout(location=6)in vec4 k;uniform mat4 uVP;uniform float uTime,uHype;${VERT_LIT}
void main(){float a=t.w,co=cos(a),si=sin(a),ph=s.w*6.283;float j=max(0.,sin(uTime*(2.+uHype*6.)+ph));vec3 q=p*(.94+.12*fract(s.w*7.));q.y+=j*(.012+uHype*.20);q.x+=sin(uTime*.9+ph)*.02*q.y;vP=vec3(q.x*co+q.z*si,q.y,-q.x*si+q.z*co)+t.xyz;vN=vec3(n.x*co+n.z*si,n.y,-n.x*si+n.z*co);
 float z=fract(s.w*17.);vec3 hair=z<.75?vec3(.03,.02,.015)+fract(s.w*13.)*vec3(.12,.07,.035):vec3(.55,.05,.04)*step(.88,z)+vec3(.05,.06,.10);vec3 pant=fract(s.w*5.)<.5?vec3(.035,.045,.085):fract(s.w*5.)<.75?vec3(.05,.05,.055):vec3(.30,.26,.20);vec3 col=c.b>.5?hair:c.g>.5?k.rgb:c.r>.5?s.rgb:pant;vC=vec4(col,k.a*(.45+.55*smoothstep(.0,.9,p.y)));vU=vec2(0);gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN;in vec2 vU;in vec4 vC;out vec4 o;void main(){vec3 N=normalize(vN);vec3 c=lit(vC.rgb*(.94+.12*vn(vP.xy*40.+vP.z*31.)),N,vP,.8,.03,vC.a,sombraE(vP,N),.08);o=vec4(outc(c,vP),1.);}`],
  sombraPiel: [`layout(location=0)in vec3 p;layout(location=4)in vec4 j;layout(location=5)in vec4 w;uniform vec4 uB[159];uniform mat4 uVP;void main(){mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=int(j[i])*3;m+=mat3x4(uB[k],uB[k+1],uB[k+2])*w[i];}gl_Position=uVP*vec4(vec4(p,1.)*m,1.);}`, `void main(){}`],
  sombra: [`layout(location=0)in vec3 p;uniform mat4 uM,uVP;void main(){gl_Position=uVP*uM*vec4(p,1.);}`, `void main(){}`],
  cielo: [`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,.99999,1.);}`, `in vec2 v;uniform mat4 uInv;uniform sampler2D tA;out vec4 o;void main(){vec4 a=uInv*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);float el=asin(clamp(d.y,-1.,1.));vec3 c=textureLod(tA,vec2(atan(d.x,d.z)/6.28318+1.,1.-sqrt(max(el,.0004)/1.5708)),0.).rgb;float m=max(dot(d,SOL),0.);c+=vec3(1.,.93,.78)*(pow(m,900.)*3.+pow(m,60.)*.22);c=mix(c,vec3(.60,.73,.88),.35*exp(-max(d.y,0.)*14.));c*=.98;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`],
  brillo: [`layout(location=0)in vec4 p;layout(location=1)in vec4 c;uniform mat4 uVP,uV;out vec2 v;out vec4 k;void main(){v=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;k=c;vec3 r=vec3(uV[0][0],uV[1][0],uV[2][0]),u=vec3(uV[0][1],uV[1][1],uV[2][1]);gl_Position=uVP*vec4(p.xyz+(r*v.x+u*v.y)*p.w,1.);}`, `in vec2 v;in vec4 k;out vec4 o;void main(){float r=length(v);float a=pow(max(0.,1.-r),2.4)+(.16*smoothstep(.05,.0,abs(v.y))+.10*smoothstep(.05,.0,abs(v.x)))*max(0.,1.-r)*step(1.5,k.a);o=vec4(k.rgb*a*min(k.a,1.),1.);}`],
  mira: [`layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec3 uC;uniform float uR;out vec2 v;void main(){v=q;gl_Position=uVP*vec4(uC+vec3(q.x,q.y,0.)*uR,1.);}`, `in vec2 v;uniform vec4 uCol;uniform float uPow;out vec4 o;void main(){float r=length(v),a=atan(v.x,v.y)/6.28318;a=a<0.?a+1.:a;float w=fwidth(r)*1.2;float ring=smoothstep(.9+w,.9,r)*smoothstep(.76-w,.76,r);float arc=step(a,uPow);float in_=smoothstep(.16+w,.16,r);float t=0.;vec2 q=abs(v);t=smoothstep(.05+w,.05,min(q.x,q.y))*step(.4,r)*step(r,.70);float bg=smoothstep(.9+w,.9,r)*.16;vec3 c=mix(vec3(1.),uCol.rgb,max(arc*ring,in_));o=vec4(c,max(max(ring*(.55+.45*arc),in_),max(t*.85,bg))*uCol.a);}`],
  punto: [`layout(location=0)in vec4 p;uniform mat4 uVP;uniform float uSz;out float a;void main(){gl_Position=uVP*vec4(p.xyz,1.);gl_PointSize=uSz/gl_Position.w;a=p.w;}`, `in float a;uniform vec4 uCol;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.);o=vec4(uCol.rgb,uCol.a*a*smoothstep(1.,.7,r));}`]
};
export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true,  alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) throw new Error('webgl2');
  const lost = () => location.reload(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); try { localStorage.setItem('duelo10-calidad', '0'); } catch (_) {} setTimeout(lost, 400); });
  const P = {}, HD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
  for (const k in SRC) {
    const lit = !['sombra', 'sombraPiel', 'brillo', 'mira', 'punto'].includes(k), pr = gl.createProgram(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); return o; };
    const a = sh(gl.VERTEX_SHADER, HD + SRC[k][0]), b = sh(gl.FRAGMENT_SHADER, HD + (lit ? COMMON : '') + SRC[k][1]); gl.linkProgram(pr); P[k] = { pr, a, b, u: {} };
  }
  for (const k in P) { const p = P[k]; if (!gl.getProgramParameter(p.pr, gl.LINK_STATUS)) throw new Error(k + ': ' + gl.getProgramInfoLog(p.pr) + gl.getShaderInfoLog(p.a) + gl.getShaderInfoLog(p.b)); const n = gl.getProgramParameter(p.pr, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p.pr, i).name; p.u[q.replace('[0]', '')] = gl.getUniformLocation(p.pr, q); } }
  const buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  const attr = (l, b, n, type = gl.FLOAT, st = 0, off = 0, div = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, type, false, st, off); if (div) gl.vertexAttribDivisor(l, div); };
  function mesh(g) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const nv = g.pos.length / 3; attr(0, buf(g.pos), 3); attr(1, buf(g.nor), 3); if (g.uv) attr(2, buf(g.uv), 2); if (g.col) attr(3, buf(g.col), 4); if (g.joi) { attr(4, buf(g.joi), 4, gl.UNSIGNED_BYTE); attr(5, buf(g.wei), 4); }
    const idx = nv < 65536 ? Uint16Array.from(g.idx) : Uint32Array.from(g.idx); buf(idx, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return { vao, n: idx.length, t: nv < 65536 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, name: g.name, node: g.node };
  }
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
  const sol = (x, y, z) => { const L = M.look(V.mul(SOL, 60), [0, 0, 0]), a = [9, 9, 9e9], b = [-9e9, -9e9, -9e9]; a[0] = a[1] = 9e9; for (let i = 0; i < 8; i++) { const p = [i & 1 ? x : -x, i & 2 ? y : 0, i & 4 ? z : -z], q = [0, 1, 2].map(r => L[r] * p[0] + L[4 + r] * p[1] + L[8 + r] * p[2] + L[12 + r]); for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], q[k]); b[k] = Math.max(b[k], q[k]); } } return M.mul(M.ortho(a[0], b[0], a[1], b[1], -b[2] - .5, -a[2] + .5), L); };
  const est = { fb: gl.createFramebuffer(), tex: gl.createTexture(), n: 2048 };
  { gl.bindTexture(gl.TEXTURE_2D, est.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, est.n, est.n); for (const [a, b] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, est.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, est.tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  const SEVP = sol(21, 12, 24), SMVP = sol(7.2, 2.5, 9.9), I4 = M.tq([0, 0, 0], [0, 0, 0, 1]);
  let cur = null; const F = { cam: [0, 3, 8], t: 0, flash: 0, hype: 0, vp: I4, view: I4, inv: I4, px: .001 };
  function use(k) {
    const p = P[k]; if (cur !== k) { gl.useProgram(p.pr); cur = k; }
    const u = p.u; if (p.f !== F.t || p.frame !== F.frame) { p.frame = F.frame; p.f = F.t; if (u.uCam) gl.uniform3fv(u.uCam, F.cam); if (u.uCam2) gl.uniform3fv(u.uCam2, F.cam); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, SMVP); if (u.uSE) gl.uniformMatrix4fv(u.uSE, false, SEVP); if (u.tShadow) gl.uniform1i(u.tShadow, 0); if (u.tEstat) gl.uniform1i(u.tEstat, 3); if (u.tG) gl.uniform1i(u.tG, 4); if (u.uShOn) gl.uniform1f(u.uShOn, sh.n ? 1 : 0); if (u.uShTexel) gl.uniform1f(u.uShTexel, 1.5 / (sh.n || 1)); if (u.uTime) gl.uniform1f(u.uTime, F.t); if (u.uFlash) gl.uniform1f(u.uFlash, F.flash); if (u.uHype) gl.uniform1f(u.uHype, F.hype); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, F.vp); if (u.tA) gl.uniform1i(u.tA, 1); if (u.tN) gl.uniform1i(u.tN, 2); }
    return u;
  }
  const bind = (s, t) => { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(gl.TEXTURE_2D, t); };
  const draw = m => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); };
  // --- geometrías auxiliares ---
  const R = { SEVP, est, gl, F, P, mesh, texture, buf, attr, shadowSize, use, bind, draw, SMVP, I4, sh };
  const quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), rib = buf(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1])); R.miraV = gl.createVertexArray(); gl.bindVertexArray(R.miraV); attr(0, quad, 2); const empty = gl.createVertexArray();
  R.netVAO = E => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); attr(0, rib, 2); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, E * 24, gl.DYNAMIC_DRAW); attr(1, b, 3, gl.FLOAT, 24, 0, 1); attr(2, b, 3, gl.FLOAT, 24, 12, 1); gl.bindVertexArray(null); return { v, b, n: E }; };
  R.instances = (m, data, defs) => { const b = buf(data), st = defs.reduce((a, d) => a + d[1], 0) * 4; gl.bindVertexArray(m.vao); let o = 0; for (const [l, n] of defs) { attr(l, b, n, gl.FLOAT, st, o, 1); o += n * 4; } gl.bindVertexArray(null); m.inst = data.length * 4 / st; };
  R.grass = n => { // briznas en una baldosa de 9 m que sigue a la cámara: la densidad está siempre donde se mira
    const pp = new Float32Array(n * 12), b = new Float32Array(n * 9); for (let i = 0; i < n; i++) { const x = Math.random() * 9, z = Math.random() * 9, a = Math.random() * 6.28, h = .022 + Math.random() * Math.random() * .034, k = .75 + Math.random() * .55, w = .0024 + Math.random() * .0022, c = Math.cos(a) * w, s = Math.sin(a) * w, lx = (Math.random() - .5) * .036, lz = (Math.random() - .5) * .036, r = Math.random(); for (let j = 0; j < 3; j++) pp.set([x, z, k, r], (i * 3 + j) * 4); b.set([-c, 0, -s, c, 0, s, lx, h, lz], i * 9); }
    const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, buf(pp), 4); attr(1, buf(b), 3); gl.bindVertexArray(null); return { v, n: n * 3 }; };
  R.trees = arr => { const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, quad, 2); attr(1, buf(new Float32Array(arr.flat())), 4, gl.FLOAT, 0, 0, 1); gl.bindVertexArray(null); return { v, n: arr.length }; };
  R.drawTrees = t => { const u = use('arbol'); gl.bindVertexArray(t.v); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, t.n); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); };
  const spB = gl.createBuffer(), spV = gl.createVertexArray(); gl.bindVertexArray(spV); gl.bindBuffer(gl.ARRAY_BUFFER, spB); gl.bufferData(gl.ARRAY_BUFFER, 32 * 220, gl.DYNAMIC_DRAW); attr(0, spB, 4, gl.FLOAT, 32, 0, 1); attr(1, spB, 4, gl.FLOAT, 32, 16, 1);
  R.sprites = arr => { if (!arr.length) return; const n = Math.min(220, arr.length / 8), u = use('brillo'); gl.uniformMatrix4fv(u.uV, false, F.view); gl.bindVertexArray(spV); gl.bindBuffer(gl.ARRAY_BUFFER, spB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(arr.slice(0, n * 8))); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.depthMask(true); gl.disable(gl.BLEND); };
  const ptB = gl.createBuffer(), ptV = gl.createVertexArray(); gl.bindVertexArray(ptV); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferData(gl.ARRAY_BUFFER, 16 * 64, gl.DYNAMIC_DRAW); attr(0, ptB, 4); gl.bindVertexArray(null);
  R.points = (arr, col, size) => { const u = use('punto'); gl.uniform4fv(u.uCol, col); gl.uniform1f(u.uSz, size * canvas.height); gl.bindVertexArray(ptV); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(arr)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, arr.length / 4); gl.depthMask(true); gl.disable(gl.BLEND); };
  R.reticle = (c, r, col, pow) => { const u = use('mira'); gl.uniform3fv(u.uC, c); gl.uniform1f(u.uR, r); gl.uniform4fv(u.uCol, col); gl.uniform1f(u.uPow, pow); gl.bindVertexArray(R.miraV); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); };
  R.sky = () => { const u = use('cielo'); gl.uniformMatrix4fv(u.uInv, false, F.inv); gl.bindVertexArray(empty); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); };
  R.camera = (eye, tgt, fov, asp) => { F.cam = eye; F.view = M.look(eye, tgt); const p = M.persp(fov, asp, .10, 130); F.vp = M.mul(p, F.view); F.px = 2 * Math.tan(fov / 2) / canvas.height; F.inv = invert(F.vp); F.frame = (F.frame || 0) + 1; };
  R.shadowBegin = (o = sh) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.viewport(0, 0, o.n, o.n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); };
  R.shadowEnd = () => { gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(.6, .74, .9, 1); return R;
}
export function invert(m) {
  const a = Array.from(m), r = new Float32Array(16), n = 4, A = [], B = []; for (let i = 0; i < 4; i++) { A.push([a[i], a[4 + i], a[8 + i], a[12 + i]]); B.push([+(i === 0), +(i === 1), +(i === 2), +(i === 3)]); }
  for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i; [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]]; const d = A[c][c] || 1e-12; for (let k = 0; k < n; k++) { A[c][k] /= d; B[c][k] /= d; } for (let i = 0; i < n; i++) if (i !== c) { const f = A[i][c]; for (let k = 0; k < n; k++) { A[i][k] -= f * A[c][k]; B[i][k] -= f * B[c][k]; } } }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[k * 4 + i] = B[i][k]; return r;
}
