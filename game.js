/* リアル版：モデルと背景は Python（Blender）で作成 → build2.py / pano.py */
import * as T from './three.module.min.js';
import {META,DATA} from './models.js';
const $=i=>document.getElementById(i),{sin,cos,PI,min,max,abs,hypot,atan2,floor}=Math,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>min(b,max(a,x)),ease=t=>1-(1-t)**3;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ===== きろく（この端末だけ） ===== */
const KEY='kuku-dokkan-real',DEF={map:null,inf:false,bestE:[0,0,0,0],waveE:[0,0,0,0],mode:'num',lv:1,dan:[2,3,4,5],sound:true,facts:{},best:0,clears:0};
let sv={...DEF};try{sv={...DEF,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};

/* ===== 九九の読みかた ===== */
const YOMI=`いんいちが いち,いんにが に,いんさんが さん,いんしが し,いんごが ご,いんろくが ろく,いんしちが しち,いんはちが はち,いんくが く
にいちが に,ににんが し,にさんが ろく,にしが はち,にご じゅう,にろく じゅうに,にしち じゅうし,にはち じゅうろく,にく じゅうはち
さんいちが さん,さんにが ろく,さざんが く,さんし じゅうに,さんご じゅうご,さぶろく じゅうはち,さんしち にじゅういち,さんぱ にじゅうし,さんく にじゅうしち
しいちが し,しにが はち,しさん じゅうに,しし じゅうろく,しご にじゅう,しろく にじゅうし,ししち にじゅうはち,しは さんじゅうに,しく さんじゅうろく
ごいちが ご,ごに じゅう,ごさん じゅうご,ごし にじゅう,ごご にじゅうご,ごろく さんじゅう,ごしち さんじゅうご,ごは しじゅう,ごっく しじゅうご
ろくいちが ろく,ろくに じゅうに,ろくさん じゅうはち,ろくし にじゅうし,ろくご さんじゅう,ろくろく さんじゅうろく,ろくしち しじゅうに,ろくは しじゅうはち,ろっく ごじゅうし
しちいちが しち,しちに じゅうし,しちさん にじゅういち,しちし にじゅうはち,しちご さんじゅうご,しちろく しじゅうに,しちしち しじゅうく,しちは ごじゅうろく,しちく ろくじゅうさん
はちいちが はち,はちに じゅうろく,はちさん にじゅうし,はちし さんじゅうに,はちご しじゅう,はちろく しじゅうはち,はちしち ごじゅうろく,はっぱ ろくじゅうし,はっく しちじゅうに
くいちが く,くに じゅうはち,くさん にじゅうしち,くし さんじゅうろく,くご しじゅうご,くろく ごじゅうし,くしち ろくじゅうさん,くは しちじゅうに,くく はちじゅういち`.split('\n').map(r=>r.split(','));

/* ===== おと ===== */
let AC,master,noiseBuf,bgmOn=false,step=0,nextT=0,key=0;
function audio(){ if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createDynamicsCompressor();const g=AC.createGain();g.gain.value=.55;master.connect(g).connect(AC.destination);noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){AC=null}} AC?.state==='suspended'&&AC.resume().catch(()=>{})}
function tone(f,d=.15,{t=0,type='triangle',v=.2,to,at}={}){ if(!AC||!sv.sound)return;const s=at??AC.currentTime+t,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.006);g.gain.exponentialRampToValueAtTime(.0008,s+d);o.connect(g).connect(master);o.start(s);o.stop(s+d+.02)}
function noise(d=.2,{t=0,f=1200,to,q=.8,v=.3,type='bandpass',at}={}){ if(!AC||!sv.sound)return;const s=at??AC.currentTime+t,b=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();b.buffer=noiseBuf;fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,s);if(to)fl.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0008,s+d);b.connect(fl).connect(g).connect(master);b.start(s,rnd(.5));b.stop(s+d)}
const S={tick(){tone(880,.05,{v:.1,type:'square'})},
 ok(){[659,880,1319].forEach((f,i)=>tone(f,.16,{t:i*.05,v:.16}))},
 slash(){noise(.22,{f:900,to:5200,v:.5,q:1.4});tone(300,.16,{to:900,type:'sawtooth',v:.06})},
 boom(b){tone(b?120:170,b?.7:.35,{to:36,type:'sine',v:b?.9:.6});noise(b?.7:.3,{f:b?700:1400,to:120,v:b?.7:.42,type:'lowpass'});for(let i=0;i<(b?16:9);i++)tone(rnd(380,1000),.07,{t:.04+i*.028,to:rnd(1100,1900),v:.055,type:'sine'})},
 crit(){[1568,2093,2637].forEach((f,i)=>tone(f,.25,{t:.04+i*.045,v:.09,type:'sine'}))},
 ng(){tone(220,.25,{to:150,type:'square',v:.1});tone(165,.35,{t:.14,to:104,type:'square',v:.1})},
 boss(){tone(70,.9,{to:45,type:'sawtooth',v:.35});noise(.5,{f:300,to:80,type:'lowpass',v:.8});[196,185,175].forEach((f,i)=>tone(f,.28,{t:.3+i*.2,type:'sawtooth',v:.12}))},
 charge(){tone(180,1.1,{to:1400,type:'sawtooth',v:.09});noise(1.1,{f:300,to:6000,v:.16})},
 stamp(){tone(130,.2,{to:50,type:'sine',v:.8});noise(.08,{f:2200,v:.4})},
 fan(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>{tone(f,.3,{t:i*.11,v:.16});tone(f/2,.3,{t:i*.11,v:.1,type:'square'})})}};
const LEAD=[0,,7,,9,7,4,,2,,4,7,4,,,,0,,7,,9,12,9,,7,4,2,4,0,,,,],BASS=[0,0,-3,-3,-7,-7,-5,-5];
setInterval(()=>{ if(!AC||!bgmOn||!sv.sound||document.hidden||AC.state!=='running'){nextT=0;return} if(!nextT)nextT=AC.currentTime+.05;const sp=60/146/2;
 while(nextT<AC.currentTime+.25){const s=step%32,h=n=>220*2**((n+key)/12),b=BASS[floor(step/8)%8];
  if(LEAD[s]!==undefined&&floor(step/32)%4!==3)tone(h(LEAD[s]+12),.17,{at:nextT,v:.055,type:'square'});
  if(s%2===0)tone(h(b-12),.16,{at:nextT,v:.16});else tone(h(b),.06,{at:nextT,v:.05,type:'square'});
  if(s%4===0)tone(130,.13,{at:nextT,to:45,v:.4,type:'sine'});if(s%8===4)noise(.1,{at:nextT,f:1900,v:.16});noise(.03,{at:nextT,f:8000,v:.05,type:'highpass'});
  nextT+=sp;step++}},60);

/* ===== 3D のじゅんび ===== */
const R=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
let dpr=min(devicePixelRatio||1,1.75);R.setPixelRatio(dpr);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,240);scene.fog=null;
const sun=new T.DirectionalLight(0xffffff,2.3),hemi=new T.HemisphereLight(0xffffff,0xffffff,1.5);
sun.position.set(-9,16,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:45});sun.shadow.bias=-.0012;sun.shadow.normalBias=.03;scene.add(sun,sun.target,hemi);
const bin=Uint8Array.from(atob(DATA),c=>c.charCodeAt(0)).buffer;
function geo(n){const[off,nv,ni,mx]=META[n],p=new Int16Array(bin.slice(off,off+nv*6)),q=new Float32Array(nv*3),no=new Int8Array(bin,off+nv*6,nv*3),co=new Uint8Array(bin,off+nv*9,nv*4),c=new Float32Array(nv*3),t=new Float32Array(nv),mt=new Float32Array(nv),nn=new Float32Array(nv*3);
 for(let i=0;i<nv*3;i++){q[i]=p[i]/32767*mx;nn[i]=no[i]/127}
 for(let i=0;i<nv;i++){for(let j=0;j<3;j++)c[i*3+j]=(co[i*4+j]/255)**2.2;t[i]=co[i*4+3]>>7;mt[i]=co[i*4+3]&127}
 let o=off+nv*13;o+=o%2;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(q,3));g.setAttribute('normal',new T.BufferAttribute(nn,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aT',new T.BufferAttribute(t,1));g.setAttribute('aM',new T.BufferAttribute(mt,1));g.setIndex(new T.BufferAttribute(new Uint16Array(bin.slice(o,o+ni*2)),1));return g}
const GEO={};for(const k in META)GEO[k]=geo(k);
const C=new T.Color();
function tinted(g,hex){const n=g.clone(),c=n.attributes.color,t=n.attributes.aT;C.set(hex);for(let i=0;i<t.count;i++)if(t.getX(i))c.setXYZ(i,c.getX(i)*C.r,c.getY(i)*C.g,c.getZ(i)*C.b);return n}

/* すみ色 → 色がもどる しくみ */
const ink={uR:{value:99},uK:{value:0}};
const INK=`{float a=atan(vWp.z,vWp.x);float d=length(vWp.xz)+sin(a*5.+1.)*.7+sin(a*11.)*.4+sin(vWp.y*1.7+a*7.)*.35-vWp.y*.25;float k=smoothstep(uR-.2,uR+.2,d);float l=sqrt(dot(gl_FragColor.rgb,vec3(.3,.59,.11)));vec3 g=mix(vec3(.13,.11,.21),vec3(.72,.69,.82),smoothstep(.05,1.1,l));float e=smoothstep(.45,.0,abs(d-uR));gl_FragColor.rgb=mix(gl_FragColor.rgb,g,k)+e*vec3(.5,.42,.25)*step(uR,70.);}`;
const NOISE=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float knit(vec3 p,float kd){float u=kd>1.5?atan(p.z,p.x)*22.:(p.x+p.z*.9)*62.;float c=abs(fract(u/6.2831853)-.5)*2.;float v=p.y*88.+c*2.6;return (.35+.65*sin(clamp(1.-c,0.,1.)*1.5708))*(.62+.38*sin(v));}
vec3 stripe(vec3 c,vec3 p,float kd){if(kd<-.5)return c;float y=p.y+(kd>1.5?.55:.96);float s=smoothstep(.40,.48,sin(y*42.));return mix(c,vec3(.016,.045,.16),s*step(.50,y)*step(.35,min(c.r,c.b)));}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1)*.3+n3(p*4.3)*.15;}
vec3 tabby(vec3 c,vec3 p,float hd){if(c.b>.12||c.r<.5)return c;float w=fb(p*7.)*1.5;float s=hd>.5?(p.y>.62?sin(p.x*30.+w):sin(p.y*24.+w*2.)*smoothstep(.36,.5,abs(p.x))-.2*step(abs(p.x),.36)):sin(p.y*30.+w*2.2);return mix(c,vec3(.30,.075,.012),smoothstep(.3,.8,s)*.62)*(.82+.4*fb(p*vec3(30.,14.,30.)));}\n`;
/* 1つの材質で ぜんぶの 質感（プラスチック・木・金属・毛・ガラス・紙・布・インク・ろう・皮・葉） */
function pbr({inkOn,inst,head=0,sc=1}={}){const m=new T.MeshStandardMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.uR=ink.uR;s.uniforms.uH={value:head};s.uniforms.uS={value:sc};
 s.vertexShader='attribute float aT,aM;varying float vM;varying vec3 vOp,vWp;\n'+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz=color*mix(vec3(1.),instanceColor.xyz,aT);\n#endif').replace('#include <project_vertex>','#include <project_vertex>\nvM=aM;vOp=position;vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying float vM;varying vec3 vOp,vWp;uniform float uR,uH,uS;\nconst float RO[15]=float[15](.30,.72,.24,.95,.06,.9,.97,.12,.46,.40,.55,.46,.96,.42,.85);\n'+NOISE+s.fragmentShader
 .replace('#include <color_fragment>',`#include <color_fragment>
int id=int(vM+.5);vec3 q=vOp*uS;float hh=0.,bs=0.;
if(id==1){hh=fb(q*vec3(24.,2.2,24.));diffuseColor.rgb*=.62+.7*hh;bs=.010;}
else if(id==2){hh=n3(q*vec3(5.,110.,5.));bs=.0015;}
else if(id==3){diffuseColor.rgb*=.85;}
else if(id==5){hh=fb(q*46.);diffuseColor.rgb*=.93+.12*hh;bs=.004;}
else if(id==6){hh=.5+.25*sin(q.x*95.+q.z*95.)+.25*sin(q.y*110.);diffuseColor.rgb*=.62+.5*hh;bs=.010;}
else if(id==8){hh=fb(q*15.);diffuseColor.rgb*=.95+.08*hh;bs=.0015;}
else if(id==9){hh=fb(q*38.);bs=.007;}
else if(id==0){hh=fb(q*9.);diffuseColor.rgb*=.92+.14*hh;}
else if(id==11){hh=n3(q*60.);bs=.0006;}
else if(id==12){hh=knit(vOp,uH);diffuseColor.rgb=stripe(diffuseColor.rgb,vOp,uH)*(.42+.75*hh);bs=.016;}
else if(id==13){hh=n3(vec3(q.x*48.,q.y*5.,q.z*48.))*.6+n3(vec3(q.x*110.,q.y*9.,q.z*110.))*.4;diffuseColor.rgb*=.55+1.0*hh;bs=.007;}
else if(id==14){hh=.5+.25*sin((q.x+q.y)*190.)+.25*n3(q*70.);diffuseColor.rgb*=.7+.55*hh;bs=.004;}
else if(id==10){diffuseColor.rgb*=.7+.6*n3(q*20.);}`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=RO[id]+(id==0||id==2||id==8?(hh-.5)*.16:0.);')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=id==2?1.:0.;')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(bs>0.){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float fade=clamp(1.6-length(vViewPosition)*.07,0.,1.);float hx=dFdx(hh),hy=dFdy(hh);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*bs*fade/uS);}`)
 .replace('#include <emissivemap_fragment>','if(id==11){float nv=1.-saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*vec3(.30,.20,.17)+vec3(.34,.10,.07)*pow(nv,2.5)*.5;}').replace('#include <fog_fragment>',(inkOn?INK:''))};m.customProgramCacheKey=()=>'p'+!!inkOn+inst;return m}
const inky=m=>m;
const mChar=pbr(),mHead=pbr({head:-1}),mBody=pbr({head:2}),mScarf=pbr({head:-2}),mWorld=pbr({inkOn:1,sc:.45}),mInst=pbr({inst:1});
/* 毛なみ：うすい ころもを 何まいも かさねる */
const furU={value:1};
/* fluff：id=毛をはやす材質番号 / len=毛の長さ / n=かさねる枚数 / f=こまかさ */
function fluff({len,n,f,kd=null,inkOn,curl=.3}){const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1});m.onBeforeCompile=s=>{s.uniforms.uF=furU;s.uniforms.uR=ink.uR;
 s.vertexShader='attribute float aT;varying vec3 vOp,vWp;varying float vH;\n'+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz=color*mix(vec3(1.),instanceColor.xyz,aT);\n#endif').replace('#include <begin_vertex>',`#include <begin_vertex>
vH=(float(gl_InstanceID%${n})+1.)/${n}.;vOp=position;float ln=${len.toFixed(4)};${len===.20?'ln*=mix(1.,.22,smoothstep(.95,1.32,position.z)*step(position.y,2.3));':''}
transformed+=normal*vH*ln;transformed.y-=vH*vH*ln*${curl.toFixed(2)};`).replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 vOp,vWp;varying float vH;uniform float uF,uR;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 c=vOp*${f}.*uF,ci=floor(c);float rr=h3(ci);float dd=length(fract(c)-.5-(vec3(h3(ci+3.1),h3(ci+5.7),h3(ci+9.2))-.5)*.4);float kn=${kd===null?'1.':`knit(vOp,${kd.toFixed(1)})`};if(dd>.70*(1.-vH/(.30+.85*rr*kn)))discard;
${kd===null?'':`diffuseColor.rgb=stripe(diffuseColor.rgb,vOp,${kd.toFixed(1)});`}diffuseColor.rgb*=(.68+.46*vH)*(.9+.22*rr)*(.6+.4*kn);`)
 .replace('#include <emissivemap_fragment>','{float nv=1.-saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=diffuseColor.rgb*(.10+.45*nv*nv);}')
 .replace('#include <fog_fragment>',inkOn?INK:'')};m.customProgramCacheKey=()=>'fl'+[len,n,f,kd,inkOn];return m}
const FM={body:[12,{len:.026,n:9,f:150,kd:2}],armL:[12,{len:.026,n:9,f:150,kd:0}],armR:[12,{len:.026,n:9,f:150,kd:0}],scarf:[12,{len:.034,n:10,f:140,kd:-2}],head:[13,{len:.065,n:11,f:62}],boss:[3,{len:.20,n:20,f:26}],bossL:[3,{len:.17,n:14,f:28}],bossR:[3,{len:.17,n:14,f:28}]};
const furMats={};for(const k in FM)furMats[k]=fluff(FM[k][1]);
function furGeo(g,id){const M=g.attributes.aM,ix=[...g.index.array],o=[];for(let i=0;i<ix.length;i+=3)if(M.getX(ix[i])===id)o.push(ix[i],ix[i+1],ix[i+2]);const n=g.clone();n.setIndex(o);return n}
const furs=[];
function part(name,par){const g=GEO[name],m=new T.Mesh(g,({head:mHead,blink:mHead,body:mBody,scarf:mScarf})[name]||mChar);m.castShadow=m.receiveShadow=true;m.userData.n=name;m.position.set(...META[name][4]);
 if(furMats[name]){const f=new T.InstancedMesh(furGeo(g,FM[name][0]),furMats[name],FM[name][1].n);f.frustumCulled=false;f.receiveShadow=name!='head';const I=new T.Matrix4();for(let i=0;i<f.count;i++)f.setMatrixAt(i,I);m.add(f);m.userData.f=f;furs.push(f)}
 par?.add(m);return m}
const retint=(m,hex)=>{const g=tinted(GEO[m.userData.n],hex);if(m.geometry!==GEO[m.userData.n])m.geometry.dispose();m.geometry=g;if(m.userData.f){m.userData.f.geometry.dispose();m.userData.f.geometry=furGeo(g,FM[m.userData.n][0])}};

/* 主人公 */
const hero=new T.Group(),rig=new T.Group();hero.add(rig);scene.add(hero);
const H={};for(const n of['head','body','armL','armR','legL','legR'])H[n]=part(n,rig);
H.tail=new T.Object3D();H.blink=part('blink',H.head);H.blink.position.set(0,0,0);H.blink.visible=false;H.scarf=part('scarf',rig);H.weapon=part('weapon',H.armR);H.weapon.position.set(-.14,-.45,.08);
const attachUp=(m,p)=>{m.position.sub(p.position);p.add(m)};attachUp(H.scarf,H.body);attachUp(H.tail,H.body);
/* マフラーのしっぽ */
const RN=9,rib=new T.BufferGeometry(),ribP=new Float32Array(RN*6),ribPts=Array.from({length:RN},()=>new T.Vector3());rib.setAttribute('position',new T.BufferAttribute(ribP,3));{const ix=[];for(let i=0;i<RN-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}rib.setIndex(ix)}
const ribM=new T.Mesh(rib,new T.MeshStandardMaterial({color:'#22b8c8',roughness:.95,side:T.DoubleSide}));ribM.frustumCulled=false;ribM.castShadow=true;scene.add(ribM);
const buddy=part('buddy',scene);buddy.scale.setScalar(.01);buddy.visible=false;
const LV=[['#22b8c8','#ffd23a'],['#ff4f7b','#4fd1ff'],['#ffb400','#ff5a3c']];
function setLevel(n){retint(H.scarf,LV[n-1][0]);ribM.material.color.set(LV[n-1][0]);retint(H.weapon,LV[n-1][1]);H.weapon.scale.setScalar([1,1.18,1.4][n-1]);buddy.visible=n>1}

/* ボス */
const boss=new T.Group();scene.add(boss);boss.visible=false;const B={};
for(const n of['boss','bossL','bossR'])B[n]=part(n,boss);
B.hats=[1,2,3,4].map(i=>{const h=part('hat'+i,boss);h.position.set(0,i==3?2.35:2.5,-.05);return h});

/* 敵の大群 */
const N=96,mob=new T.InstancedMesh(tinted(GEO.mob,'#fff'),mInst,N);mob.receiveShadow=true;mob.castShadow=true;mob.frustumCulled=false;scene.add(mob);
const BRIGHT=['#ff8fb4','#ffd86b','#7fe3b4','#7cc8ff','#c39cff','#ffae7a'];
const MS=6,mobF=new T.InstancedMesh(furGeo(GEO.mob,3),fluff({len:.105,n:MS,f:44}),1);mobF.instanceMatrix=new T.InstancedBufferAttribute(mob.instanceMatrix.array,16,false,MS);mobF.count=N*MS;mobF.frustumCulled=false;scene.add(mobF);furs.push(mobF);
let inkCols=['#4a4590'];const mobs=Array.from({length:N},(_,i)=>({s:0,i,x:0,y:0,z:0,vx:0,vy:0,vz:0,ry:0,rx:0,rz:0,sx:0,t:0,ph:rnd(9),sz:1}));mob.setColorAt(0,C.set('#fff'));mobF.instanceColor=new T.InstancedBufferAttribute(mob.instanceColor.array,3,false,MS);
function spawn(m,far){const a=rnd(PI*2),r=far?rnd(8,12):rnd(3,10.5);m.s=1;m.t=-rnd(far?.5:.9);m.x=cos(a)*r;m.z=min(sin(a)*r*.85-.5,rnd(1,3.4));m.y=0;m.vx=m.vy=m.vz=0;m.rx=m.rz=0;m.sz=rnd(.86,1.16);m.sp=rnd(.55,1.2);m.keep=rnd(1.7,6.5);mob.setColorAt(m.i,C.set(inkCols[floor(rnd(inkCols.length))]));mob.instanceColor.needsUpdate=mobF.instanceColor.needsUpdate=true}
const D=new T.Object3D();
function stepMobs(dt,tm){const px=hero.position.x,pz=hero.position.z;
 for(const m of mobs){m.t+=dt;if(m.s===1){if(m.t<0){D.scale.setScalar(0)}else{
   const g=min(1,m.t/.35),dx=px-m.x,dz=pz-m.z,d=hypot(dx,dz)||1;let mv=0;
   if(d>m.keep*lerp(1,.62,danger)+.2){mv=m.sp;m.x+=dx/d*mv*dt;m.z+=dz/d*mv*dt}else if(d<1.45){m.x-=dx/d*dt*4;m.z-=dz/d*dt*4}
   if(boss.visible){const bx=m.x-boss.position.x,bz=m.z-boss.position.z,b=hypot(bx,bz);if(b<2.4){m.x+=bx/(b||1)*dt*5;m.z+=bz/(b||1)*dt*5}}
   for(const o of mobs)if(o!==m&&o.s===1){const ex=m.x-o.x,ez=m.z-o.z,q=ex*ex+ez*ez;if(q<.95&&q>1e-4){const k=(1-q/.95)*dt*2.2/Math.sqrt(q);m.x+=ex*k;m.z+=ez*k}}
   {const fx=m.x-px,fz=m.z-pz,ti=G.s=='title';if(fz>.3&&abs(fx)<(ti?6:2.3))m.x+=(fx<0?-1:1)*dt*(ti?9:3.2);const lim=ti?.6:pz+3.6;if(m.z>lim)m.z+=(lim-m.z)*min(1,dt*5)}
   const ho=abs(sin(tm*(5+m.sp)+m.ph)),ra=atan2(dx,dz);let e=ra-m.ry;e=atan2(sin(e),cos(e));m.ry+=e*min(1,dt*7);
   const sq=1+(ho-.5)*.16;D.position.set(m.x,ho*(mv?.24:.12),m.z);D.rotation.set(0,m.ry,sin(tm*4+m.ph)*.07);D.scale.set(m.sz*g/Math.sqrt(sq),m.sz*g*sq*(g<1?1+.5*sin(g*PI):1),m.sz*g/Math.sqrt(sq))}}
  else if(m.s===2){m.vy-=17*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.z+=m.vz*dt;m.rx+=m.wx*dt;m.rz+=m.wz*dt;
   if(m.y<0&&m.vy<0){puff(m.x,.3,m.z,m.c,3);m.s=0;m.t=-rnd(.05,.4)}D.position.set(m.x,m.y+.4,m.z);D.rotation.set(m.rx,m.ry,m.rz);const k=m.sz*(1+.0*m.t);D.scale.setScalar(k)}
  else{D.scale.setScalar(0);if(m.t>0&&spawning)spawn(m,true)}
  D.updateMatrix();mob.setMatrixAt(m.i,D.matrix)}mob.instanceMatrix.needsUpdate=mobF.instanceMatrix.needsUpdate=true}
let spawning=true,danger=0;
function blast(n,x,z,pw=1,all){const L=mobs.filter(m=>m.s===1&&(all||m.t>-.3)).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z)).slice(0,n);
 for(const m of L){const dx=m.x-x,dz=m.z-z,d=hypot(dx,dz)||1,p=rnd(4,9)*pw;m.s=2;m.t=0;m.y=.1;m.vx=dx/d*p+rnd(-1,1);m.vz=dz/d*p*.8-rnd(1.5);m.vy=rnd(6,12)*(.8+pw*.25);m.wx=rnd(-14,14);m.wz=rnd(-14,14);m.c=BRIGHT[floor(rnd(6))];mob.setColorAt(m.i,C.set(m.c));puff(m.x,.6,m.z,m.c,all?3:5)}
 mob.instanceColor.needsUpdate=mobF.instanceColor.needsUpdate=true}

/* えのぐの つぶ */
const PN=900,pg=new T.BufferGeometry(),pp=new Float32Array(PN*3),pc=new Float32Array(PN*3),ps=new Float32Array(PN),pk=new Float32Array(PN),pd=Array.from({length:PN},()=>({l:0,m:1,vx:0,vy:0,vz:0,g:9,s:0}));let pi=0;
pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('c',new T.BufferAttribute(pc,3));pg.setAttribute('s',new T.BufferAttribute(ps,1));pg.setAttribute('k',new T.BufferAttribute(pk,1));
const pmat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800}},vertexShader:'attribute vec3 c;attribute float s,k;varying vec3 v;varying float w;uniform float h;void main(){v=c;w=k;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=s*h/-p.z;}',fragmentShader:'varying vec3 v;varying float w;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=atan(p.y,p.x);float e=w>1.5?.5+.5*cos(a*5.):w>.5?.34+.5*pow(abs(cos(a*2.)),6.):.92;if(r>e)discard;gl_FragColor=vec4(v+(w>.5?.0:smoothstep(.5,.2,length(p-vec2(-.3,-.35)))*.45),1.);gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(2.2))*(w>.5?1.7:1.);}'});
const pts=new T.Points(pg,pmat);pts.frustumCulled=false;scene.add(pts);
function pt(x,y,z,vx,vy,vz,hex,s,l,k=0,g=9){const i=pi=(pi+1)%PN,d=pd[i];pp.set([x,y,z],i*3);C.set(hex);pc.set([C.r**.4545,C.g**.4545,C.b**.4545],i*3);pk[i]=k;Object.assign(d,{vx,vy,vz,s,l,m:l,g})}
const puff=(x,y,z,c,n)=>{for(let i=0;i<n;i++)pt(x,y,z,rnd(-3.5,3.5),rnd(1,7),rnd(-3.5,3.5),c,rnd(.12,.36),rnd(.35,.8))};
function stepPts(dt){for(let i=0;i<PN;i++){const d=pd[i];if(d.l<=0){ps[i]=0;continue}d.l-=dt;d.vy-=d.g*dt;pp[i*3]+=d.vx*dt;pp[i*3+1]+=d.vy*dt;pp[i*3+2]+=d.vz*dt;if(pp[i*3+1]<.05&&d.g>3){pp[i*3+1]=.05;d.vx=d.vz=d.vy=0}ps[i]=d.s*min(1,d.l/d.m*2.2)}for(const a of['position','c','s','k'])pg.attributes[a].needsUpdate=true}

/* えんぴつの きせき */
const arcG=new T.RingGeometry(.52,1,72,3);{const u=arcG.attributes.uv,p=arcG.attributes.position;for(let i=0;i<u.count;i++){const x=p.getX(i),y=p.getY(i);u.setXY(i,(floor(i%73))/72,(hypot(x,y)-.52)/.48)}arcG.rotateX(-PI/2)}
const arcs=Array.from({length:7},()=>{const m=new T.Mesh(arcG,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{p:{value:0},c:{value:new T.Color()},f:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float p,f;uniform vec3 c;void main(){float d=p*1.45-u.x;float a=step(0.,d)*smoothstep(.75,0.,d);float w=smoothstep(1.-a,1.,u.y+.02)+0.;float s=smoothstep(1.-a*.98,1.-a*.98+.06,u.y);float core=smoothstep(.45,.85,(u.y-(1.-a))/max(a,.01));float str=.75+.25*sin(u.y*42.);gl_FragColor=vec4(pow(mix(c,vec3(1.),core*str),vec3(2.2))*(1.+.55*core),s*f*step(.01,a));}'}));m.visible=false;m.frustumCulled=false;m.renderOrder=3;scene.add(m);return{m,t:0,d:1}});
function arc(x,y,z,r,hex,d,rot=[0,0,0],delay=0){const a=arcs.find(a=>!a.m.visible&&!a.w)||arcs[0];a.w=1;a.t=-delay;a.d=d;a.m.position.set(x,y,z);a.m.rotation.set(...rot);a.m.scale.set(r,1,r);a.r=r;C.set(hex);a.m.material.uniforms.c.value.setRGB(C.r**.45,C.g**.45,C.b**.45)}
function stepArcs(dt){for(const a of arcs){if(!a.w)continue;a.t+=dt;const k=a.t/a.d;if(k>=1){a.w=0;a.m.visible=false;continue}a.m.visible=k>=0;const u=a.m.material.uniforms;u.p.value=ease(cl(k*1.35))*1.25;u.f.value=1-cl((k-.6)/.4);const s=a.r*(1+.16*k);a.m.scale.set(s,1,s)}}
/* ひろがる わ */
const wave=new T.Mesh(new T.RingGeometry(.86,1,64).rotateX(-PI/2),new T.MeshBasicMaterial({color:'#fff',transparent:true,depthWrite:false,fog:false}));wave.visible=false;scene.add(wave);let wT=9,wR=8;
const shock=(x,z,r,c='#fff')=>{wave.position.set(x,.07,z);wave.material.color.set(c);wT=0;wR=r;wave.visible=true};

/* ===== ステージ ===== */
const ST=[
 {n:'ノートの はら',sky:['#2f9fea','#c9f0ff'],g:'#9fdc7c',g2:'#8bd06a',line:'#ffffff66',fog:'#c9f0ff',sun:'#fff6dd',sI:2.3,hi:['#e6f4ff','#a5d98a',1.35],ink:['#8d86e0', '#7d9cec', '#b18be6'],bc:'#b58cff',boss:'おうさま スミモン',ult:'はなまる スラッシュ！',sl:'#ff3d63',stamp:'はなまる',key:0,m:'flower'},
 {n:'えのぐ ビーチ',sky:['#14a5c9','#ffeec2'],g:'#ffdf9a',g2:'#ffd383',line:'#ffffff70',fog:'#fff0cc',sun:'#fff0cf',sI:2.4,hi:['#d9fbff','#ffd9a0',1.35],ink:['#6fa6e0', '#69bcd2', '#8f92e6'],bc:'#ff9cc4',boss:'えかき スミモン',ult:'にじいろ ウェーブ！',sl:'#12a4e0',stamp:'にじ',key:5,m:'drop'},
 {n:'ゆうやけ こうさく村',sky:['#7b3fa8','#ffb06a'],g:'#f0925c',g2:'#e98450',line:'#ffe6b366',fog:'#ffb77c',sun:'#ffd29a',sI:2.4,hi:['#ffc7b0','#c06a6a',1.4],ink:['#a884d6', '#c086c8', '#8d8ae0'],bc:'#ffb27a',boss:'はさみ スミモン',ult:'ゆうやけ トルネード！',sl:'#ffcf2e',stamp:'ゆうひ',key:-3,m:'sun'},
 {n:'ほしぞら としょかん',sky:['#150f45','#5b47b8'],g:'#4a43a0',g2:'#423b94',line:'#aeb4ff44',fog:'#5145ab',sun:'#cfd6ff',sI:2.1,hi:['#a9b0ff','#6a55c0',1.9],ink:['#7c78dc', '#9a7fe2', '#6f92e4'],bc:'#9d8bff',boss:'まおう スミモン',ult:'ぎんが ひっさつ けん！',sl:'#ffe95c',stamp:'ほし',key:2,m:'star'}];
const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{map:{value:null},uR:ink.uR,t:{value:0},g:{value:1}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform sampler2D map;uniform float uR,g;void main(){vec3 n=normalize(v);vec2 u=vec2(atan(n.z,n.x)/6.2831853+.5,asin(n.y)/3.14159265+.5);vec3 c=textureLod(map,u,0.).rgb*g;c=mix(c,vec3(1.,.93,.92),.05+.08*exp(-abs(n.y)*7.));float l=sqrt(dot(c,vec3(.3,.59,.11)));float k=1.-smoothstep(12.,42.,uR);c=mix(c,mix(vec3(.16,.14,.24),vec3(.80,.77,.90),l),k);gl_FragColor=vec4(c,1.);}'});
const pm=new T.PMREMGenerator(R),BG=[0,1,2,3].map(k=>{const o={ok:false};new T.TextureLoader().load(`./bg${k}.jpg`,t=>{t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;o.t=t;if(k==stage)useBG(k)});new T.TextureLoader().load(`./ground${k}.jpg`,t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=8;o.g=t;if(k==stage)useBG(k)});return o});
function useBG(k){const o=BG[k];if(o.t){if(!o.e)o.e=pm.fromEquirectangular(o.t).texture;skyM.uniforms.map.value=o.t;scene.environment=o.e}if(o.g)gU.tD.value=o.g}
const sky=new T.Mesh(new T.SphereGeometry(110,32,20),skyM);scene.add(sky);
const gT=document.createElement('canvas');gT.width=gT.height=2048;const gTex=new T.CanvasTexture(gT);gTex.colorSpace=T.SRGBColorSpace;gTex.anisotropy=8;
const gU={tD:{value:null},wet:{value:.95},sg:{value:new T.Vector3(1,1,1)},gt:{value:new T.Color()}},gMat=new T.MeshStandardMaterial({map:gTex,transparent:true});gMat.onBeforeCompile=s=>{Object.assign(s.uniforms,gU,{uR:ink.uR});s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
 s.fragmentShader='varying vec3 vWp;uniform float uR,wet;uniform vec3 sg,gt;uniform sampler2D tD;\n'+NOISE+s.fragmentShader.replace('#include <map_fragment>',`vec2 u=vWp.xz/7.;vec3 dt=mix(texture2D(tD,u).rgb,texture2D(tD,u.yx*.61+.37).rgb,smoothstep(.35,.65,fb(vec3(vWp.xz*.16,1.))));float hh=dot(dt,vec3(.4));dt*=sg*(.72+.56*fb(vec3(vWp.xz*.09,7.)));
dt=mix(dt,gt*(.62+1.5*hh),.52);
vec4 dc=texture2D(map,vWp.xz/52.*vec2(1.,-1.)+.5);float inb=step(max(abs(vWp.x),abs(vWp.z)),25.9);float cr=smoothstep(.12,.5,dc.a*(.45+1.1*fb(vec3(vWp.xz*9.,2.)))+(sqrt(hh)-.5)*.35);diffuseColor.rgb=mix(dt,dc.rgb,cr*inb*.9);diffuseColor.a=1.-smoothstep(24.,40.,length(vWp.xz));`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=wet;')
 .replace('#include <normal_fragment_maps>',`{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float h2=sqrt(hh);float hx=dFdx(h2),hy=dFdy(h2);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float q=dot(dx,r1);normal=normalize(abs(q)*normal-sign(q)*(hx*r1+hy*r2)*.10*step(.6,wet)*clamp(1.5-length(vViewPosition)*.06,0.,1.));}`)
 .replace('#include <fog_fragment>',INK)};
const ground=new T.Mesh(new T.CircleGeometry(42,72).rotateX(-PI/2),gMat);ground.receiveShadow=true;ground.renderOrder=-1;scene.add(ground);
/* 草・落ち葉 */
const blade=(()=>{const v=[],c=[],ix=[];for(let i=0;i<9;i++){const a=rnd(6.3),x=rnd(-.16,.16),z=rnd(-.16,.16),h=rnd(.22,.5),b=rnd(6.3),l=h*rnd(.15,.5),dx=cos(b),dz=sin(b),w=.013,o=v.length/3;v.push(x-dz*w,0,z+dx*w,x+dz*w,0,z-dx*w,x+dx*l*.4+dz*w*.7,h*.6,z+dz*l*.4-dx*w*.7,x+dx*l*.4-dz*w*.7,h*.6,z+dz*l*.4+dx*w*.7,x+dx*l,h,z+dz*l);c.push(.25,.25,.25,.25,.25,.25,.8,.8,.8,.8,.8,.8,1.2,1.2,1);ix.push(o,o+1,o+2,o,o+2,o+3,o+3,o+2,o+4)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('normal',new T.Float32BufferAttribute(v.map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);return g})();
const leafG=new T.BufferGeometry();{const p=[0,0,-.13,.055,.012,-.04,.05,.02,.05,0,.004,.13,-.05,.02,.05,-.055,.012,-.04];leafG.setAttribute('position',new T.Float32BufferAttribute(p,3));leafG.setAttribute('color',new T.Float32BufferAttribute(p.map(()=>1),3));leafG.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));leafG.setIndex([0,5,1,1,5,4,1,4,2,2,4,3])}
const tU={value:0},mVeg=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.6});mVeg.onBeforeCompile=s=>{s.uniforms.uR=ink.uR;s.uniforms.tt=tU;s.vertexShader='varying vec3 vWp;uniform float tt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(tt*1.8+instanceMatrix[3].x*.7+instanceMatrix[3].z*.5)*position.y*position.y*.35;').replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='varying vec3 vWp;uniform float uR;\n'+s.fragmentShader.replace('#include <fog_fragment>',INK)};
const POM=new T.SphereGeometry(1,22,16);{const n=POM.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.fill(.62+.38*cl((POM.attributes.position.getY(i)+.9)/1.3),i*3,i*3+3);POM.setAttribute('color',new T.BufferAttribute(c,3));POM.setAttribute('aT',new T.BufferAttribute(new Float32Array(n).fill(1),1))}
const PS=14,PNn=34,pomA=new Float32Array(PNn*16),pomC=new Float32Array(PNn*3),pom=new T.InstancedMesh(POM,fluff({len:.30,n:PS,f:17,inkOn:1}),1);pom.instanceMatrix=new T.InstancedBufferAttribute(pomA,16,false,PS);pom.instanceColor=new T.InstancedBufferAttribute(pomC,3,false,PS);pom.count=PNn*PS;pom.frustumCulled=false;scene.add(pom);
const PC=[['#a8e87c','#ffb3cf','#fff1a8','#c9f29a'],['#ffd9a0','#9fe6e6','#ffb9c8','#fff3d0'],['#ffb08a','#ffd27a','#ff9fae','#ffe6c0'],['#cdb4ff','#ffc6e6','#a9d4ff','#fff0b8']];
let veg;function plant(k){{const o=new T.Object3D();for(let i=0;i<PNn;i++){const cl3=floor(i/2)/(PNn/2),a=-1.55+cl3*3.1+(i%2)*.09,r=11.9+(i*37%10)*.42+(i%2)*.7,x=sin(a)*r,s=(i%2?.55:.95)*(.75+(i*53%10)*.055);o.position.set(abs(x)<4.6?(x<0?-5.4:5.4)-x*.2:x,s*.72,-cos(a)*r);o.scale.set(s*1.08,s,s*1.08);o.rotation.y=i;o.updateMatrix();o.matrix.toArray(pomA,i*16);C.set(PC[k][i*7%4]).toArray(pomC,i*3)}pom.instanceMatrix.needsUpdate=pom.instanceColor.needsUpdate=true}
 if(veg){scene.remove(veg);veg.dispose();veg=null}if(k!=0&&k!=2)return;const n=k?3400:6500;veg=new T.InstancedMesh(k?leafG:blade,mVeg,n);veg.frustumCulled=false;veg.receiveShadow=true;const o=new T.Object3D(),cs=k?['#ff9a6a','#ffc56a','#ffdf9a','#ff8a80','#ffb48a']:['#8fcf4a','#b4e06a','#79bf46','#d3ec8a'];
 for(let i=0;i<n;i++){const a=rnd(PI*2),r=k?Math.sqrt(rnd(4,700)):Math.sqrt(rnd(76,740));o.position.set(cos(a)*r,k?.015:0,sin(a)*r);o.rotation.set(k?rnd(-.3,.3):0,rnd(6.3),k?rnd(-.3,.3):0);o.scale.setScalar(rnd(.7,1.35)*(k?1.25:min(1.25,.55+(r-8.5)*.12)));o.updateMatrix();veg.setMatrixAt(i,o.matrix);veg.setColorAt(i,C.set(cs[floor(rnd(cs.length))]))}scene.add(veg)}
function drawGround(s){const c=gT.getContext('2d'),W=2048,u=W/52;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,W);let sd=7;const r=()=>(sd=sd*16807%2147483647)/2147483647;
 c.translate(W/2,W/2);c.lineCap=c.lineJoin='round';
 const cray=(w,col,f)=>{c.strokeStyle=col;for(let k=0;k<3;k++){c.globalAlpha=.55;c.lineWidth=w*(1-.18*k);c.save();c.translate(r()*5-2,r()*5-2);c.beginPath();f();c.stroke();c.restore()}c.globalAlpha=1};
 const RD=s.sl;
 // 大きな はなまる
 cray(17,RD,()=>{for(let a=0;a<PI*6.1;a+=.08){const q=.5*u+a*.2*u;c.lineTo(cos(a)*q,sin(a)*q)}});
 cray(17,RD,()=>{for(let a=0;a<=PI*2+.05;a+=.04){const q=(5.15+.85*abs(sin(a*4)))*u;c.lineTo(cos(a)*q,sin(a)*q)}c.closePath()});
 cray(8,'#ffffff',()=>{c.arc(0,0,7.4*u,0,7)});
 // まわりに ちいさな しるし
 for(let i=0;i<16;i++){c.save();c.rotate(i*PI/8);c.translate(0,-8.6*u);c.fillStyle=BRIGHT[i%6];c.globalAlpha=.85;c.beginPath();
  if(s.m=='flower'){for(let k=0;k<5;k++){const a=k*PI*.4;c.moveTo(cos(a)*20,sin(a)*20);c.arc(cos(a)*20,sin(a)*20,14,0,7)}}
  else if(s.m=='drop'){c.moveTo(0,-32);c.bezierCurveTo(34,12,16,30,0,30);c.bezierCurveTo(-16,30,-34,12,0,-32)}
  else{const n=s.m=='sun'?16:10;for(let k=0;k<n;k++){const a=k*PI*2/n,q=k%2?15:33;c.lineTo(sin(a)*q,-cos(a)*q)}}
  c.fill();c.restore()}
 // 九九の らくがき
 c.font='700 78px "Mochiy Pop One",sans-serif';c.textAlign='center';c.fillStyle='#ffffff';c.globalAlpha=.75;['2×3','7×8','4×6','9×9','3×5','6×7'].forEach((t,i)=>{c.save();c.rotate(i*PI/3+.5);c.fillText(t,0,-12.5*u);c.restore()});gTex.needsUpdate=true}
let world;const WH=new T.Color('#fff4ea');
function merge(L){let nv=0,ni=0;for(const o of L){nv+=o.g.attributes.position.count;ni+=o.g.index.count}const p=new Float32Array(nv*3),n=new Float32Array(nv*3),c=new Float32Array(nv*3),mt=new Float32Array(nv),ix=new Uint32Array(ni);let a=0,b=0;const v=new T.Vector3(),q=new T.Matrix3();
 for(const{g,m,h}of L){q.getNormalMatrix(m);C.set(h).lerp(WH,.10);const P=g.attributes.position,Q=g.attributes.normal,K=g.attributes.color,t=g.attributes.aT;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m).toArray(p,(a+i)*3);v.fromBufferAttribute(Q,i).applyMatrix3(q).normalize().toArray(n,(a+i)*3);mt[a+i]=g.attributes.aM.getX(i);const z=t.getX(i);c[(a+i)*3]=K.getX(i)*(z?C.r:1);c[(a+i)*3+1]=K.getY(i)*(z?C.g:1);c[(a+i)*3+2]=K.getZ(i)*(z?C.b:1)}for(let i=0;i<g.index.count;i++)ix[b+i]=g.index.getX(i)+a;a+=P.count;b+=g.index.count}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aM',new T.BufferAttribute(mt,1));g.setAttribute('aT',new T.BufferAttribute(new Float32Array(nv),1));g.setIndex(new T.BufferAttribute(ix,1));return g}
function scenery(k){let sd=11+k*97;const r=(a=1,b)=>{sd=sd*16807%2147483647;const x=sd/2147483647;return b===undefined?x*a:a+x*(b-a)},L=[],E=new T.Euler(),Q=new T.Quaternion(),BR=BRIGHT;
 const put=(n,x,z,s=1,h='#fff',ry=0,y=0,rx=0,rz=0)=>{const sc=Array.isArray(s)?s:[s,s,s];L.push({g:GEO[n],h,m:new T.Matrix4().compose(new T.Vector3(x,y,z),Q.setFromEuler(E.set(rx,ry,rz,'YXZ')).clone(),new T.Vector3(...sc))})};
 const ring=(n,cnt,r0,r1,f,a0=-1.75,a1=1.75)=>{for(let i=0;i<cnt;i++){const a=lerp(a0,a1,(i+r(.1,.9))/cnt),q=r(r0,r1);f(sin(a)*q,-cos(a)*q,-a,i)}};
 const pick=a=>a[floor(r(a.length))];
 const gate=(c1,c2,c3)=>{put('pencil',-3.6,-12.6,1.05,c1,0);put('pencil',3.6,-12.6,1.05,c2,0);put('ruler',0,-12.6,[2.5,1.5,1.6],c3,0,3.5);put('star',0,-12.35,1.05,'#ffd23a',0,4.5)};
 if(k==0){gate('#ff5b7f','#3aa7ff','#ffd23a');
  ring('pencil',11,16,25,(x,z,a)=>abs(x)>5&&put('pencil',x,z,r(.8,1.55),pick(BR),r(6),0,r(-.05,.05),r(-.06,.06)));ring('crayon',11,14.5,19,(x,z)=>abs(x)>5&&put('crayon',x,z,r(.8,1.15),pick(BR),0));ring('flower',46,11.8,20,(x,z,a)=>put('flower',x,z,r(.7,1.3),pick(['#ff8fb0','#ffffff','#ffb13a','#b58bff']),r(-.5,.5)));ring('eraser',6,13,17,(x,z,a)=>abs(x)>5&&put('eraser',x,z,r(.8,1.2),pick(['#3a7bff','#35c98b','#ff5b7f']),r(6)))}
 if(k==1){gate('#12b5d6','#ff8a3a','#ff6f91');
  ring('brush',11,15,24,(x,z)=>abs(x)>5&&put('brush',x,z,r(.85,1.4),pick(BR),r(6),0,r(-.14,.14),r(-.14,.14)));ring('tube',10,14,19,(x,z,a)=>abs(x)>5&&put('tube',x,z,r(.8,1.25),pick(BR),a+r(-.5,.5),0,0,r(-.08,.08)));ring('bucket',14,12.6,17,(x,z)=>abs(x)>4.4&&put('bucket',x,z,r(.7,1.1),pick(BR),r(6)));ring('star',16,11.6,15,(x,z)=>put('star',x,z,r(.4,.7),pick(['#ff8a3a','#ff6f91']),r(6),.12,-1.5))}
 if(k==2){gate('#ff5b3a','#ffb13a','#fff1d8');
  ring('pencil',9,15,24,(x,z)=>abs(x)>5&&put('pencil',x,z,r(.8,1.3),pick(['#c23a22','#e08a1e','#7a2f4a','#e6c04a','#2f7d68']),r(6),0,r(-.08,.08),r(-.08,.08)));ring('ruler',9,14.2,14.8,(x,z,a)=>abs(x)>4.6&&put('ruler',x,z,1,pick(['#ffd23a','#8fe0d0','#ff9aa9']),a));ring('eraser',5,13,15,(x,z)=>abs(x)>5&&put('eraser',x,z,.9,'#ff7a2e',r(6)));ring('lamp',6,12.6,14,(x,z,a)=>abs(x)>4.6&&put('lamp',x,z,1,'#ff8a3a',a))}
 if(k==3){gate('#ffe95c','#ff6f91','#8b7bff');ring('book',15,16.5,24,(x,z)=>{const n=floor(r(3,8));let y=0;for(let i=0;i<n;i++){const s=r(1.1,1.5);put('book',x+r(-.2,.2),z+r(-.2,.2),s,pick(['#ff5b7f','#3aa7ff','#ffb13a','#35c98b','#a96bff','#f2efff']),r(-.5,.5)+(i%2?PI:0),y);y+=.6*s}});
  ring('lamp',10,12.6,15,(x,z,a)=>abs(x)>4.4&&put('lamp',x,z,r(1,1.3),pick(['#ffd23a','#ff8fb0','#7fd6ff']),a));ring('book',12,12,15,(x,z)=>abs(x)>4.4&&put('book',x,z,.8,pick(BR),r(6)))}
 // 手前がわにも すこし（上からの カメラ用）
 for(let i=0;i<14;i++){const a=PI+lerp(-1.3,1.3,i/13),q=r(20,30);put(['crayon','tube','eraser','book'][k],sin(a)*q,-cos(a)*q,1.3,pick(BR),r(6))}
 return merge(L)}
const sky2=new T.Group();scene.add(sky2);
let stage=0;
function setStage(k){stage=k;const s=ST[k];if(world){scene.remove(world);world.geometry.dispose()}world=new T.Mesh(scenery(k),mWorld);world.castShadow=world.receiveShadow=true;scene.add(world);
 useBG(k);plant(k);const L=[[3.4,1.5,1.35,.95,[1.5,1.6,1.3]],[2.9,1.15,1.2,.95,[.95,.80,.62]],[3.4,2.0,1.45,.95,[1.6,1.7,1.8]],[2.4,2.6,1.9,.6,[1.6,1.5,1.5]]][k];sun.intensity=L[0];scene.environmentIntensity=L[1];skyM.uniforms.g.value=L[2];gU.wet.value=L[3];gU.gt.value.set(['#a9e06c','#ffdca0','#ffb27c','#d0b0f0'][k]);gU.sg.value.set(...[].concat(L[4],L[4],L[4]).slice(0,3));sun.color.set(['#fff1d8','#fff0d6','#ffb878','#ffe6c8'][k]);hemi.intensity=[.7,.6,1.0,1.5][k];
 drawGround(s);inkCols=s.ink;key=s.key;
 for(const m of sky2.children)m.geometry.dispose();sky2.clear();
 retint(B.boss,s.bc);retint(B.bossL,s.bc);retint(B.bossR,s.bc);B.hats.forEach((h,i)=>h.visible=i==k);
 boss.visible=false;for(const m of mobs)spawn(m)}


/* ===== しあげ（光のにじみ・色づけ） ===== */
const hf={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false},rtA=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4}),rtB=new T.WebGLRenderTarget(4,4,hf),rtC=new T.WebGLRenderTarget(4,4,hf),rtD=new T.WebGLRenderTarget(4,4,hf),rtE=new T.WebGLRenderTarget(4,4,hf);
const fsQ=new T.Mesh(new T.PlaneGeometry(2,2)),fsS=new T.Scene(),fsC=new T.OrthographicCamera(-1,1,1,-1,0,1);fsQ.frustumCulled=false;fsS.add(fsQ);
const fs=(f,u)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:u,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f});
const mBr=fs('uniform sampler2D a;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=min(texture2D(a,u+vec2(i,j)*p*1.4).rgb,vec3(8.));c/=9.;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,2.4,l),1.);}',{a:{value:null},p:{value:new T.Vector2}});
const mBl=fs('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,u).rgb*.196;c+=(texture2D(a,u+d*1.41).rgb+texture2D(a,u-d*1.41).rgb)*.297;c+=(texture2D(a,u+d*3.29).rgb+texture2D(a,u-d*3.29).rgb)*.094;c+=(texture2D(a,u+d*5.2).rgb+texture2D(a,u-d*5.2).rgb)*.011;gl_FragColor=vec4(c,1.);}',{a:{value:null},d:{value:new T.Vector2}});
const mFin=fs('uniform sampler2D a,b,b2;uniform float t;void main(){vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*.4+texture2D(b2,u).rgb*.32;vec2 q=u-.5;c*=1.-dot(q,q)*.16;c=1.-exp(-c*1.22);float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,1.24),0.);c=pow(c,vec3(.4545));c=mix(c,c*c*(3.-2.*c),.22);c+=(fract(sin(dot(u*917.+t,vec2(12.9,78.2)))*43758.5)-.5)*.008;gl_FragColor=vec4(c,1.);}',{a:{value:rtA.texture},b:{value:rtC.texture},b2:{value:rtE.texture},t:{value:0}});
function sizeRT(){const w=floor(W*dpr),h=floor(HH*dpr);rtA.setSize(w,h);for(const q of[rtB,rtC])q.setSize(w>>2,h>>2);for(const q of[rtD,rtE])q.setSize(w>>4,h>>4)}
function pass(m,rt){fsQ.material=m;R.setRenderTarget(rt);R.render(fsS,fsC)}
function draw(){furU.value=cm.d<7.5?1:.62;R.setRenderTarget(rtA);R.render(scene,cam);const w=rtB.width,h=rtB.height;mBr.uniforms.a.value=rtA.texture;mBr.uniforms.p.value.set(1/w/2,1/h/2);pass(mBr,rtB);const bl=(s,d,x,y)=>{mBl.uniforms.a.value=s.texture;mBl.uniforms.d.value.set(x,y);pass(mBl,d)};bl(rtB,rtC,1/w,0);bl(rtC,rtB,0,1/h);bl(rtB,rtC,1.6/w,0);bl(rtC,rtD,2/rtD.width*.5,0);bl(rtD,rtE,0,1/rtD.height);bl(rtE,rtD,2/rtD.width,0);bl(rtD,rtE,0,2/rtD.height);mFin.uniforms.t.value=time%7;pass(mFin,null)}

/* ===== うごき ===== */
let time=0,slow=1,slowT=0,shake=0,Q0=[];const after=(t,f)=>Q0.push({t:time+t,f});
const A={k:'idle',t:0,d:1,x0:0,z0:0,x1:0,z1:0,yaw:0,ty:0},pose={};
const J=(o,ax,v,dt,sp=16)=>o.rotation[ax]=lerp(o.rotation[ax],v,min(1,dt*sp));
function act(k,d,x1,z1){A.k=k;A.t=0;A.d=d;A.x0=hero.position.x;A.z0=hero.position.z;A.x1=x1??A.x0;A.z1=z1??A.z0}
function stepHero(dt){const p=hero.position;A.t+=dt;const u=cl(A.t/A.d),k=A.k;let y=0,arx=-.35,arz=-.35,alx=-.35,alz=.4,ll=0,lr=0,bx=.05,hx=0,wx=.25,wz=.15,spin=0,sp=16;const br=sin(time*3.2);
 if(k=='idle'){arx=-.55+br*.05;arz=-.5;wx=.45;wz=.75;alx=-.4-br*.05;y=abs(br)*.02;hx=br*.03;H.head.rotation.z=lerp(H.head.rotation.z,sin(time*1.1)*.06,.1)}
 if(k=='run'){const e=u<.5?2*u*u:1-2*(1-u)**2;p.x=lerp(A.x0,A.x1,e);p.z=lerp(A.z0,A.z1,e);const c=sin(A.t*17);ll=c*1.05;lr=-c*1.05;alx=c*.8;arx=-1.0;wx=1.1;bx=.28;y=abs(c)*.09;A.ty=atan2(A.x1-A.x0,A.z1-A.z0);if(u>=1){act('idle',9);face()}}
 if(k=='spin'){spin=ease(u)*PI*4;arx=-1.5;arz=-.9;alx=-1.4;alz=1;wx=1.55;wz=.2;bx=.1;y=sin(u*PI)*.7;ll=.5;lr=-.4;sp=40}
 if(k=='dash'){const e=u<.22?0:ease((u-.22)/.78);p.x=lerp(A.x0,A.x1,e);p.z=lerp(A.z0,A.z1,e);A.ty=A.yaw=atan2(A.x1-A.x0,A.z1-A.z0);arx=u<.22?.9:-1.7;wx=1.3;bx=.55;ll=1;lr=-.9;alx=1;y=.12;sp=40}
 if(k=='slam'){const e=cl(u/.62);p.x=lerp(A.x0,A.x1,e);p.z=lerp(A.z0,A.z1,e);y=sin(e*PI)*3.1;arx=u<.45?-3:-1.1;alx=u<.45?-2.9:-1.1;wx=u<.45?-.5:1.35;bx=u<.45?-.25:.5;ll=u<.62?.8:.4;lr=u<.62?-.3:-.5;sp=34}
 if(k=='hurt'){bx=-.6;y=sin(u*PI)*.8;arx=-2.4;alx=-2.4;alz=1;ll=-.7;lr=-.5;spin=0;p.z+=dt*1.2*(1-u);if(u>=1)act('idle',9)}
 if(k=='win'){const h=abs(sin(A.t*6));y=h*.45;arx=-2.7;alx=-2.8;alz=.5;arz=-.45;wx=2.75;hx=-.12}
 if(k=='aim'){arx=-1.45;wx=.25;wz=.95;alx=-.7;alz=.7;bx=.1;ll=.35;lr=-.35;hx=.06;y=.0;arz=-.55}
 if((k=='spin'||k=='dash'||k=='slam')&&u>=1){act('idle',9);face()}
 p.y=y;let e=A.ty-A.yaw;e=atan2(sin(e),cos(e));A.yaw+=e*min(1,dt*10);rig.rotation.y=A.yaw+spin;
 J(H.armR,'x',arx,dt,sp);J(H.armR,'z',arz,dt,sp);J(H.armL,'x',alx,dt,sp);J(H.armL,'z',alz,dt,sp);J(H.legL,'x',ll,dt,sp);J(H.legR,'x',lr,dt,sp);J(H.body,'x',bx,dt);J(H.head,'x',hx+bx*.25,dt);J(H.weapon,'x',wx,dt,sp);J(H.weapon,'z',wz,dt,sp);
 {const b=time%3.4;H.blink.visible=b<.13||(b>.26&&b<.36&&floor(time/3.4)%3==0)}
 H.tail.rotation.z=sin(time*4)*.35;H.tail.rotation.x=cos(time*3)*.1;
 // head follows body tilt
 H.head.position.set(0,1.12-abs(bx)*.05,sin(H.body.rotation.x)*.55);
 // scarf
 const v=new T.Vector3(.12,.03,-.32);H.scarf.updateWorldMatrix(true,false);H.scarf.localToWorld(v);ribPts[0].copy(v);const bk=new T.Vector3(-sin(rig.rotation.y),0,-cos(rig.rotation.y)),sd=new T.Vector3(cos(rig.rotation.y),0,-sin(rig.rotation.y));
 for(let i=1;i<RN;i++){const q=ribPts[i],pr=ribPts[i-1];q.addScaledVector(bk,dt*2.4);q.x+=dt*1.2;q.y+=dt*(sin(time*7-i*.9)*1.5-.75);const dd=q.clone().sub(pr),l=dd.length()||1;q.copy(pr).addScaledVector(dd,min(l,.2)/l||0);if(q.y<.12)q.y=.12}
 for(let i=0;i<RN;i++){const w=.1+.05*sin(i/(RN-1)*PI),q=ribPts[i];ribP.set([q.x-sd.x*.02,q.y+w,q.z,q.x+sd.x*.02,q.y-w,q.z],i*6)}rib.attributes.position.needsUpdate=true;rib.computeVertexNormals();
 // buddy
 if(buddy.visible){const a=time*1.3;buddy.scale.setScalar(lerp(buddy.scale.x,.95,dt*5));const cl_=cm.k=='close'||cm.k=='hero';buddy.position.lerp(cl_?v.set(p.x+1.15,1.75+sin(time*4)*.1,p.z-.75):v.set(p.x+cos(a)*1.25,p.y+1.35+sin(time*4)*.15,p.z+sin(a)*1.0-.2),min(1,dt*(cl_?14:6)));buddy.rotation.y=sin(a)*.4;buddy.rotation.z=sin(time*5)*.12}
 if(G.level>=3&&rnd()<dt*26)pt(p.x+rnd(-.6,.6),rnd(.1,.5),p.z+rnd(-.5,.5),0,rnd(1,2.4),0,rnd()<.5?'#ffd23a':'#ff8a3a',rnd(.12,.24),.7,1,0)}
const face=()=>{A.ty=rnd(-.75,.75)+cy.a};
const bs={k:'',t:0,x:0,z:0};
function stepBoss(dt){if(!boss.visible)return;bs.t+=dt;const p=boss.position,t=bs.t;
 if(bs.k=='in'){const u=cl(t/.55);p.set(bs.x,lerp(16,0,u*u),bs.z);boss.scale.setScalar(1);if(u>=1){bs.k='stay';bs.t=0;shake=1;shock(p.x,p.z,7);S.boom(1);for(let i=0;i<40;i++)puff(p.x+rnd(-1.5,1.5),.2,p.z+rnd(-1,1),ST[stage].bc,1)}}
 else if(bs.k=='fly'){p.x+=dt*5;p.y+=dt*(13-t*2);p.z-=dt*15;boss.rotation.x+=dt*9;boss.rotation.z+=dt*7;boss.scale.setScalar(max(.01,1-t/1.7));if(t>1.6){boss.visible=false;for(let i=0;i<16;i++)pt(p.x,p.y,p.z,rnd(-4,4),rnd(-4,4),0,'#ffe95c',rnd(.5,1.3),rnd(.5,.9),1,0)}}
 else{const q=sin(t*2.6),land=t<.4?1-.35*sin(t/.4*PI):1;boss.scale.set((1-q*.025)/Math.sqrt(land),(1+q*.035)*land,(1-q*.025)/Math.sqrt(land));boss.rotation.set(0,atan2(hero.position.x-p.x,hero.position.z-p.z)*.55,0);B.bossL.rotation.z=.25+q*.25;B.bossR.rotation.z=-.25-q*.25;B.bossL.rotation.x=B.bossR.rotation.x=-.2+sin(t*1.9)*.2}}
/* カメラ */
const cy={a:0},cm={k:'title',d:9,h:3,f:new T.Vector3(),y:1,a:0,ins:{l:0,r:0,b:0,t:0},cur:{l:0,r:0,b:0,t:0},snap:true};
const camWant=(()=>{const o={};return()=>{const p=hero.position,k=cm.k;
 if(k=='title')return Object.assign(o,{x:0,y:1.32,z:0,d:PT?6.6:6,h:.55,a:.32+sin(time*.4)*.1,s:2});
 if(k=='play')return Object.assign(o,{x:p.x*.55,y:1.05,z:p.z*.35-.6,d:PT?12.5:11.2,h:2.9,a:sin(time*.13)*.2,s:3.2});
 if(k=='boss')return Object.assign(o,{x:lerp(p.x,boss.position.x,.5),y:1.7,z:lerp(p.z,boss.position.z,.5)-.4,d:PT?15.5:11.6,h:2.3,a:-.12,s:3});
 if(k=='close')return Object.assign(o,{x:p.x+(PT?.1:.5),y:1.25,z:p.z,d:4.3,h:.15,a:.28+A.t*.12,s:9});
 if(k=='wide')return Object.assign(o,{x:0,y:.4,z:-.5,d:PT?21:17,h:11.5,a:-.15+A.t*.05,s:6});
 return Object.assign(o,{x:p.x,y:1.2,z:p.z,d:6.2,h:.9,a:.2,s:3})}})();
let PT=false,W=1,HH=1;
function stepCam(dt){const w=camWant(),s=cm.snap?1:min(1,dt*w.s);cm.snap=false;cm.f.x=lerp(cm.f.x,w.x,s);cm.y=lerp(cm.y,w.y,s);cm.f.z=lerp(cm.f.z,w.z,s);cm.d=lerp(cm.d,w.d,s);cm.h=lerp(cm.h,w.h,s);cm.a=lerp(cm.a,w.a,s);cy.a=cm.a;
 shake=max(0,shake-dt*2.6);const q=calm?0:shake*shake*.35;cam.position.set(cm.f.x+sin(cm.a)*cm.d+rnd(-q,q),cm.y+cm.h+rnd(-q,q),cm.f.z+cos(cm.a)*cm.d);cam.lookAt(cm.f.x,cm.y,cm.f.z);
 const c=cm.cur;for(const k in c)c[k]=lerp(c[k],cm.ins[k],min(1,dt*7));const vw=max(80,W-c.l-c.r),vh=max(80,HH-c.t-c.b);cam.aspect=vw/vh;cam.fov=cam.aspect<.9?46:36;cam.setViewOffset(vw,vh,-c.l,-c.t,W,HH);pmat.uniforms.h.value=vh*dpr/(2*Math.tan(cam.fov*PI/360))*.9}
function insets(){const i={l:0,r:0,b:0,t:0};if(G.s=='title'){const m=$('menu').getBoundingClientRect(),t=$('title').getBoundingClientRect();if(PT){i.b=HH-m.top;i.t=$('logo').getBoundingClientRect().bottom*.75}else i.l=t.right*.92}else if(!$('panel').classList.contains('off')){const p=$('panel');if(HH<540&&!PT)i.r=p.offsetWidth;else{i.b=p.offsetHeight+8;i.t=0}}cm.ins=i}
function resize(){W=innerWidth;HH=innerHeight;PT=HH>W;R.setPixelRatio(dpr);R.setSize(W,HH,false);sizeRT();insets()}
addEventListener('resize',()=>{resize();road()});

/* ===== ゲームの ながれ ===== */
const G={s:'title',hearts:3,gauge:0,level:1,combo:0,kills:0,ok:0,ng:0,cr:0,maxC:0,missed:{},again:[],q:null,inp:'',qt:0,atk:0,lastQ:'',paused:false};
/* とくい：正解したことがあって、まちがいが のこっていない */
const good=k=>{const f=sv.facts[k];return !!f&&f[0]>=1&&!f[1]};
/* ぼうけん：1のだん→9のだん。sv.map[だん]=★の数。★3つで つぎの だんへ。9つ ぜんぶ ★3つで むげんが ひらく */
const D9=[1,2,3,4,5,6,7,8,9];
if(!sv.map){sv.map={};for(const d of D9){if(!D9.every(b=>good(d+'x'+b)))break;sv.map[d]=1}}
const opened=d=>d==1||sv.map[d-1]==3||!!sv.map[d],cleared=()=>D9.filter(d=>sv.map[d]==3).length,nextDan=()=>D9.find(d=>sv.map[d]!=3)||0,stars=()=>D9.reduce((a,d)=>a+(sv.map[d]||0),0);
const GN=()=>G.dan?9:10;
/* むずかしさ：t=じかん（0は なし） h=ハート lo=さいごまで のこる 数 */
const LVS=[{n:'やさしい',t:0,h:5,lo:20,c:'#7fd9a0'},{n:'ふつう',t:15,h:4,lo:10,c:'#7cc0ff'},{n:'むずかしい',t:8,h:3,lo:10,c:'#ffb04f'},{n:'おに',t:5,h:2,lo:10,c:'#ff6f7f'}],HI=50;
const LV_=()=>LVS[sv.lv]||LVS[1],LIM=()=>LV_().t*(G.endless?max(.5,.94**(G.wave-1)):1),SPAN=()=>(LIM()||20)+(G.q?.big?5:0);
/* はやく こたえるほど たくさん たおせる（5たい きざみ） */
const power=t=>{const L=LV_(),k=cl((t/SPAN()-.14)/.74);return max(L.lo,min(HI,Math.ceil((HI-(HI-L.lo)*k)/5-1e-6)*5))};
/* えらぶ ボタンの かお */
function mob2(i,c){let p='';for(let k=0;k<44;k++){const a=k/44*PI*2,q=(k%2?25:29.5)+(k*7%3);p+=(k?'L':'M')+(36+sin(a)*q).toFixed(1)+' '+(38-cos(a)*q*.94).toFixed(1)}
 const K='stroke="#1d2a5e" stroke-width="3.4" stroke-linecap="round" fill="none"',eye=(x,y,q)=>`<circle cx="${x}" cy="${y}" r="${q}" fill="#1d2a5e"/><circle cx="${x+1.6}" cy="${y-2}" r="${q*.34}" fill="#fff"/>`;
 return `<svg viewBox="0 0 72 70" aria-hidden="true">${i==3?'<path d="M17 21 9 3l17 9zM55 21l8-18-17 9z" fill="#fff4d8" stroke="#1d2a5e" stroke-width="3" stroke-linejoin="round"/>':''}<path d="${p}Z" fill="${c}" stroke="#1d2a5e" stroke-width="3" stroke-linejoin="round"/>`+
 ['<path d="M20 37q5 -6 10 0M42 37q5 -6 10 0M30 46q6 6 12 0" '+K+'/>',eye(26,36,5)+eye(46,36,5)+'<path d="M30 47q6 5 12 0" '+K+'/>',eye(26,38,5)+eye(46,38,5)+'<path d="M19 28l10 3M53 28l-10 3M30 49h12" '+K+'/>',eye(26,39,5)+eye(46,39,5)+'<path d="M17 25l13 8M55 25l-13 8" '+K+'/><path d="M26 49q10 -5 20 0l-3 6-4 -4-3 4-3 -4-4 4z" fill="#fff" stroke="#1d2a5e" stroke-width="2.6" stroke-linejoin="round"/>'][i]+
 '<circle cx="17" cy="45" r="4" fill="#ff8fa8" opacity=".75"/><circle cx="55" cy="45" r="4" fill="#ff8fa8" opacity=".75"/></svg>'}
const show=(id,v=true)=>$(id).toggleAttribute('hidden',!v);
function hud(){$('hearts').innerHTML=Array.from({length:LV_().h},(_,i)=>i<G.hearts?'♥':'<i>♥</i>').join('');$('kills').textContent=G.kills+'たい';$('glabel').textContent=G.gauge>=GN()?'ひっさつ MAX！':`ひっさつ ${G.gauge}/${GN()}`;$('gauge').innerHTML='<i></i>'.repeat(GN());[...$('gauge').children].forEach((e,i)=>e.className=i<G.gauge?'on':'');$('gauge').className=G.gauge>=GN()?'max':'';show('combo',G.combo>1);$('combo').textContent=G.combo+'もん れんぞく！'}
function popup(t,c=''){const b=document.createElement('b');b.textContent=t;b.className=c;$('pops').replaceChildren(b);clearTimeout(popup.t);popup.t=setTimeout(()=>b.remove(),1100)}
function flash(v=.8){if(calm)v*=.3;const f=$('flash');f.style.transition='none';f.style.opacity=v;f.offsetWidth;f.style.transition='opacity .4s';f.style.opacity=0}
const colorTo=v=>{ink.goal=v};
const panel=on=>{$('panel').classList.toggle('off',!on);$('panel').inert=!on;insets()};
function start(k=0,inf=false,dan=0){audio();show('map',false);G.endless=inf;G.dan=dan;if(dan)G.weak=null;G.wave=1;G.newInf=false;bgmOn=true;Object.assign(G,{hearts:LV_().h,gauge:0,level:1,combo:0,kills:0,ok:0,ng:0,cr:0,maxC:0,missed:{},again:[],lastQ:''});setLevel(1);buddy.scale.setScalar(.01);begin(k)}
function begin(k){show('title',false);show('modal',false);show('hud');show2();Q0=[];G.s='enter';G.gauge=0;G.q=null;if(G.dan){G.again=[];G.redo=G.extra=false;G.dm=0;G.deck=[...D9].sort(()=>rnd()-.5)}setStage(k);spawning=true;ink.uR.value=ink.goal=4.6;hero.position.set(0,0,0);act('idle',9);A.ty=0;cm.k='play';cm.snap=k==0;hud();cut(G.dan?`${G.dan}のだん`:G.endless?`むげん ${G.wave}`:`${k+1}. ${ST[k].n}`,G.endless?(G.wave>1&&LIM()?`${ST[k].n}　すこし はやくなるよ！`:`${ST[k].n}　どこまで いけるかな？`):`${GN()}もん せいかいして ボスを よびだそう！`);after(1.5,()=>{cutOff();ask()})}
function show2(){for(const i of['skip','next','maru'])show(i,false)}
function cut(a,b){cutOff();const d=document.createElement('div');d.id='cut';d.innerHTML='<b class="pop"></b><span></span>';d.firstChild.textContent=a;d.lastChild.textContent=b;$('flash').after(d)}
const cutOff=()=>$('cut')?.remove();
function pool(){if(G.weak?.length)return G.weak;const L=[];for(const a of sv.dan)for(let b=1;b<=9;b++)L.push([a,b]);return L}
function pickQ(){if(G.dan){G.redo=G.extra=false;for(const x of G.again)x.w--;const x=G.again[0];if(x&&x.w<0){G.again.shift();G.redo=true;return x.q}
  if(G.deck.length)return[G.dan,G.deck.pop()];
  /* のこりが まちがえた もんだいだけの ときは、できた九九を はさむ（数には 入れない） */
  G.extra=true;const no=G.again.map(x=>x.q[1]),L=D9.filter(b=>!no.includes(b)&&G.dan+'x'+b!==G.lastQ);return[G.dan,L[floor(rnd(L.length))]||1]}
 if(G.again.length&&G.again[0].w--<=0){const x=G.again.shift();return x.q}const L=pool(),w=L.map(([a,b])=>{const f=sv.facts[a+'x'+b]||[0,0];return(a+'x'+b)===G.lastQ?0.0001:(good(a+'x'+b)?1:f[0]?2.2:3)+min(3,f[1]*1.2/(1+f[0]*.4))});let t=rnd(w.reduce((a,b)=>a+b));for(let i=0;i<L.length;i++)if((t-=w[i])<=0)return L[i];return L[0]}
function ask(big){show2();danger=0;G.s='ask';G.qt=0;G.inp='';let q;
 if(big){const c=G.dan||sv.dan[floor(rnd(sv.dan.length))],[a,b]=[[2,2],[2,3],[2,4],[3,3],[3,2],[4,2]][floor(rnd(6))];q={a,b,c,v:a*b*c,big:true}}else{const[a,b]=pickQ();q={a,b,v:a*b,redo:G.dan&&G.redo,extra:G.dan&&G.extra};G.lastQ=a+'x'+b}
 G.q=q;$('ex').textContent=big?`${q.a}×${q.b}×${q.c}=`:`${q.a}×${q.b}=`;$('eq').className='pop'+(big?' long':'');$('ans').textContent='？';$('yomi').className='';
 $('yomi').textContent=big?`${q.a}×${q.b}は ${q.a*q.b}。 ${q.a*q.b}×${q.c}は？`:'';
 $('left').className=q.redo?'redo':'';$('left').textContent=big?'ひっさつもんだい':q.redo?'さっきの もんだい！':`ボスまで あと ${GN()-G.gauge}もん`;show('skip',!!big);show('pw');$('pt').firstChild.textContent='いま こたえると';G.pw=0;gauge();keys();panel(true)}
function gauge(){const p=power(G.qt),k=cl(1-G.qt/SPAN()),big=G.q.big||G.q.fin;$('fill').style.transform=`scaleX(${LIM()?k:lerp(.12,1,k)})`;if(p!==G.pw){G.pw=p;const e=$('pn'),h=p>=40?0:p>=25?1:2;e.textContent=big?p*2:p;$('pw').dataset.h=h;e.classList.remove('hop');e.getBoundingClientRect();e.classList.add('hop');$('crowd').innerHTML='<i></i>'.repeat(p/5)+'<i class="x"></i>'.repeat((HI-p)/5)}}
function keys(){const k=$('keys');k.className='pop'+(sv.mode=='four'?' four':'');
 if(sv.mode=='four'){const{a,b,c,v,big}=G.q,s=new Set([v]),cand=big?[v+c,v-c,a*b+c,v+2*c,v-1,v+1]:[a*(b+1),a*(b-1),(a+1)*b,(a-1)*b,v+1,v-1,v+2,v+10];cand.sort(()=>rnd()-.5);for(const x of cand)if(s.size<4&&x>0)s.add(x);let e=v+3;while(s.size<4)s.add(e++);k.innerHTML=[...s].sort(()=>rnd()-.5).map(x=>`<button class="key" data-k="=${x}">${x}</button>`).join('')}
 else k.innerHTML=[7,8,9,4,5,6,1,2,3].map((n,i)=>`<button class="key" data-k="${n}" style="grid-column:${i%3+1};grid-row:${floor(i/3)+1}">${n}</button>`).join('')+'<button class="key k0" data-k="0">0</button><button class="key kd" data-k="del">けす</button><button class="key ke" data-k="ok">けってい</button>'}
function press(k){if(G.s!='ask'||G.paused)return;audio();if(k[0]=='='){G.inp=k.slice(1);$('ans').textContent=G.inp;return judge()}
 if(k=='ok'){if(G.inp)judge();return}S.tick();if(k=='del')G.inp=G.inp.slice(0,-1);else if(G.inp.length<3)G.inp=G.inp=='0'?k:G.inp+k;$('ans').textContent=G.inp||'？'}
function fact(ok){if(G.q.big)return;const k=G.q.a+'x'+G.q.b,f=sv.facts[k]||=[0,0];if(ok){f[0]++;if(f[1]>0)f[1]--}else{f[1]++;G.missed[k]=1}save()}
const lock=()=>$('keys').classList.add('lock');
function judge(){const q=G.q;+G.inp===q.v?right():wrong()}
function right(){const q=G.q,n0=power(G.qt),cr=n0>=40;G.s='hit';lock();fact(true);G.ok++;G.combo++;G.maxC=max(G.maxC,G.combo);if(cr)G.cr++;$('pt').firstChild.textContent='たおした';const m=$('maru');show('maru');m.classList.remove('go');m.getBoundingClientRect();m.classList.add('go');$('yomi').className='ok';$('yomi').textContent=q.big?'ひっさつ はつどう！':YOMI[q.a-1][q.b-1]+'！';S.ok();show('skip',false);
 if(q.big||q.fin)return ult(cr,n0*2);
 if(!q.extra)G.gauge++;const n=n0;G.kills+=n;attack(n,cr);colorTo(4.6+G.gauge*1.15);
 if(G.level==1&&G.gauge==5){G.level=2;after(.75,()=>{setLevel(2);popup('レベル2！ なかまが きた！','cr');S.fan();ring8()})}
 hud();$('left').textContent=G.gauge>=GN()?'ボスが くる！':`ボスまで あと ${GN()-G.gauge}もん`;after(G.gauge>=GN()?1.5:G.gauge==5&&!q.extra?1.6:.95,()=>G.gauge>=GN()?bossIn():ask())}
const ring8=()=>{const p=hero.position;for(let i=0;i<26;i++){const a=i/26*PI*2;pt(p.x+cos(a)*.6,.8,p.z+sin(a)*.6,cos(a)*4,rnd(1,3),sin(a)*4,BRIGHT[i%6],rnd(.25,.4),.8,2,2)}shock(p.x,p.z,3.4,'#ffe95c')};
function attack(n,cr){const p=hero.position,c=ST[stage].sl,t=G.atk++%3;let cx=0,cz=0,m=0;for(const o of mobs)if(o.s==1&&o.t>0){const w=1/(1+hypot(o.x-p.x,o.z-p.z));cx+=o.x*w;cz+=o.z*w;m+=w}cx/=m||1;cz/=m||1;const pw=.8+n/HI*.55;S.slash();
 const hit=(x,z,d)=>after(d,()=>{blast(n,x,z,pw);shake=cr?.95:.6;slow=.18;slowT=cr?.09:.05;S.boom();if(cr){S.crit();flash(.28)}popup((n>=HI?'さいそく！ ':cr?'はやい！ ':'')+n+'たい！',cr?'cr':'')});
 if(t==0){act('spin',.55);arc(p.x,.95,p.z,cr?5.6:4.6,c,.55,[.08,0,.12]);if(cr)arc(p.x,1.1,p.z,4.2,'#ffc933',.5,[-.2,2.4,-.25],.08);hit(p.x,p.z,.16)}
 if(t==1){const a=atan2(cz-p.z,cx-p.x)+(p.x*cos(0)>0?.0:.0),tx=cl(p.x>0?p.x-5.4:p.x+5.4,-4.4,4.4),tz=cl(-p.z+rnd(-1.5,1.5),-2.6,2.4);act('dash',.5,tx,tz);const mx=(p.x+tx)/2,mz=(p.z+tz)/2;arc(mx,1.1,mz,5.6,c,.55,[.22,PI/2,.2],.1);arc(mx,1.1,mz,cr?5.6:4.4,cr?'#ffc933':c,.55,[-.22,-PI/2,-.24],.17);hit(mx,mz,.2)}
 if(t==2){const tx=cl(cx*1.6,-3.6,3.6),tz=cl(cz*1.4,-2.2,2.2);act('slam',.72,tx,tz);after(.44,()=>{shock(tx,tz,cr?8:6,'#fff');arc(tx,.35,tz,cr?6:4.8,c,.5,[0,rnd(6),0]);if(cr)arc(tx,.7,tz,4,'#ffc933',.5,[0,rnd(6),0],.06)});hit(tx,tz,.45)}
 after(.8,()=>{if(A.k=='idle'&&G.s!='boss'){const tx=cl(rnd(-3.6,3.6),-3.6,3.6),tz=rnd(-1.6,2);act('run',.45+hypot(tx-p.x,tz-p.z)*.08,tx,tz)}})}
function wrong(late){const q=G.q;G.s='miss';lock();if(!q.big){fact(false);if(!q.fin){G.hearts--;G.dm++}G.again.push({q:[q.a,q.b],w:2})}G.ng++;G.combo=0;S.ng();act('hurt',.6);shake=.6;$('ans').textContent=q.v;$('yomi').className='ok';$('yomi').textContent=q.big?`${q.a*q.b}×${q.c}で ${q.v}`:YOMI[q.a-1][q.b-1];popup(late?'じかんぎれ！':'おしい！','ng');hud();show('skip',false);show('pw',false);show('next');insets()}
function next(){if(G.s!='miss')return;audio();if(G.hearts<=0)return over();ask(G.q.big||G.q.fin)}
function bossIn(){G.s='boss';panel(false);const p=hero.position;S.boss();act('run',.5,-2.3,1.2);boss.visible=true;boss.rotation.set(0,0,0);bs.k='in';bs.t=0;bs.x=2.5;bs.z=-1.6;boss.position.set(bs.x,16,bs.z);cm.k='boss';cut(ST[stage].boss+' あらわる！','ひっさつもんだいで たおそう！ ハートは へらないよ');after(.5,()=>{blast(14,2.5,-1.6,.7)});after(1.9,()=>{cutOff();A.ty=1.5;ask(true)})}
function ult(cr,n){const s=ST[stage];after(.35,()=>{panel(false);cut(s.ult,cr?`はやい！ ${n}たい いっきに ふっとばす！`:`${n}たい ふっとばす！`);cm.k='close';act('aim',9);A.ty=.55;S.charge();G.level=3;setLevel(3);spawning=false});
 for(let i=0;i<22;i++)after(.5+i*.05,()=>{const a=rnd(6.3),p=hero.position;pt(p.x+cos(a)*2,rnd(.3,2.4),p.z+sin(a)*1.4,-cos(a)*3.2,.4,-sin(a)*2.4,rnd()<.5?s.sl:'#ffe95c',rnd(.16,.32),.55,1,0)});
 after(1.95,()=>{cutOff();cm.k='wide';flash(1);act('spin',1.0);S.slash();const p=hero.position;arc(p.x,1,p.z,8.5,s.sl,1.0,[0,0,0]);arc(p.x,1.6,p.z,6.4,'#ffc933',.9,[.16,2,.1],.1);arc(p.x,.6,p.z,9,'#fff3c4',.8,[0,4,0],.2);arc(p.x,2.2,p.z,5,s.sl,.8,[-.25,3,-.2],.28)});
 after(2.15,()=>{blast(N,hero.position.x,hero.position.z,1.55,true);bs.k='fly';bs.t=0;shake=1.35;slow=.15;slowT=.16;S.boom(1);shock(0,0,16,'#fff');G.kills+=n;hud();popup(n+'たい！','cr');colorTo(120);ink.fast=1});
 after(3.0,()=>{act('win',9);A.ty=.1;cut(s.boss+'を たおした！','せかいに 色が もどった！');S.fan()});
 for(let i=0;i<60;i++)after(2.4+i*.045,()=>pt(rnd(-9,9),rnd(7,10),rnd(-7,6),rnd(-1,1),rnd(-1,0),0,BRIGHT[i%6],rnd(.22,.4),2.6,2,.9));
 after(4.5,()=>{cm.k='hero';cutOff();const d=document.createElement('div');d.id='stamp';d.innerHTML=`<span>${G.dan?`${G.dan}のだん`:G.endless?`むげん ${G.wave}`:`スタンプ ${stage+1}/4`}</span><b class="pop">${s.stamp}</b><span>${G.dan&&G.dm?'よく がんばりました':'たいへん よくできました'}</span>`;$('flash').after(d);S.stamp();shake=.5});
 after(6.5,()=>{$('stamp')?.remove();G.level=2;setLevel(2);G.hearts=min(LV_().h,G.hearts+1);flash(1);G.dan?doneDan():G.endless?(G.wave++,begin((stage+1)%4)):stage<3?begin(stage+1):finish()})}
const star=(n,c='')=>`<span class="stars ${c}">${[1,2,3].map(i=>`<svg viewBox="0 0 40 38" class="${i<=n?'on':''}" style="--i:${i}" aria-hidden="true"><path d="M20 3l5.2 10.6 11.7 1.7-8.4 8.2 2 11.6L20 29.6 9.500 35.100l2-11.600L3 15.300l11.800-1.700z"/></svg>`).join('')}</span>`;
function doneDan(){const d=G.dan,s=G.dm==0?3:G.dm<=2?2:1,was=sv.map[d]||0;G.s='end';ink.uR.value=ink.goal=120;cm.k='hero';act('win',99);sv.map[d]=max(was,s);const first=!sv.inf&&cleared()==9;if(first)sv.inf=true;best();save();const n=nextDan(),go=sv.map[d]==3;if(s==3)S.fan();else S.ok();
 const again=`<button class="big pop" data-go="${d}">もういちど</button>`;
 modal(`<h2 class="pop">${s==3?`${d}のだん クリア！`:'おしい！ もういちど'}</h2>${star(s,'huge')}<p>${s==3?'まちがい なし！ かんぺき！':`まちがい ${G.dm}こ。${go?'まえに ★3つ とれているよ':'★3つ（まちがい なし）で つぎへ すすめるよ'}`}</p>${s==3?nums():miss()}${first?'<p class="new pop">ぜんぶの だんで ★3つ！<br>むげんモードが ひらいた！</p><button class="big pop" data-a="inf">むげんモードで あそぶ</button>':''}${go?(n?`<button class="big pop" data-dan="${n}">つぎは ${n}のだん</button>`:''):again}<div class="two"><button class="sub" ${go?`data-go="${d}">もういちど`:`data-dan="${d}">九九を 見る`}</button><button class="sub" data-a="map">ちずへ</button></div>`)}
/* だんの まえに：九九の ひょう */
function intro(d){G.hide=false;const row=b=>`<li><b class="pop">${d}×${b}=<em>${d*b}</em></b><span>${YOMI[d-1][b-1]}</span></li>`;modal(`<h2 class="pop">${d}のだん</h2>${star(sv.map[d]||0)}<p class="rule">${sv.map[d]==3?'★3つ とれたよ！':'まちがい なしで ★3つ。つぎへ すすめるよ'}</p><ul id="hyo">${D9.map(row).join('')}</ul><button class="big pop" data-go="${d}">あそぶ</button><div class="two"><button class="sub" data-a="hide">こたえを かくす</button><button class="sub" data-a="close">とじる</button></div>`)}
/* ちず */
function openMap(){const n=nextDan();show('map');$('mstar').textContent=stars()+'/27';$('mlv').textContent=`むずかしさ：${LV_().n}`;
 $('nodes').innerHTML=D9.map(d=>{const o=opened(d),k=(d-1)%4;return`<button class="node${o?'':' lock'}${d==n?' now':''}" data-dan="${d}" style="--bg:url(./bg${k}.jpg);--o:${d}" aria-label="${d}のだん${o?'':'（まだ ひらいていない）'}"><span class="ball">${o?`<b class="pop">${d}</b>`:LOCK}</span>${o?star(sv.map[d]||0):`<small>${d}のだん</small>`}${d==n?'<i class="me" aria-hidden="true"></i>':''}</button>`}).join('')+`<button class="node inf${sv.inf?'':' lock'}" data-dan="inf" style="--o:10" aria-label="むげんモード"><span class="ball">${sv.inf?INF:LOCK}</span><small>むげん</small></button>`;road()}
function road(){if($('map').hidden)return;const b=$('nodes').getBoundingClientRect(),P=[...$('nodes').children].map(e=>{const q=e.querySelector('.ball').getBoundingClientRect();return[q.x+q.width/2-b.x,q.y+q.height/2-b.y]});let s='M'+P[0];for(let i=1;i<P.length;i++){const[a,c]=P[i-1],[x,y]=P[i];s+=abs(y-c)<30?`Q${(a+x)/2} ${c+(i%2?16:-16)} ${x} ${y}`:`C${a+(a>b.width/2?1:-1)*44} ${c+(y-c)*.3} ${x+(x>b.width/2?1:-1)*44} ${c+(y-c)*.7} ${x} ${y}`}const v=$('road');v.setAttribute('viewBox',`0 0 ${b.width} ${b.height}`);v.innerHTML=`<path d="${s}" class="r1"/><path d="${s}" class="r2"/>`}
function practice(){modal(`<h2 class="pop">じゆうに れんしゅう</h2><p>すきな だんを えらんでね（いくつでも）</p><div class="seg" id="dan"></div><button class="big pop" data-a="again">あそぶ</button><button class="sub" data-a="close">とじる</button>`);opts()}
function overE(){const l=sv.lv,nw=G.kills>(sv.bestE[l]||0);if(nw)sv.bestE[l]=G.kills;sv.waveE[l]=max(sv.waveE[l]||0,G.wave);save();if(nw)S.fan();modal(`<h2 class="pop">${nw?'しんきろく！':'おつかれさま！'}</h2><p>むげんモード（${LV_().n}）　${G.wave}つめの ステージまで きたよ</p>${nums()}<p>いちばん：${sv.bestE[l]}たい</p>${miss()}<button class="big pop" data-a="inf">もういちど</button><button class="sub" data-a="title">さいしょの がめんへ</button>`)}
function over(){if(G.dan){G.s='over';panel(false);cm.k='hero';return modal(`<h2 class="pop">おしい！ もうすこし</h2><p>${G.dan}のだん、${G.gauge}もん できたよ。もういちど やってみよう！</p>${miss()}<button class="big pop" data-go="${G.dan}">もういちど</button><div class="two"><button class="sub" data-dan="${G.dan}">九九を 見る</button><button class="sub" data-a="map">ちずへ</button></div>`)}if(G.endless){G.s='over';panel(false);cm.k='hero';return overE()}G.s='over';panel(false);cm.k='hero';modal(`<h2 class="pop">ひとやすみ</h2><p>${G.kills}たい たおしたよ。同じ ステージから つづけられるよ。</p>${miss()}<button class="big pop" data-a="cont">つづきから</button><button class="sub" data-a="title">さいしょの がめんへ</button>`)}
function finish(){G.s='end';ink.uR.value=ink.goal=120;cm.k='hero';act('win',99);best();const first=G.newInf;sv.clears++;save();S.fan();modal(`<h2 class="pop">ぜんぶの 色が もどった！</h2>${lvTag()}${nums()}${first?'<p class="new pop">むげんモードが ひらいた！</p>':miss()}${sv.inf?'<button class="big pop" data-a="inf">むげんモードで あそぶ</button><button class="sub" data-a="again">さいしょから もういちど</button>':`${prog()}<button class="big pop" data-a="again">もういちど</button>`}<button class="sub" data-a="title">さいしょの がめんへ</button>`)}
const prog=()=>{const n=cleared();return`<div class="prog"><span>★3つの だん <b class="pop">${n}</b>/9</span><div><i style="width:${n/9*100}%"></i></div><small>${sv.inf?'むげんモードが あそべるよ':`あと ${9-n}つで むげんモードが ひらくよ`}</small></div>`};
const best=()=>{if(!G.endless&&G.kills>sv.best){sv.best=G.kills;save()}};
const nums=()=>`<div class="nums"><div><b class="pop">${G.kills}</b>たい</div><div><b class="pop">${floor(G.ok/max(1,G.ok+G.ng)*100)}%</b>せいかい</div><div><b class="pop">${G.maxC}</b>もん れんぞく</div></div>`;
const miss=()=>{const k=Object.keys(G.missed);return k.length?`<p>もういちど みておこう<br>${k.slice(0,8).map(x=>{const[a,b]=x.split('x');return`${a}×${b}=${a*b}`}).join('　')}</p>`:''};
function modal(h){$('card').innerHTML=h;show('modal');sndLabel()}
const weak=()=>Object.entries(sv.facts).filter(([,f])=>f[1]>0).map(([k])=>k.split('x').map(Number));
function records(){let g='<i class="h">×</i>'+[1,2,3,4,5,6,7,8,9].map(b=>`<i class="h">${b}</i>`).join('');for(let a=1;a<=9;a++){g+=`<i class="h">${a}</i>`;for(let b=1;b<=9;b++){const f=sv.facts[a+'x'+b];g+=`<i class="${!f?'':f[1]>1||f[1]&&!f[0]?'n':good(a+'x'+b)?'g':'m'}">${a*b}</i>`}}const w=weak().length;
 modal(`<h2 class="pop">きろく・にがて</h2><p>いちばん たおした かず：${sv.best}たい${sv.inf?`<br>むげん：${LVS.map((L,i)=>sv.bestE[i]?`${L.n} ${sv.bestE[i]}たい`:'').filter(Boolean).join('　')||'まだ'}`:''}</p>${prog()}<div id="grid">${g.replaceAll('<i','<span').replaceAll('</i','</span')}</div><div class="keyrow"><span><i style="background:#7fd6a4"></i>とくい</span><span><i style="background:#ffe08a"></i>もうすこし</span><span><i style="background:#ff9aa9"></i>にがて</span></div>${w?`<button class="big pop" data-a="weak">にがてだけ あそぶ（${w}もん）</button>`:''}<div class="two"><button class="sub" data-a="reset">きろくを けす</button><button class="sub" data-a="close">とじる</button></div>`)}
function title(){best();Q0=[];cutOff();$('stamp')?.remove();G.s='title';G.weak=null;G.endless=false;G.dan=0;show('map',false);G.level=1;bgmOn=false;setLevel(1);show('modal',false);show('hud',false);panel(false);show('title');setStage(0);ink.uR.value=ink.goal=120;hero.position.set(0,0,0);act('aim',99);A.yaw=A.ty=.25;cm.k='title';cm.snap=true;danger=0;spawning=true;G.paused=false;opts();insets()}
function pause(v){G.paused=v;bgmOn=!v;if(v)modal(`<h2 class="pop">やすみちゅう</h2>${lvTag()}${nums()}<button class="big pop" data-a="resume">つづける</button><div class="two"><button class="sub snd"></button><button class="sub" data-a="${G.dan?'map':'title'}">やめる</button></div>`);else show('modal',false)}
const lvTag=()=>`<p>${G.dan?`${G.dan}のだん　`:G.endless?`むげん ${G.wave}　`:''}むずかしさ：${LV_().n}</p>`;
const sndLabel=()=>document.querySelectorAll('.snd').forEach(b=>b.textContent=sv.sound?'おと あり':'おと なし');
const LOCK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor"/></svg>',INF='<svg viewBox="0 0 40 22" aria-hidden="true"><path d="M20 11C15 3 4 1 4 11s11 8 16 0 16-10 16 0-11 8-16 0Z" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linejoin="round"/></svg>';
function opts(){const u=sv.inf,n=cleared(),nx=nextDan(),bE=sv.bestE[sv.lv]||0;$('inf').style.setProperty('--p',n/9*100+'%');$('inf').className=u?'pop open':'pop';$('inf').innerHTML=(u?INF:LOCK)+`<b>むげん</b><span>${u?(bE?`いちばん ${bE}たい`:'どこまでも！'):`★3つ ${n}/9`}</span>`;$('go').innerHTML=`あそぶ<small>${nx?`つぎは ${nx}のだん`:`★ ${stars()}/27`}</small>`;$('lv').innerHTML=LVS.map((L,i)=>`<button data-v="${i}" style="--c:${L.c}">${mob2(i,L.c)}<b>${L.n}</b><span>${L.t?L.t+'びょう':'じかん なし'}</span><span class="hh">♥${L.h}</span></button>`).join('');document.querySelectorAll('[data-o]').forEach(s=>[...s.children].forEach(b=>b.setAttribute('aria-pressed',String(sv[s.dataset.o])==b.dataset.v)));if($('dan'))$('dan').innerHTML=[1,2,3,4,5,6,7,8,9].map(n=>`<button data-d="${n}" aria-label="${n}のだん" aria-pressed="${sv.dan.includes(n)}">${n}</button>`).join('')+`<button data-d="all" aria-pressed="${sv.dan.length==9}">全部</button>`;sndLabel()}
/* そうさ */
$('keys').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-k]');if(b){e.preventDefault();b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),120);press(b.dataset.k)}});
$('keys').addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('[data-k]');b&&press(b.dataset.k)}});
addEventListener('keydown',e=>{if(e.repeat||e.target.closest?.('button')&&(e.key==' '||e.key=='Enter'))return;if(G.s=='miss'&&e.key=='Enter')return next();if(/^\d$/.test(e.key)&&sv.mode=='num')press(e.key);else if(e.key=='Backspace')press('del');else if(e.key=='Enter'&&sv.mode=='num')press('ok')});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audio();const o=b.parentNode.dataset.o,d=b.dataset.d,a=b.dataset.a;
 if(o){sv[o]=o=='lv'?+b.dataset.v:b.dataset.v;save();opts();S.tick()}
 if(d){if(d=='all')sv.dan=sv.dan.length==9?[2]:[1,2,3,4,5,6,7,8,9];else{const n=+d,i=sv.dan.indexOf(n);i<0?sv.dan.push(n):sv.dan.length>1&&sv.dan.splice(i,1);sv.dan.sort()}save();opts();S.tick()}
 if(b.classList.contains('snd')){sv.sound=!sv.sound;save();sndLabel()}
 if(b.id=='go'||a=='map'){if(G.s!='title')title();show('modal',false);openMap()}if(b.id=='back')show('map',false);if(b.id=='prac')practice();if(b.id=='rec')records();
 if(b.dataset.go){const n=+b.dataset.go;start((n-1)%4,false,n)}
 if(b.dataset.dan){const n=b.dataset.dan;if(n=='inf'&&sv.inf)start(0,true);else if(n=='inf'||!opened(+n)){S.ng();b.classList.remove('no');b.getBoundingClientRect();b.classList.add('no');$('mtip').textContent=n=='inf'?'ぜんぶの だんで ★3つ とると ひらくよ':`${n-1}のだんで ★3つ とると ひらくよ`}else{S.tick();intro(+n)}}
 if(a=='hide'){G.hide=!G.hide;$('hyo').classList.toggle('hid',G.hide);b.textContent=G.hide?'こたえを 見る':'こたえを かくす'}
if(b.id=='next')next();if(b.id=='pause'&&G.s!='title'&&G.s!='over'&&G.s!='end')pause(true);
 if(b.id=='skip'&&G.s=='ask'){ask();G.q.fin=true;G.pw=0;gauge();$('left').textContent='ひっさつもんだい'}
 if(a=='resume')pause(false);if(a=='title')title();if(a=='close')show('modal',false);if(a=='weak'){G.weak=weak();start()}
 if(a=='again')start();if(a=='inf')start(0,true);if(b.id=='inf'){sv.inf?start(0,true):openMap()}if(a=='cont'){G.hearts=LV_().h;G.level=1;setLevel(1);begin(stage)}
 if(a=='reset'){if(b.dataset.y){sv.facts={};sv.map={};sv.inf=false;sv.best=0;sv.bestE=[0,0,0,0];sv.waveE=[0,0,0,0];save();opts();records()}else{b.dataset.y=1;b.textContent='ほんとうに けす？'}}});
for(const t of['dblclick','gesturestart','contextmenu'])document.addEventListener(t,e=>e.preventDefault(),{passive:false});
let lastTap=0;document.addEventListener('touchend',e=>{const n=Date.now();if(n-lastTap<320&&!e.target.closest('button'))e.preventDefault();lastTap=n},{passive:false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['ask','hit','boss','enter'].includes(G.s)&&!G.paused)pause(true)});

function tick(rd){if(G.paused)return;if(slowT>0){slowT-=rd;if(slowT<=0)slow=1}const dt=rd*(slowT>0?slow:1);time+=dt;tU.value=time;
 for(let i=0;i<Q0.length;i++)if(Q0[i].t<=time){const f=Q0.splice(i--,1)[0].f;f()}
 if(G.s=='ask'){G.qt+=dt;gauge();if(LIM()){const k=1-G.qt/SPAN();danger=cl((.5-k)*2);if(k<=0)wrong(true)}}
 ink.uR.value=lerp(ink.uR.value,ink.goal??99,min(1,rd*(ink.goal>50?.9:3)));
 stepHero(dt);stepMobs(dt,time);stepBoss(dt);stepPts(dt);stepArcs(dt);wT+=dt;if(wave.visible){const k=wT/.5;wave.visible=k<1;wave.scale.setScalar(max(.01,ease(cl(k))*wR));wave.material.opacity=(1-cl(k))*.5}
 sky2.children.forEach((m,i)=>{if(stage<3){m.position.x+=dt*.35;if(m.position.x>54)m.position.x=-54}else m.rotation.z=sin(time*.8+i)*.25});stepCam(rd)}
let last=0,slowF=0;
function loop(t){if(!window.__stop){const d=min(.05,(t-last)/1000||.016);if(t-last>30&&!document.hidden&&last){if(++slowF>90){slowF=0;if(furs[0].visible){for(const f of furs)f.visible=false}else if(dpr>1){dpr=max(1,dpr-.35);resize()}else if(R.shadowMap.enabled&&sun.castShadow){sun.castShadow=false}}}else slowF=max(0,slowF-.5);tick(d);if($('map').hidden)draw()}last=t;requestAnimationFrame(loop)}
window.__game={openMap,intro,practice,power,G,sv,tick,render:draw,press,next,start,begin,title,ink,cm,R};
title();resize();cm.cur={...cm.ins};$('load').remove();document.fonts?.ready.then(()=>{drawGround(ST[stage]);resize();road();cm.cur={...cm.ins}});requestAnimationFrame(loop);
