/* Yay or Nay opening screen: the logo in real depth inside a light that runs around the edge of the screen. Swipe up, tap, or wait, and the app opens inside the glow. */
window.yayIntro=function(o){
 var d=o.el,cv=document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'high-performance'});
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<3072)return false;
 cv.setAttribute('aria-hidden','true');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';d.prepend(cv);
 var VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}',FS=[
'precision highp float;uniform vec2 R;uniform vec4 L;uniform float T,I,P,K;uniform vec2 M;uniform vec3 O;uniform sampler2D S,C;',
'const vec3 OR=vec3(1.,.47,.04);',
'float h1(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}',
'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
'float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.7)*.28+ns(p*4.3+9.1)*.17;}',
'float rr(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}',
/* studio lights that the metal and the glass reflect */
'vec3 env(vec3 r){float y=r.y;vec3 c=mix(vec3(.05,.03,.025),vec3(.30,.32,.38),smoothstep(-.2,.9,y));',
' c+=vec3(1.05,1.02,1.)*smoothstep(.16,.24,y)*smoothstep(.62,.5,y)*(.55+.45*smoothstep(-.6,.5,r.x));',
' c+=vec3(1.,.42,.06)*smoothstep(-.05,-.45,y)*.95;c+=vec3(1.)*smoothstep(.93,.985,dot(r,normalize(vec3(-.55+M.x,.62-M.y,.6))))*1.6;return c;}',
'float sd(vec2 q){if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return -8.;return(texture2D(S,vec2(q.x*.5,.5+q.y*.5)).r-.5)*32.;}',
'vec2 nm(vec2 q){vec2 h=clamp(q,.001,.999)*.5;return vec2(texture2D(S,h).r,texture2D(S,h+vec2(.5,0.)).r)*2.-1.;}',
/* how much of a piece has arrived: letters wipe in, stars pop one by one */
'float shown(vec2 l){float s=l.y>310.&&l.y<366.?1.05+floor(clamp((l.x-133.)/50.5,0.,4.))*.11:l.y>=366.?1.55:l.y>288.&&l.y<310.?.75+l.x/1100.:.45+l.x/900.;return smoothstep(s,s+.2,I);}',
/* the logo badge. rays meet a tilted plate; l is in the logo's own 512 grid */
'vec4 badge(vec2 u){float k=1.-exp(-I*3.2);float ax=M.y*.42+(1.-k)*1.15+sin(T*.7)*.035,ay=M.x*.5+sin(T*.53+1.)*.06-(1.-k)*.5;',
' float cx=cos(ax),sx=sin(ax),cy=cos(ay),sy=sin(ay);mat3 m=mat3(cy,0.,-sy, sx*sy,cx,sx*cy, cx*sy,-sx,cx*cy);',
' vec3 ro=vec3(0.,0.,2.6),rd=normalize(vec3(u,-2.6));vec3 a=ro*m,b=rd*m;float s=1.024;',
' vec4 acc=vec4(0.);vec2 l;float t,D;',
/* outer glow, then the body with a visible thickness */
' t=-a.z/b.z;vec2 q=(a+b*t).xy;D=rr(q,vec2(.488),.245);float trace=smoothstep(0.,.14,I*1.35-abs(atan(q.x,-q.y))/3.1416);',
' float g=exp(-max(D,0.)*13.)*.55+exp(-max(D,0.)*42.)*.8;acc.rgb+=OR*g*trace*(.8+.2*sin(T*1.7))*smoothstep(-.03,.0,D);',
' for(int i=0;i<7;i++){float z=-.07+float(i)*.01;vec2 e=(a+b*((z-a.z)/b.z)).xy;float x=rr(e,vec2(.496),.252);float w=smoothstep(.004,-.004,x);',
'  vec3 side=mix(vec3(.02,.012,.01),OR*1.1,pow(float(i)/6.,3.))*(.35+.65*smoothstep(-.5,.5,e.y));acc.rgb=mix(acc.rgb,side*k,w);acc.a=max(acc.a,w*k);}',
' float body=smoothstep(.002,-.002,rr(q,vec2(.496),.252));l=vec2(q.x,-q.y)*512./s*1.0+vec2(255.,253.5);',
' vec3 V=-b;vec3 face=vec3(.012,.010,.012)+env(m*reflect(-V,vec3(0,0,1)))*.05+vec3(.09,.035,.005)*smoothstep(330.,20.,length(l-vec2(251,150)))*.5;',
' float sw=smoothstep(.05,0.,abs(dot(q,vec2(.83,.55))-mod(T*.42,3.4)+1.2));face+=sw*.05;',
/* neon ring behind the cart */
' float ar=abs(length(l-vec2(251.2,188.))-138.3),fade=smoothstep(196.,120.,l.y)*smoothstep(.25,.9,I*1.1-abs(l.x-251.)/300.);',
' face+=OR*(exp(-ar*.055)*.30+exp(-ar*.2)*.35)*fade;vec3 tube=mix(vec3(1.,.36,.02),vec3(1.,.80,.36),smoothstep(7.,0.,length(vec2(ar,0.)))*.8*smoothstep(130.,50.,l.y)+.12);face=mix(face,tube*1.08,smoothstep(7.,5.8,ar)*fade);',
/* glass pill */
' float pl=rr(l-vec2(255.,417.),vec2(178.,38.),38.),pin=smoothstep(1.,-1.,pl)*smoothstep(1.3,1.7,I);face=mix(face,face*.7+vec3(.045)+.07*smoothstep(410.,380.,l.y),pin);',
' face+=(vec3(.45)+OR*.5*smoothstep(410.,450.,l.y))*smoothstep(1.8,.3,abs(pl))*.75*smoothstep(1.3,1.7,I);',
' face+=vec3(.3)*smoothstep(1.4,.5,min(abs(l.x-194.),abs(l.x-318.)))*smoothstep(22.,16.,abs(l.y-417.))*pin;',
/* warm flare on the swoosh */
' vec2 fl=(l-vec2(252.,292.))*vec2(.32,1.);face+=vec3(1.,.55,.15)*exp(-length(fl)*.085)*.5*smoothstep(.9,1.3,I);',
' acc.rgb=mix(acc.rgb,face*k,body);',
/* frame */
' float fr=abs(rr(q,vec2(.4775),.236));vec3 fc=mix(vec3(1.,.34,.02),vec3(1.,.72,.28),smoothstep(.011,.0,fr)*(.45+.4*smoothstep(.2,.5,abs(q.y))));',
' acc.rgb+=OR*exp(-fr*38.)*.34*trace*body;acc.rgb=mix(acc.rgb,fc*1.12,smoothstep(.0115,.0088,fr)*trace);',
/* raised pieces: walls first, then the lit top */
' float vis=0.,aw=300./(L.x*L.w);vec2 tl;for(int i=0;i<8;i++){float z=float(i)*.0068;vec2 e=(a+b*((z-a.z)/b.z)).xy;tl=vec2(e.x,-e.y)*512./s+vec2(255.,253.5);float x=sd(tl/512.);float w=smoothstep(-aw,aw,x)*shown(tl);',
'  vec3 cc=texture2D(C,tl/512.).rgb;if(i<7){float sh=float(i)/7.;acc.rgb=mix(acc.rgb,cc*mix(vec3(.10,.06,.05),vec3(.42,.36,.34),sh),w);',
'   if(i==0)acc.rgb*=1.-.55*smoothstep(-7.,0.,x)*(1.-w)*shown(tl);}else{vec2 n2=nm(tl/512.);vec3 n=normalize(vec3(n2.x,-n2.y,max(.18,sqrt(max(0.,1.-dot(n2,n2))))));',
'   vec3 r=m*reflect(-V,n);vec3 e3=env(r);float f=pow(1.-max(dot(n,V),0.),3.);float li=.66+.40*max(dot(m*n,normalize(vec3(-.35+M.x*.6,.75,.6))),0.)/.8;',
'   float wh=smoothstep(.45,.8,cc.b);float sp=smoothstep(.7,1.5,e3.r)*smoothstep(.6,1.2,e3.g);vec3 me=mix(cc*(.86+.42*e3)*li+vec3(1.,.86,.55)*sp*.38,vec3(1.02,1.02,1.04)*(.79+.36*e3)*li+sp*.35,wh);float rim=smoothstep(2.6,1.3,x)*smoothstep(.2,1.,x);me*=1.-.22*rim*smoothstep(.1,-.7,n.y);me+=vec3(1.,.97,.92)*rim*smoothstep(.0,.75,n.y-n.x*.45)*.55;me+=e3*f*.30;',
'   float gl2=smoothstep(26.,0.,abs(tl.x+tl.y*.45-mod(T*330.,1700.)+120.));me+=gl2*(.35+.4*max(n2.x,0.));me+=(1.-smoothstep(.0,1.,shown(tl)))*OR;acc.rgb=mix(acc.rgb,me,w);vis=w;}}',
' return acc;}',
'vec3 dust(vec2 u,float z,float sp){vec2 g=u*z+vec2(sin(T*.13)*.4,-T*sp);vec2 i=floor(g),f=fract(g)-.5;float r=h1(i+z);vec2 o=(vec2(h1(i+3.1+z),h1(i+7.7+z))-.5)*.7;float b=length(f-o);return OR*(r>.62?1.:0.)*smoothstep(.09*r,.0,b)*(.5+.5*sin(T*1.3+r*40.));}',
'vec3 scene(vec2 u){vec2 q=u-vec2(0.,L.z);vec3 c=vec3(.016,.012,.014);float n=fb(u*2.2+vec2(T*.03,-T*.05));',
' c+=vec3(.34,.11,.012)*exp(-dot(q,q)*3.1)*(.55+.7*n)*min(I,1.);c+=vec3(.05,.04,.07)*exp(-dot(u-vec2(-.4,.8),u-vec2(-.4,.8))*2.5);',
' vec2 an=normalize(q+1e-4);c+=OR*.16*pow(ns(an*3.4+T*.07)*.6+ns(an*8.-T*.05)*.4,3.)*exp(-length(q)*1.6)*min(I,1.);',
' c+=dust(u,5.,.10)*.5+dust(u+.37,9.,.16)*.35+dust(u+.71,3.,.06)*.22;vec4 b=badge(q/L.w);return b.rgb+c*(1.-b.a);}',
'void main(){vec2 u=(gl_FragCoord.xy-.5*R)/L.x,hs=.5*R/L.x,w=u/hs;',
/* e: how far inside the edge this point is. an: 0 at the bottom of the screen, 1 at the top */
' float e=-rr(u,hs,O.x),an=abs(atan(w.x,-w.y))/3.14159,E=max(e,0.);',
/* drifting light that turns slowly around the screen, so the glow swells and changes color as it travels along the edge */
' float ca=cos(T*.30),sa=sin(T*.30);vec2 k=mat2(ca,sa,-sa,ca)*u;float f=smoothstep(.25,.80,fb(k*1.9+vec2(T*.10,3.))),f2=smoothstep(.22,.78,ns(k*2.7+vec2(9.,-T*.16))*.7+ns(k*6.1-vec2(T*.21,4.))*.3);',
' float hp=K*exp(-dot(u-O.yz,u-O.yz)*3.2),pu=smoothstep(0.,.30,P)*(1.-smoothstep(.55,1.,P)),br=.5+.5*sin(T*1.8);',
' float wd=(.010+.030*f)*(1.+.25*br+1.2*hp+1.0*pu);',
' vec3 gc=mix(mix(vec3(1.,.17,.01),vec3(1.,.38,.02),smoothstep(.0,.5,f2)),vec3(1.,.60,.12),smoothstep(.55,1.,f2)),hot=mix(gc,vec3(1.,.90,.74),.72);',
/* it lights up at the bottom, runs up both sides and meets at the top */
' float go=I*.80-.22,on=smoothstep(0.,.16,go-an),h2=(go-an-.03)*14.,t2=(go-1.06)*9.,hd=exp(-h2*h2)*(1.-smoothstep(.98,1.14,go)),top=exp(-t2*t2)*exp(-(1.-an)*7.);',
' vec3 g=gc*(exp(-E/wd)*(.70+.25*br)+exp(-E/(wd*2.2+.030))*(.16+.14*f))+vec3(1.,.36,.03)*exp(-E/.16)*.06+hot*exp(-E/.0062)*(.55+.75*f);',
' g*=on*(1.+.7*hp+.45*pu);g+=(hot*exp(-E/.010)*1.5+gc*exp(-E/.060)*.9)*hd+(hot*exp(-E/.014)+gc*exp(-E/.10)*.6)*top;',
' g*=smoothstep(-.008,.0,e)*(1.-smoothstep(.66,1.,P));g=g/(1.+max(0.,g.r-1.)*.55);',
/* the dark clears from the middle outward and the app shows inside the glow */
' float cl=smoothstep(0.,.42,P*1.50-length(w)*.42-.10);vec3 c=scene(u)*(1.-cl);float A=1.-cl;',
' A*=mix(1.,smoothstep(-.006,.002,e),cl);c=c*smoothstep(-.010,.002,e);c=mix(c,vec3(1.)-exp(-c*1.5),.45)+g;',
' c+=(h1(gl_FragCoord.xy+T)-.5)/255.*A;c=clamp(c,0.,1.)*min(I*4.,1.);',
' gl_FragColor=vec4(c,clamp(max(A,max(g.r,max(g.g,g.b))),0.,1.));}'].join('\n');
 function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)){if(window.INTROLOG)console.log(gl.getShaderInfoLog(x));return null}return x}
 var a=sh(gl.VERTEX_SHADER,VS),b=sh(gl.FRAGMENT_SHADER,FS);if(!a||!b){cv.remove();return false}
 var pr=gl.createProgram();gl.attachShader(pr,a);gl.attachShader(pr,b);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){cv.remove();return false}
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var at=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
 var U={};['R','L','T','I','P','K','M','O','S','C'].forEach(function(n){U[n]=gl.getUniformLocation(pr,n)});gl.uniform1i(U.S,0);gl.uniform1i(U.C,1);
 function tex(i,im){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]].forEach(function(p){gl.texParameteri(gl.TEXTURE_2D,p[0],p[1])})}
 var W,H,unit,ly=.4,rad=.1,hx=0,hy=0,hk=0,full=matchMedia('(display-mode:standalone)').matches||navigator.standalone,cap=3,start=0,last=0,over=false,P=0,goal=0,auto=false,held=null,mx=0,my=0,tx=0,ty=0,touched=0,slow=0,frames=0,smooth=function(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 function size(){W=d.clientWidth||innerWidth;H=d.clientHeight||innerHeight;unit=Math.min(W,H*.56);var r=Math.min(window.devicePixelRatio||1,cap);cv.width=Math.round(W*r);cv.height=Math.round(H*r);gl.viewport(0,0,cv.width,cv.height);
  var w=o.words,t=w?w.offsetHeight:90;ly=Math.max(unit*.43/H,Math.min(.41,(H-t-unit*.405-112)/H));rad=(W>700?20:full?50:32)/unit;d.style.setProperty('--logo',(H*ly+unit*.405)+'px')}
 function finish(){if(over)return;over=true;removeEventListener('resize',size);o.done();setTimeout(function(){var x=gl.getExtension('WEBGL_lose_context');if(x)x.loseContext()},60)}
 function frame(now){if(over)return;if(!start)start=last=now;var dt=Math.min(.05,(now-last)/1000);last=now;var t=o.time!=null?o.time:(now-start)/1000;
  /* a phone that struggles gets fewer pixels instead of a jerky picture */
  if(++frames>6&&frames<60){slow+=dt;if(frames===30&&slow/24>.026&&cap>1.2){cap=cap>2.5?2.2:cap>1.6?1.5:1.2;frames=7;slow=0;size()}}
  if(o.p!=null)P=o.p;else if(!held){if(!goal&&t>(o.wait||4.8)&&now-touched>3500)enter();P+=goal?Math.max(dt*.5,(1.08-P)*dt*2.7):-P*Math.min(1,dt*9);if(P>=1){P=1}}
  if(!held){tx*=.96;ty*=.96}mx+=(tx-mx)*Math.min(1,dt*7);my+=(ty-my)*Math.min(1,dt*7);
  /* the light leans toward a finger or the mouse */
  hk+=((held||now-touched<900?1:0)-hk)*Math.min(1,dt*5);var h2=H/unit/2,sm=function(x){x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  gl.uniform2f(U.R,cv.width,cv.height);gl.uniform4f(U.L,cv.width/W*unit,0,h2*2*(.5-ly)+sm(P*1.2)*.16,.74);gl.uniform1f(U.T,t+2);gl.uniform1f(U.I,t);gl.uniform1f(U.P,P);gl.uniform2f(U.M,mx,my);gl.uniform1f(U.K,hk);gl.uniform3f(U.O,rad,hx,hy);gl.drawArrays(gl.TRIANGLES,0,3);
  d.style.setProperty('--fade',Math.max(0,1-P*4));d.style.setProperty('--lift',(-P*70)+'px');
  if(P>=1&&o.p==null)return finish();requestAnimationFrame(frame)}
 function enter(){if(goal)return;goal=1;d.style.pointerEvents='none'}
 d.addEventListener('pointerdown',function(e){if(goal)return;held={x:e.clientX,y:e.clientY,t:performance.now(),p:P,m:0};try{d.setPointerCapture(e.pointerId)}catch(_){}});
 d.addEventListener('pointermove',function(e){var k=e.pointerType==='mouse'||held;if(!k)return;touched=performance.now();tx=Math.max(-1,Math.min(1,(e.clientX/W-.5)*2));ty=Math.max(-1,Math.min(1,(e.clientY/H-ly)*1.6));hx=(e.clientX/W-.5)*W/unit;hy=(.5-e.clientY/H)*H/unit;if(!held)return;var y=held.y-e.clientY;held.m=Math.max(held.m,Math.hypot(e.clientX-held.x,y));P=Math.max(0,Math.min(.8,held.p+y/(H*.75)))});
 function up(e){if(!held)return;var h=held;moved=h.m>=9;var y=h.y-e.clientY,v=y/Math.max(16,performance.now()-h.t);held=null;touched=performance.now();if(e.type!=='pointercancel'&&(h.m<9||P>.2||(v>.45&&y>30)))enter()}
 var moved=false;d.addEventListener('click',function(){if(!moved)enter()});d.addEventListener('pointerup',up);d.addEventListener('pointercancel',up);addEventListener('resize',size);
 Promise.all([o.shape,o.color].map(function(s,i){return new Promise(function(y,n){var im=new Image();im.onload=function(){y(im)};im.onerror=n;im.src=s})})).then(function(m){if(over)return;tex(0,m[0]);tex(1,m[1]);size();if(o.ready)o.ready();requestAnimationFrame(frame)},function(){if(!over){cv.remove();o.fail()}});
 return{enter:enter,stop:function(){over=true}}};
