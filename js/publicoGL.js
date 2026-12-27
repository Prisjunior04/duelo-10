// Sombreadores del público (los compila render.js). Una sola malla para todos: la estatura, el cuerpo, la ropa, el peinado y los colores llegan por instancia, y las poses se leen de una textura.
/** tamaño de la tabla de animaciones */
export const CLIPS = 12;
export const GENTE = {
  gente: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 f;layout(location=3)in vec4 k;layout(location=4)in vec4 h;
layout(location=5)in vec4 a;layout(location=6)in vec4 d;layout(location=7)in vec4 r;layout(location=8)in vec4 cP;layout(location=9)in vec4 cC;layout(location=10)in vec4 cT;layout(location=11)in vec4 cH;layout(location=12)in vec4 c2;
uniform mat4 uVP;uniform vec3 uCam2,uCu;uniform highp sampler2D tH;uniform vec4 uK[${CLIPS}];uniform vec4 uMira;uniform vec2 uRel;uniform int uFino;
out vec3 vP,vN,vL,vA,vB,vC;out vec4 vK;flat out ivec3 vI;
// a: x, z, giro, estatura · d: espera, fase, barriga, zapato · r: reacción, inicio, duración, ritmo · k: parte, coordenada, vuelo de la tela (mm), barriga · h: dos huesos, peso, luz
mat3x4 hue(int b,vec4 K,float t){float q=mod(t*K.z,K.y),i=floor(q);int x=b*3,y=int(K.x+i);mat3x4 A=mat3x4(texelFetch(tH,ivec2(x,y),0),texelFetch(tH,ivec2(x+1,y),0),texelFetch(tH,ivec2(x+2,y),0));
 if(uFino>0){y=int(K.x+(i+1.<K.y?i+1.:0.));float u=q-i;A=A*(1.-u)+mat3x4(texelFetch(tH,ivec2(x,y),0),texelFetch(tH,ivec2(x+1,y),0),texelFetch(tH,ivec2(x+2,y),0))*u;}return A;}
mat3x4 pose(vec4 K,float t){float w=h.z/255.;mat3x4 A=hue(int(h.x),K,t);if(w<.985)A=A*w+hue(int(h.y),K,t)*(1.-w);return A;}
void main(){int parte=int(k.x),ex=int(cH.a*255.+.5),dx=int(c2.a*255.+.5),es=ex&15;gl_Position=vec4(2.,2.,2.,1.);vP=vN=vL=vA=vB=vC=vec3(0.);vK=vec4(0.);vI=ivec3(0);
 if((parte==6||parte==7)&&int(k.y)!=es||parte==8&&int(d.x)!=3||parte==9&&dx<16)return;          // el peinado, el teléfono y la bufanda que no lleva se quedan sin área
 float D=distance(uCam2,vec3(a.x,1.,a.y)),cerca=smoothstep(1.3,2.6,D);if(cerca<=0.)return;          // nadie se pone delante del objetivo
 float c=k.y/255.,largo=parte==2?cC.a:parte==4?cT.a:2.,cab=int(h.x)==3?h.z/255.:int(h.y)==3?1.-h.z/255.:0.;vec3 q=p*2.;vL=q;q+=f*.1*cP.a;
 q+=n*(k.z*.001*step(c,largo)+k.w/255.*d.z*.10+(parte==0||parte>5?0.:d.z*.010));
 float nino=1.+.24*smoothstep(.92,.70,a.w);vec2 mi=uMira.xz-a.xy;float g=atan(mi.x,mi.y)-a.z;g=mod(g+9.42478,6.28318)-3.14159;g=clamp(g,-1.15,1.15)*smoothstep(3.,2.2,abs(g))*(int(d.x)==4?.15:int(d.x)==3?.45:.85);
 vec3 N=n;if(cab>0.){vec3 o=q-uCu;o*=mix(1.,nino,cab);float s=sin(g*cab),z=cos(g*cab);o=vec3(o.x*z+o.z*s,o.y,o.z*z-o.x*s);q=uCu+o;N=vec3(n.x*z+n.z*s,n.y,n.z*z-n.x*s);}
 float t=uRel.x-r.y,w=smoothstep(0.,.28,t)*smoothstep(r.z,r.z-.55,t);mat3x4 m;if(w<.001)m=pose(uK[int(d.x)],uRel.y+d.y);else{m=pose(uK[int(r.x)],t*r.w);if(w<.999)m=m*w+pose(uK[int(d.x)],uRel.y+d.y)*(1.-w);}
 vec3 P=(vec4(q,1.)*m)*a.w*cerca;N=vec4(N,0.)*m;float s=sin(a.z),z=cos(a.z);vP=vec3(a.x+P.x*z+P.z*s,P.y,a.y+P.z*z-P.x*s);vN=vec3(N.x*z+N.z*s,N.y,N.z*z-N.x*s);
 vK=vec4(c,largo,h.w/255.,D);vI=ivec3(parte,dx&15,ex>>4);vB=cP.rgb;vC=c2.rgb;
 vA=parte<2?cP.rgb:parte<4?((dx&15)==5&&parte==2?c2.rgb:cC.rgb):parte==4?cT.rgb:parte==5?vec3(d.w):parte==6?cH.rgb:parte==8?vec3(.012,.013,.016):c2.rgb;if(parte==0)vC=cH.rgb;
 gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN,vL,vA,vB,vC;in vec4 vK;flat in ivec3 vI;uniform vec3 uOjo;uniform int uFino;out vec4 o;
void main(){vec3 N=normalize(vN),c=vA;int parte=vI.x,pa=vI.y;float ao=vK.z,w=fwidth(vK.x)+.002;
 if(parte==2||parte==4){float k=smoothstep(vK.y-w*.5,vK.y+w*.5,vK.x);c=mix(c,vB,k);ao*=1.-.25*smoothstep(vK.y-.05,vK.y,vK.x)*(1.-k);}
 else if(parte==3){bool fr=vL.z>.0;float y=vL.y,x=abs(vL.x);if(pa==1)c=mix(vA,vC,step(.5,fract(y*9.)));else if(pa==2)c=mix(vA,vC,step(.5,fract(vL.x*8.+.25)));else if(pa==3)c=mix(vA,vC,step(abs(y-1.33),.055));else if(pa==4&&fr)c=mix(vC,vA,smoothstep(.030,.036,x-.05*max(0.,y-1.38)));else if(pa==6&&fr)c=mix(vA,vC,step(length(vec2(vL.x-.075,y-1.39)),.028));
  c=mix(c,vB,smoothstep(.090,.082,length(vec2(x,(y-1.615)*(fr?.9:1.5)))));}          // escote
 else if(parte==5)c=mix(vec3(.5),c,step(.16,vK.x));
 else if(parte==9)c=mix(vA,vec3(.80),step(.5,fract(vL.y*11.))*.85);
 else if(parte==0&&vL.z>.03){vec2 e=vec2(abs(vL.x)-uOjo.x,vL.y-uOjo.y);float so=vL.z;c=mix(c,c*.62,smoothstep(.030,.0,length(e*vec2(.8,1.3)))*.38);
  c=mix(c,vec3(.012,.010,.010),smoothstep(1.15,.75,length(e/vec2(.0135,.0060))));c=mix(c,vC,smoothstep(.0045,.002,abs(e.y-.021+abs(e.x)*.16))*smoothstep(.024,.018,abs(e.x))*.8);
  float b=vL.y-1.692;c=mix(c,vec3(.36,.10,.085)*(c+.25),smoothstep(.0065,.003,abs(b))*smoothstep(.027,.020,abs(vL.x)));if(vI.z>0){float q=smoothstep(1.722,1.706,vL.y+.10*max(0.,.05-abs(vL.x))-.35*max(0.,.115-so))*smoothstep(1.60,1.64,vL.y)*step(.0055,abs(b));c=mix(c,vC,q*(vI.z>1?.85:.42));}}
 if(uFino>0&&parte>1&&parte<5)c*=.86+.26*vn(vL.xy*vec2(17.,9.)+vL.zy*vec2(11.,5.)+vA.rg*40.);
 if(uFino>0&&(parte==6))c*=.70+.6*vn(vec2(atan(vL.x,vL.z)*26.,vL.y*22.));
 c=lit(c,N,vP,parte==6?.6:.86,parte==6?.035:.022,ao,1.,.16);if(parte==0||parte==1)c+=vB*vec3(.10,.04,.02)*ao;o=vec4(outc(c,vP),1.);}`],
  // sombra en el césped: de día se alarga hacia donde manda el sol; con los focos es una mancha corta
  sombraGente: [`layout(location=0)in vec2 q;layout(location=5)in vec4 a;uniform mat4 uVP;uniform float uNo;uniform vec3 uSol;out vec2 v;out vec3 vP;void main(){v=vec2(q.x,q.y*.5+.5);vec2 s=-normalize(uSol.xz),t=vec2(-s.y,s.x);vec2 P=a.xy+t*q.x*mix(.34,.50,uNo)*a.w+s*(v.y*mix(1.85,1.0,uNo)-mix(.16,.5,uNo))*a.w;vP=vec3(P.x,.012,P.y);gl_Position=uVP*vec4(vP,1.);}`,
  `in vec2 v;in vec3 vP;out vec4 o;void main(){float y=v.y,an=mix(.34+.42*smoothstep(.25,.62,y)-.38*smoothstep(.76,.86,y),.9*sqrt(max(0.,1.-pow(2.*y-1.,2.))),uNoche),b=mix(.10+.30*y,.7,uNoche),k=smoothstep(an+b*.6,an-b*.6,abs(v.x))*smoothstep(1.,.90,y)*smoothstep(0.,.05,y);o=vec4(.008,.022,.006,k*mix((.60-.22*y)*(1.-.75*uClima.x),.42,uNoche));}`],
  // valla de paso: tubo galvanizado. De lejos los barrotes se funden en un velo en vez de parpadear
  barrera: [`layout(location=0)in vec2 q;layout(location=1)in vec4 r;uniform mat4 uVP;out vec3 v;out vec3 vP;out vec3 vN;void main(){vec2 d=r.zw-r.xy;float l=length(d);v=vec3((q.x*.5+.5)*l,(q.y*.5+.5)*1.06,l);vec2 P=mix(r.xy,r.zw,q.x*.5+.5);vP=vec3(P.x,v.y,P.y);vN=vec3(-d.y,0.,d.x)/l;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 v;in vec3 vP;in vec3 vN;out vec4 o;float tubo(float d,float r,float w){return clamp((r-abs(d))/w+.5,0.,1.)*min(1.,2.*r/w);}
void main(){float x=v.x,y=v.y,wx=max(fwidth(x),1e-4),wy=max(fwidth(y),1e-4),b=(fract(x/.118)-.5)*.118,dentro=step(.17,y)*step(y,1.03),k=mix(tubo(b,.0075,wx),.127,smoothstep(.04,.12,wx))*dentro;k=max(k,max(tubo(y-1.03,.021,wy),tubo(y-.17,.017,wy)));k=max(k,max(tubo(x-.04,.021,wx),tubo(v.z-x-.04,.021,wx)));k=max(k,max(tubo(x-.32,.024,wx),tubo(v.z-x-.32,.024,wx))*step(y,.17));if(k<.02)discard;
 vec3 N=normalize(uCam-vP);N=normalize(N+vec3(0.,.6,0.));o=vec4(outc(lit(vec3(.42,.44,.46),N,vP,.45,.12,.95,1.,.2),vP),k);}`]
};
