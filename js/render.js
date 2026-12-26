// Motor gráfico propio en WebGL2: sombras, piel animada, césped, red, público e iluminación de estadio.
import { M, V, clamp } from './mates.js';
const VERT_LIT = `out vec3 vP,vN;out vec2 vU;out vec4 vC;`;
const COMMON = `
uniform vec3 uCam;uniform mat4 uSM;uniform highp sampler2DShadow tShadow;uniform float uShOn,uShTexel,uTime,uFlash;
const vec3 LD[4]=vec3[4](vec3(-.449,.762,.466),vec3(.512,.70,.498),vec3(-.512,.64,-.573),vec3(.5,.66,-.56));
const vec3 LC[4]=vec3[4](vec3(1.72,1.64,1.48),vec3(.44,.50,.60),vec3(.42,.48,.60),vec3(.52,.53,.56));
float shadow(vec3 P,vec3 N){if(uShOn<.5)return 1.;vec4 q=uSM*vec4(P+N*.018,1.);vec3 s=q.xyz*.5+.5;if(s.x<.0||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;s.z-=.0009;float a=0.;
 a+=texture(tShadow,s+vec3(-.6,-.35,0)*uShTexel);a+=texture(tShadow,s+vec3(.35,-.6,0)*uShTexel);a+=texture(tShadow,s+vec3(.6,.35,0)*uShTexel);a+=texture(tShadow,s+vec3(-.35,.6,0)*uShTexel);return a*.25;}
vec3 env(vec3 r){float h=r.y;vec3 c=mix(vec3(.030,.055,.050),vec3(.035,.05,.085),smoothstep(-.1,.25,h));c+=vec3(1.,.96,.88)*1.1*smoothstep(.05,.0,abs(h-.42))*step(.35,max(abs(r.x),abs(r.z)));c+=vec3(.25,.6,.55)*smoothstep(.09,.0,abs(h-.05))*.5;
 for(int i=0;i<4;i++)c+=LC[i]*3.*smoothstep(.965,.99,dot(r,LD[i]));return c;}
vec3 lit(vec3 alb,vec3 N,vec3 P,float rough,float f0,float ao,float sh,float wrap){vec3 E=normalize(uCam-P);vec3 amb=mix(vec3(.08,.13,.08),vec3(.25,.30,.39),N.y*.5+.5);vec3 c=alb*amb*ao*(.55+.45*sh);float a=rough*rough,a2=a*a;
 for(int i=0;i<4;i++){float n=dot(N,LD[i]);float d=clamp((n+wrap)/(1.+wrap),0.,1.);float s=i==0?sh:mix(.72,1.,sh);vec3 H=normalize(LD[i]+E);float nh=max(dot(N,H),0.),lh=max(dot(LD[i],H),0.);float q=nh*nh*(a2-1.)+1.;float sp=a2/(4.*q*q*max(.1,lh*lh)*(rough+.5))*.32*f0/.04*.08;c+=LC[i]*s*(alb*d*.62+sp*clamp(n*4.,0.,1.))*mix(1.,ao,.6);}
 float fr=pow(1.-max(dot(N,E),0.),5.);c+=vec3(.30,.36,.46)*fr*(1.-rough*.7)*.35*ao;return c;}
vec3 outc(vec3 c,vec3 P){float d=length(uCam-P);c=mix(c,vec3(.022,.040,.060),1.-exp(-max(0.,d-14.)*.012));c*=.98+uFlash;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 bump(vec3 N,vec3 P,vec2 uv,vec3 t,float k){vec3 dp1=dFdx(P),dp2=dFdy(P);vec2 d1=dFdx(uv),d2=dFdy(uv);vec3 a=cross(dp2,N),b=cross(N,dp1);vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float m=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));return normalize(T*m*t.x*k+B*m*t.y*k+N*t.z);}
`;
const SRC = {
  piel: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in vec4 c;layout(location=4)in vec4 j;layout(location=5)in vec4 w;uniform vec4 uB[159];uniform mat4 uVP;${VERT_LIT}
void main(){mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=int(j[i])*3;m+=mat3x4(uB[k],uB[k+1],uB[k+2])*w[i];}vP=vec4(p,1.)*m;vN=vec4(n,0.)*m;vU=u;vC=c;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN;in vec2 vU;in vec4 vC;uniform sampler2D tA,tN;uniform int uMat;uniform float uRim;out vec4 o;
void main(){vec3 N=normalize(vN);float sh=shadow(vP,N);vec3 E=normalize(uCam-vP);float ao=vC.a;vec3 c;
 if(uMat==0){vec3 t=texture(tN,vU*vec2(7.,3.6)).xyz*2.-1.;N=bump(N,vP,vU,t,.20);vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,.72,.035,ao,sh,.12);c+=a*pow(1.-max(dot(N,E),0.),3.)*.22*ao;}
 else if(uMat==1){vec3 a=texture(tA,vU).rgb;c=lit(a,N,vP,.5,.035,ao,sh,.28);c+=a*vec3(.5,.14,.07)*pow(1.-max(dot(N,E),0.),2.)*.35*ao;}
 else if(uMat==2){c=lit(texture(tA,vU).rgb*.8,N,vP,.15,.05,.75,sh,.1);c+=env(reflect(-E,N))*.05;}
 else if(uMat==3){vec3 a=uRim*vC.rgb*texture(tN,vU).z*vec3(.075,.045,.03);c=lit(a,N,vP,.78,.025,ao,sh,.0);}
 else if(uMat==4){vec3 t=texture(tN,vP.xy*9.).xyz*2.-1.;c=lit(vC.rgb*.9,N,vP,.66,.04,ao,sh,.15);}
 else{c=lit(vC.rgb,N,vP,.3,.05,ao,sh,.05);c+=env(reflect(-E,N))*.07;}
 o=vec4(outc(c,vP),1.);}`],
  solido: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;layout(location=3)in vec4 c;uniform mat4 uM,uVP;${VERT_LIT}void main(){vP=(uM*vec4(p,1.)).xyz;vN=mat3(uM)*n;vU=u;vC=c;gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN;in vec2 vU;in vec4 vC;uniform sampler2D tA;uniform int uMat;uniform float uAlpha,uHype;uniform vec2 uScroll;out vec4 o;
void main(){vec3 N=normalize(vN);vec3 c;vec3 E=normalize(uCam-vP);
 if(uMat==0){float sh=shadow(vP,N);c=lit(vC.rgb,N,vP,.75,.04,clamp(.55+vP.y*.25,.0,1.),sh,.0);}
 else if(uMat==1){float sh=shadow(vP,N);vec3 r=reflect(-E,N);c=lit(vC.rgb*.45,N,vP,.25,.3,1.,sh,.0)+env(r)*vC.rgb*.75;}
 else if(uMat==2){vec3 a=texture(tA,vU+uScroll).rgb;vec2 g=fract(vU*vec2(440.,46.));float px=smoothstep(.95,.6,max(abs(g.x-.5),abs(g.y-.5))*2.);float d=length(uCam-vP);a*=mix(1.,.55+.6*px,smoothstep(7.,2.,d));vec3 gol=mix(vec3(.9,1.,.12),vec3(1.,.14,.03),step(.5,fract(vU.x*6.-uTime*1.6)));a=mix(a,gol,step(.72,uHype)*step(.0,sin(uTime*9.)+.2));c=a*1.05;o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),uAlpha);return;}
 else if(uMat==3){c=vC.rgb*(2.6+uHype*.6);}
 else if(uMat==4){c=vC.rgb*.9;}
 else if(uMat==5){vec3 a=texture(tA,vU).rgb;float sh=shadow(vP,N);c=lit(a,N,vP,.36,.05,1.,sh,.05)+env(reflect(-E,N))*.06;}
 else{c=texture(tA,vU).rgb*1.25;}
 o=vec4(outc(c,vP),uAlpha);}`],
  cesped: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;uniform mat4 uVP;out vec3 vP;out vec2 vU;void main(){vP=p;vU=u;gl_Position=uVP*vec4(p,1.);}`,
  `in vec3 vP;in vec2 vU;uniform sampler2D tA,tN;uniform vec4 uBlob[7];out vec4 o;
void main(){vec2 q=vec2((vP.x+7.)/14.,(vP.z+9.4)/18.8);vec3 a=texture(tA,q).rgb;vec3 d1=texture(tN,vP.xz*.95).xyz,d2=texture(tN,vP.zx*vec2(.37,-.37)+.3).xyz;float dist=length(uCam-vP);float k=smoothstep(16.,4.,dist);
 vec3 N=normalize(vec3((d1.x-.5)*.9*k+(d2.x-.5)*.35,1.,(d1.y-.5)*.9*k+(d2.y-.5)*.35));float court=step(abs(vP.x),5.7)*step(abs(vP.z),8.);a*=mix(1.,.55+.95*d1.z,.75*k*court)*mix(1.,.72+.56*d2.z,.6*court);
 vec3 E=normalize(uCam-vP);float st=sign(sin(vP.z*3.14159/1.25));a*=1.+st*clamp(E.z*1.2,-1.,1.)*.10*court;
 float sh=shadow(vP,vec3(0,1,0)),bl=1.;for(int i=0;i<7;i++){vec4 b=uBlob[i];if(b.w<=0.)continue;float r=length(vP.xz-b.xy)/b.z;bl*=1.-b.w*exp(-r*r*2.2);}
 float ed=min(5.7-abs(vP.x),8.-abs(vP.z));float ao=mix(1.,.62+.38*smoothstep(0.,.7,abs(ed)),1.);vec3 c=lit(a,N,vP,.82,.03,ao*bl,sh,.15)*mix(1.,bl,.6);float gz=pow(1.-max(E.y,0.),4.);c+=vec3(.10,.17,.19)*gz*.35*(d1.z+.3)*ao;
 o=vec4(outc(c,vP),1.);}`],
  brizna: [`layout(location=0)in vec4 p;layout(location=1)in vec3 b;uniform mat4 uVP;uniform float uTime;uniform sampler2D tA;out vec3 vP;out vec3 vA;out float vH;void main(){vec3 q=vec3(p.x,0.,p.y)+b;float s=b.y*22.;q.x+=sin(uTime*1.7+p.x*2.+p.y*1.3)*.006*s;vP=q;vH=s;vA=textureLod(tA,vec2((p.x+7.)/14.,(p.y+9.4)/18.8),1.).rgb*p.z;gl_Position=uVP*vec4(q,1.);}`,
  `in vec3 vP,vA;in float vH;out vec4 o;void main(){float sh=shadow(vP,vec3(0,1,0));vec3 c=lit(vA*(.62+.75*vH),vec3(0,1,0),vP,.7,.04,1.,sh,.2);o=vec4(outc(c,vP),1.);}`],
  red: [`layout(location=0)in vec2 q;layout(location=1)in vec3 a;layout(location=2)in vec3 b;uniform mat4 uM,uVP;uniform vec3 uCam2;uniform float uPx;out vec3 vP;out float vE,vF;void main(){vec3 A=(uM*vec4(a,1.)).xyz,B=(uM*vec4(b,1.)).xyz;vec3 P=mix(A,B,q.y),d=normalize(B-A+1e-6),e=normalize(uCam2-P);float D=length(uCam2-P);vec3 s=normalize(cross(d,e));float w=max(.0042,uPx*D*.62);vF=clamp(.0042/(uPx*D*.62),.38,1.);P+=s*q.x*w+d*(q.y*2.-1.)*.003;vE=q.x;vP=P;gl_Position=uVP*vec4(P,1.);}`,
  `in vec3 vP;in float vE,vF;uniform float uAlpha;out vec4 o;void main(){vec3 E=normalize(uCam-vP);float sh=shadow(vP,E*2.);vec3 c=vec3(.92,.95,.96)*(.50+.45*sh)*(1.-.35*abs(vE));o=vec4(outc(c,vP),uAlpha*vF);}`],
  fan: [`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=3)in vec4 c;layout(location=4)in vec4 t;layout(location=5)in vec4 s;layout(location=6)in vec4 k;uniform mat4 uVP;uniform float uTime,uHype;${VERT_LIT}
void main(){float a=t.w,co=cos(a),si=sin(a),ph=s.w*6.283;float j=max(0.,sin(uTime*(2.+uHype*6.)+ph));vec3 q=p*(.94+.12*fract(s.w*7.));q.y+=j*(.012+uHype*.20);q.x+=sin(uTime*.9+ph)*.02*q.y;vP=vec3(q.x*co+q.z*si,q.y,-q.x*si+q.z*co)+t.xyz;vN=vec3(n.x*co+n.z*si,n.y,-n.x*si+n.z*co);
 vec3 hair=vec3(.03,.02,.015)+fract(s.w*13.)*vec3(.10,.06,.03);vec3 col=c.b>.5?hair:c.g>.5?k.rgb:c.r>.5?s.rgb:vec3(.03,.035,.06)+.05*fract(s.w*5.);vC=vec4(col*k.a*(.45+.55*smoothstep(.0,.9,p.y)),1.);vU=vec2(0);gl_Position=uVP*vec4(vP,1.);}`,
  `in vec3 vP,vN;in vec2 vU;in vec4 vC;out vec4 o;void main(){vec3 N=normalize(vN);vec3 c=lit(vC.rgb,N,vP,.8,.03,.9,1.,.2)*.62;o=vec4(outc(c,vP),1.);}`],
  sombraPiel: [`layout(location=0)in vec3 p;layout(location=4)in vec4 j;layout(location=5)in vec4 w;uniform vec4 uB[159];uniform mat4 uVP;void main(){mat3x4 m=mat3x4(0.);for(int i=0;i<4;i++){int k=int(j[i])*3;m+=mat3x4(uB[k],uB[k+1],uB[k+2])*w[i];}gl_Position=uVP*vec4(vec4(p,1.)*m,1.);}`, `void main(){}`],
  sombra: [`layout(location=0)in vec3 p;uniform mat4 uM,uVP;void main(){gl_Position=uVP*uM*vec4(p,1.);}`, `void main(){}`],
  cielo: [`out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,.99999,1.);}`, `in vec2 v;uniform mat4 uInv;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}void main(){vec4 a=uInv*vec4(v*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);float y=max(d.y,0.);vec3 c=mix(vec3(.07,.13,.16),vec3(.010,.020,.042),smoothstep(0.,.5,y));c+=vec3(.05,.09,.08)*exp(-y*9.);vec2 g=floor(d.xz/(y+.25)*90.);c+=step(.9975,h(g))*smoothstep(.12,.4,y)*.35;o=vec4(pow(c,vec3(1./2.2)),1.);}`],
  brillo: [`layout(location=0)in vec4 p;layout(location=1)in vec4 c;uniform mat4 uVP,uV;out vec2 v;out vec4 k;void main(){v=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;k=c;vec3 r=vec3(uV[0][0],uV[1][0],uV[2][0]),u=vec3(uV[0][1],uV[1][1],uV[2][1]);gl_Position=uVP*vec4(p.xyz+(r*v.x+u*v.y)*p.w,1.);}`, `in vec2 v;in vec4 k;out vec4 o;void main(){float r=length(v);float a=pow(max(0.,1.-r),2.4)+(.16*smoothstep(.05,.0,abs(v.y))+.10*smoothstep(.05,.0,abs(v.x)))*max(0.,1.-r)*step(1.5,k.a);o=vec4(k.rgb*a*min(k.a,1.),1.);}`],
  mira: [`layout(location=0)in vec2 q;uniform mat4 uVP;uniform vec3 uC;uniform float uR;out vec2 v;void main(){v=q;gl_Position=uVP*vec4(uC+vec3(q.x,q.y,0.)*uR,1.);}`, `in vec2 v;uniform vec4 uCol;uniform float uPow;out vec4 o;void main(){float r=length(v),a=atan(v.x,v.y)/6.28318;a=a<0.?a+1.:a;float w=fwidth(r)*1.2;float ring=smoothstep(.9+w,.9,r)*smoothstep(.76-w,.76,r);float arc=step(a,uPow);float in_=smoothstep(.16+w,.16,r);float t=0.;vec2 q=abs(v);t=smoothstep(.05+w,.05,min(q.x,q.y))*step(.4,r)*step(r,.70);float bg=smoothstep(.9+w,.9,r)*.16;vec3 c=mix(vec3(1.),uCol.rgb,max(arc*ring,in_));o=vec4(c,max(max(ring*(.55+.45*arc),in_),max(t*.85,bg))*uCol.a);}`],
  punto: [`layout(location=0)in vec4 p;uniform mat4 uVP;uniform float uSz;out float a;void main(){gl_Position=uVP*vec4(p.xyz,1.);gl_PointSize=uSz/gl_Position.w;a=p.w;}`, `in float a;uniform vec4 uCol;out vec4 o;void main(){float r=length(gl_PointCoord*2.-1.);o=vec4(uCol.rgb,uCol.a*a*smoothstep(1.,.7,r));}`]
};
export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) throw new Error('webgl2');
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
  const SMVP = M.mul(M.ortho(-9.3, 9.3, -8.6, 8.6, 2, 42), M.look([-.449 * 20, .762 * 20, .466 * 20], [0, 0, 0])), I4 = M.tq([0, 0, 0], [0, 0, 0, 1]);
  let cur = null; const F = { cam: [0, 3, 8], t: 0, flash: 0, hype: 0, vp: I4, view: I4, inv: I4, px: .001 };
  function use(k) {
    const p = P[k]; if (cur !== k) { gl.useProgram(p.pr); cur = k; }
    const u = p.u; if (p.f !== F.t || p.frame !== F.frame) { p.frame = F.frame; p.f = F.t; if (u.uCam) gl.uniform3fv(u.uCam, F.cam); if (u.uCam2) gl.uniform3fv(u.uCam2, F.cam); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, SMVP); if (u.tShadow) gl.uniform1i(u.tShadow, 0); if (u.uShOn) gl.uniform1f(u.uShOn, sh.n ? 1 : 0); if (u.uShTexel) gl.uniform1f(u.uShTexel, 1.5 / (sh.n || 1)); if (u.uTime) gl.uniform1f(u.uTime, F.t); if (u.uFlash) gl.uniform1f(u.uFlash, F.flash); if (u.uHype) gl.uniform1f(u.uHype, F.hype); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, F.vp); if (u.tA) gl.uniform1i(u.tA, 1); if (u.tN) gl.uniform1i(u.tN, 2); }
    return u;
  }
  const bind = (s, t) => { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(gl.TEXTURE_2D, t); };
  const draw = m => { gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); };
  // --- geometrías auxiliares ---
  const R = { gl, F, P, mesh, texture, buf, attr, shadowSize, use, bind, draw, SMVP, I4, sh };
  const quad = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), rib = buf(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1])); R.miraV = gl.createVertexArray(); gl.bindVertexArray(R.miraV); attr(0, quad, 2); const empty = gl.createVertexArray();
  R.netVAO = E => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); attr(0, rib, 2); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, E * 24, gl.DYNAMIC_DRAW); attr(1, b, 3, gl.FLOAT, 24, 0, 1); attr(2, b, 3, gl.FLOAT, 24, 12, 1); gl.bindVertexArray(null); return { v, b, n: E }; };
  R.instances = (m, data, defs) => { const b = buf(data), st = defs.reduce((a, d) => a + d[1], 0) * 4; gl.bindVertexArray(m.vao); let o = 0; for (const [l, n] of defs) { attr(l, b, n, gl.FLOAT, st, o, 1); o += n * 4; } gl.bindVertexArray(null); m.inst = data.length * 4 / st; };
  R.grass = n => { const p = new Float32Array(n * 9 * 1 * 4), b = new Float32Array(n * 9); const pp = new Float32Array(n * 12); for (let i = 0; i < n; i++) { const x = (Math.random() * 2 - 1) * 5.55, z = (Math.random() * 2 - 1) * 7.85, a = Math.random() * 6.28, h = .018 + Math.random() * .022, k = .8 + Math.random() * .45, w = .0065; const c = Math.cos(a) * w, s = Math.sin(a) * w, lx = (Math.random() - .5) * .022, lz = (Math.random() - .5) * .022; for (let j = 0; j < 3; j++) pp.set([x, z, k, 0], (i * 3 + j) * 4); b.set([-c, 0, -s, c, 0, s, lx, h, lz], i * 9); } const v = gl.createVertexArray(); gl.bindVertexArray(v); attr(0, buf(pp), 4); attr(1, buf(b), 3); gl.bindVertexArray(null); return { v, n: n * 3 }; };
  const spB = gl.createBuffer(), spV = gl.createVertexArray(); gl.bindVertexArray(spV); gl.bindBuffer(gl.ARRAY_BUFFER, spB); gl.bufferData(gl.ARRAY_BUFFER, 32 * 220, gl.DYNAMIC_DRAW); attr(0, spB, 4, gl.FLOAT, 32, 0, 1); attr(1, spB, 4, gl.FLOAT, 32, 16, 1);
  R.sprites = arr => { if (!arr.length) return; const n = Math.min(220, arr.length / 8), u = use('brillo'); gl.uniformMatrix4fv(u.uV, false, F.view); gl.bindVertexArray(spV); gl.bindBuffer(gl.ARRAY_BUFFER, spB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(arr.slice(0, n * 8))); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.depthMask(true); gl.disable(gl.BLEND); };
  const ptB = gl.createBuffer(), ptV = gl.createVertexArray(); gl.bindVertexArray(ptV); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferData(gl.ARRAY_BUFFER, 16 * 64, gl.DYNAMIC_DRAW); attr(0, ptB, 4); gl.bindVertexArray(null);
  R.points = (arr, col, size) => { const u = use('punto'); gl.uniform4fv(u.uCol, col); gl.uniform1f(u.uSz, size * canvas.height); gl.bindVertexArray(ptV); gl.bindBuffer(gl.ARRAY_BUFFER, ptB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(arr)); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.POINTS, 0, arr.length / 4); gl.depthMask(true); gl.disable(gl.BLEND); };
  R.reticle = (c, r, col, pow) => { const u = use('mira'); gl.uniform3fv(u.uC, c); gl.uniform1f(u.uR, r); gl.uniform4fv(u.uCol, col); gl.uniform1f(u.uPow, pow); gl.bindVertexArray(R.miraV); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); };
  R.sky = () => { const u = use('cielo'); gl.uniformMatrix4fv(u.uInv, false, F.inv); gl.bindVertexArray(empty); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); };
  R.camera = (eye, tgt, fov, asp) => { F.cam = eye; F.view = M.look(eye, tgt); const p = M.persp(fov, asp, .12, 90); F.vp = M.mul(p, F.view); F.px = 2 * Math.tan(fov / 2) / canvas.height; F.inv = invert(F.vp); F.frame = (F.frame || 0) + 1; };
  R.shadowBegin = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, sh.fb); gl.viewport(0, 0, sh.n, sh.n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); };
  R.shadowEnd = () => { gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(.02, .05, .07, 1); return R;
}
export function invert(m) {
  const a = Array.from(m), r = new Float32Array(16), n = 4, A = [], B = []; for (let i = 0; i < 4; i++) { A.push([a[i], a[4 + i], a[8 + i], a[12 + i]]); B.push([+(i === 0), +(i === 1), +(i === 2), +(i === 3)]); }
  for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i; [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]]; const d = A[c][c] || 1e-12; for (let k = 0; k < n; k++) { A[c][k] /= d; B[c][k] /= d; } for (let i = 0; i < n; i++) if (i !== c) { const f = A[i][c]; for (let k = 0; k < n; k++) { A[i][k] -= f * A[c][k]; B[i][k] -= f * B[c][k]; } } }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[k * 4 + i] = B[i][k]; return r;
}
