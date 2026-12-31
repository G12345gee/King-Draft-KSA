const T=THREE,R=(a,b=0)=>b+Math.random()*(a-b),clamp=T.MathUtils.clamp,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let quality=1;const ren=new T.WebGLRenderer();ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;document.body.prepend(ren.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.1,900);scene.fog=new T.Fog(0xd8b79a,80,235);
/* procedural noise, normal and roughness maps */
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y,p){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);const h=(a,b)=>hash(a%p,b%p);
return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
const fbm=(x,y)=>noise(x/16,y/16,8)*.5+noise(x/4,y/4,32)*.3+noise(x,y,128)*.2;
function tex(fn,rep){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),d=g.createImageData(128,128);
for(let y=0;y<128;y++)for(let x=0;x<128;x++){d.data.set([...fn(x,y),255],(y*128+x)*4)}g.putImageData(d,0,0);
const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=16;return t}
const nmap=r=>tex((x,y)=>[128+(fbm(x,y)-fbm(x+1,y))*400,128+(fbm(x,y)-fbm(x,y+1))*400,255],r);
const grain=r=>tex((x,y)=>{const v=170+fbm(x,y)*85;return[v,v,v]},r);
const M=(color,o={})=>new T.MeshStandardMaterial(Object.assign({color:new T.Color(color).convertSRGBToLinear(),roughness:.8},o));
function mesh(g,m,x=0,y=0,z=0,p=scene){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o}
const flat=(w,h)=>new T.PlaneGeometry(w,h).rotateX(-Math.PI/2);
/* endless world: 120 m blocks built around the car and thrown away behind it */
const S=120,REACH=2,box=new T.BoxGeometry(1,1,1),chunks=new Map(),o3=new T.Object3D();
const ground=mesh(flat(900,900),M(0x8a9a52,{map:grain(90),normalMap:nmap(120),roughnessMap:grain(60),roughness:1}),0,-.05);ground.castShadow=false;
const road=M(0x44464c,{map:grain(8),normalMap:nmap(16),roughnessMap:grain(6),roughness:.9}),yellow=M(0xffd34d),wall=M(0xffffff,{roughnessMap:grain(3),normalMap:nmap(3)});
const leaf=M(0x3f7d38),lit={value:1};leaf.onBeforeCompile=s=>{s.uniforms.lit=lit;s.fragmentShader='uniform float lit;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.rgb+=diffuseColor.rgb*vec3(1.,.9,.3)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.)*.9*lit;')};
const trunk=new T.CylinderGeometry(.4,.6,3),crown=new T.IcosahedronGeometry(2.6,1),bark=M(0x5a3a22);
const vRoad=flat(14,S),hRoad=flat(S,14),vDash=flat(.3,4),hDash=flat(4,.3);
const isLake=(x,z)=>((x%4)+4)%4==0&&((z%4)+4)%4==0;
function build(cx,cz){const g=new T.Group(),solid=[],ox=cx*S,oz=cz*S;let n=0;const rnd=()=>hash(cx*7.13+ ++n*1.37,cz*3.91+n*.73),span=(a)=>(rnd()*2-1)*a;
mesh(vRoad,road,ox,.01,oz+S/2,g).castShadow=false;mesh(hRoad,road,ox+S/2,.02,oz,g).castShadow=false;
const many=(geo,mat,list,shadow=true)=>{if(!list.length)return;const m=new T.InstancedMesh(geo,mat,list.length);list.forEach(([x,y,z,sx=1,sy=1,sz=1,col],i)=>{o3.position.set(x,y,z);o3.scale.set(sx,sy,sz);o3.updateMatrix();m.setMatrixAt(i,o3.matrix);if(col!=null)m.setColorAt(i,new T.Color(col).convertSRGBToLinear())});m.castShadow=shadow;m.receiveShadow=true;m.frustumCulled=false;g.add(m)};
const v=[],h=[];for(let d=12;d<S;d+=12){v.push([ox,.04,oz+d]);h.push([ox+d,.05,oz])}many(vDash,yellow,v,false);many(hDash,yellow,h,false);
const blocks=[],trees=[],tops=[];
if(!isLake(cx,cz)){const count=rnd()*6|0;for(let i=0;i<count;i++){const w=9+rnd()*7,tall=8+rnd()*22,x=ox+S/2+span(32),z=oz+S/2+span(32);blocks.push([x,tall/2,z,w,tall,w,[0xc9785a,0x6d8fb0,0xd9c9a3,0x8d7aa8][rnd()*4|0]]);solid.push([x,z,w/2+1.4])}}
for(let i=0;i<14;i++){const x=ox+S/2+span(47),z=oz+S/2+span(47);if((isLake(cx,cz)&&Math.hypot(x-ox-60,z-oz-60)<44)||solid.some(b=>Math.hypot(x-b[0],z-b[1])<b[2]+4))continue;trees.push([x,1.5,z]);tops.push([x,4.6,z]);solid.push([x,z,1.6])}
many(box,wall,blocks);many(trunk,bark,trees);many(crown,leaf,tops);scene.add(g);return{g,solid,x:ox+S/2,z:oz+S/2}}
function stream(p,limit){const cx=Math.floor(p.x/S),cz=Math.floor(p.z/S);
for(const[k,c]of chunks){const[x,z]=k.split(',').map(Number);if(Math.abs(x-cx)>REACH||Math.abs(z-cz)>REACH){scene.remove(c.g);c.g.children.forEach(m=>m.isInstancedMesh&&m.dispose());chunks.delete(k)}}
const missing=[];for(let x=cx-REACH;x<=cx+REACH;x++)for(let z=cz-REACH;z<=cz+REACH;z++)if(!chunks.has(x+','+z))missing.push([x,z]);
missing.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cz)-Math.hypot(b[0]-cx,b[1]-cz)).slice(0,limit).forEach(([x,z])=>chunks.set(x+','+z,build(x,z)));
ground.position.set(Math.round(p.x/30)*30,-.05,Math.round(p.z/30)*30)}
const nearLake=p=>[Math.round((p.x-60)/480)*480+60,Math.round((p.z-60)/480)*480+60];
stream(V(),99);
/* lake with planar reflection */
const rt2=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType}),mc=new T.PerspectiveCamera(),mm=new T.Matrix4();
const lake=mesh(new T.CircleGeometry(34,48).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:{t:{value:rt2.texture},m:{value:mm},time:{value:0}},
vertexShader:'uniform mat4 m;varying vec4 p;varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;p=m*q;gl_Position=projectionMatrix*viewMatrix*q;}',
fragmentShader:'uniform sampler2D t;uniform float time;varying vec4 p;varying vec3 w;void main(){vec2 u=p.xy/p.w+vec2(sin(w.x*.8+time),cos(w.z*.9+time))*.006;gl_FragColor=vec4(texture2D(t,u).rgb*.75+vec3(.01,.04,.06),1.);}'}),60,.08,60);
/* HDR sky: sun far brighter than 1, lights the materials */
const sd=V(-.5,.32,-.8).normalize();
const sky=new T.Mesh(new T.SphereGeometry(700,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sd:{value:sd},night:{value:0},rain:{value:0}},
vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 sd;uniform float night,rain;varying vec3 d;void main(){vec3 n=normalize(d);float s=max(dot(n,sd),0.);
vec3 c=mix(vec3(.75,.48,.33),vec3(.12,.28,.62),pow(max(n.y,0.),.5))+vec3(1.,.6,.25)*(pow(s,8.)*.35+smoothstep(.999,.9996,s)*14.);
c=mix(c,mix(vec3(.3,.34,.39),vec3(.16,.19,.24),max(n.y,0.)),rain);
vec3 nc=mix(vec3(.035,.05,.09),vec3(.004,.008,.025),max(n.y,0.))+vec3(.6,.7,1.)*(smoothstep(.9993,.9997,s)*4.+pow(s,60.)*.12);
nc+=step(.998,fract(sin(dot(floor(n*230.),vec3(12.9,78.2,37.7)))*43758.5))*step(.05,n.y)*.8;
gl_FragColor=vec4(mix(c,nc,night),1.);
#include <encodings_fragment>
}`}));scene.add(sky);
const env=new T.Scene();env.add(new T.Mesh(sky.geometry,sky.material));const pmrem=new T.PMREMGenerator(ren);let envRT=pmrem.fromScene(env,0,1,800);scene.environment=envRT.texture;
const sun=new T.DirectionalLight(0xffd6a8,2.2);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,far:300});sun.shadow.bias=-.0005;const hemi=new T.HemisphereLight(0xaaccff,0x554422,.15);scene.add(sun,sun.target,hemi);
/* GLTF car with PBR materials */
const lin=c=>new T.Color(c).convertSRGBToLinear(),paintMat=new T.MeshPhysicalMaterial({color:lin(0x8c1018),metalness:.6,roughness:.35,clearcoat:1,clearcoatRoughness:.08}),rimMat=M(0xd0d4da,{metalness:1,roughness:.25});
const car=new T.Group(),body=new T.Group();car.add(body);scene.add(car);
const look=n=>{const P=(color,metalness,roughness,o={})=>M(color,Object.assign({metalness,roughness},o));
if(/CarPaint/i.test(n))return paintMat;
if(/glass|window/i.test(n)){if(/red/i.test(n))return P(0xaa0505,.3,.1,{emissive:0x550000});const g=P(0x20303a,.9,.05,{transparent:true,opacity:.55,depthWrite:false});glass.push(g);return g}
if(/Red_Chrome/.test(n))return P(0xaa1010,.9,.15,{emissive:0x330000});
if(/chrome|mirror|metal|brake|reflector/i.test(n))return P(0xd0d4da,1,.2);
if(/emiss/i.test(n))return P(0xffffff,0,.3,{emissive:0xfff2cc});
if(/leather|cloth|seat/i.test(n))return P(0x3a2c24,0,.7);
return P(0x141518,.1,/tyre/i.test(n)?.9:.55)};
const glass=[],wheels=[];
function rig(m){const meshes=[],pts=[[],[],[],[]],v=V();m.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)});
/* this three.js version reads packed vertex numbers raw, so unpack them before measuring */
const done=new Map();for(const o of meshes){const at=o.geometry.attributes.position;if(!at.normalized)continue;
if(!done.has(at)){const d=at.array instanceof Int16Array?32767:at.array instanceof Uint16Array?65535:at.array instanceof Int8Array?127:255,f=new Float32Array(at.count*3);
for(let i=0;i<at.count;i++)f.set([at.getX(i)/d,at.getY(i)/d,at.getZ(i)/d],i*3);done.set(at,new T.BufferAttribute(f,3))}o.geometry.setAttribute('position',done.get(at))}
const tyre=meshes.find(o=>/TYRE/.test(o.name+o.userData.mat));if(!tyre)return;const a=tyre.geometry.attributes.position;
for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(tyre.matrixWorld);pts[(v.x>0?1:0)+(v.z>0?2:0)].push(v.clone())}
if(pts.some(q=>!q.length))return;
for(const q of pts){const c=new T.Box3().setFromPoints(q).getCenter(V()),h=new T.Group();h.position.copy(c);h.rotation.order='YXZ';body.add(h);wheels.push({h,c})}
for(const o of meshes){const g=o.geometry,ix=g.index.array,at=g.attributes.position,keep=[],part=[[],[],[],[]];
for(let i=0;i<ix.length;i+=3){const t=V();for(let j=0;j<3;j++)t.add(v.fromBufferAttribute(at,ix[i+j]).applyMatrix4(o.matrixWorld));t.divideScalar(3);
const w=wheels.findIndex(({c})=>Math.abs(t.x)>.6&&t.x*c.x>0&&Math.hypot(t.y-c.y,t.z-c.z)<c.y*1.02);(w<0?keep:part[w]).push(ix[i],ix[i+1],ix[i+2])}
if(keep.length==ix.length)continue;
part.forEach((list,w)=>{if(!list.length)return;const n=g.clone();n.setIndex(list);const q=new T.Mesh(n,/chrome|metal/i.test(o.userData.mat)?rimMat:o.material);q.castShadow=o.castShadow;q.matrixAutoUpdate=false;q.matrix.makeTranslation(-wheels[w].c.x,-wheels[w].c.y,-wheels[w].c.z).multiply(o.matrixWorld);wheels[w].h.add(q)});
g.setIndex(keep)}
/* steering wheel: triangles inside a tilted disc in front of the driver */
const C=V(-.36,.91,.4),A=V(0,.34,-.94).normalize(),sw=new T.Group();sw.position.copy(C);body.add(sw);steerWheel={g:sw,A};
for(const o of meshes){const g=o.geometry,ix=g.index.array,at=g.attributes.position,keep=[],part=[];
for(let i=0;i<ix.length;i+=3){let inside=true;for(let j=0;j<3&&inside;j++){v.fromBufferAttribute(at,ix[i+j]).applyMatrix4(o.matrixWorld).sub(C);const h=v.dot(A);inside=h>-.05&&h<.07&&v.lengthSq()-h*h<.2*.2}(inside?part:keep).push(ix[i],ix[i+1],ix[i+2])}
if(!part.length)continue;const n=g.clone();n.setIndex(part);const q=new T.Mesh(n,o.material);q.matrixAutoUpdate=false;q.matrix.makeTranslation(-C.x,-C.y,-C.z).multiply(o.matrixWorld);sw.add(q);g.setIndex(keep)}}
let steerWheel=null;
new T.GLTFLoader().parse(Uint8Array.from(atob(CAR_GLB),c=>c.charCodeAt(0)).buffer,'',g=>{const m=g.scene;let tail=null;
m.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;o.userData.mat=n;if(/Decals|Stitch/.test(n)){o.visible=false;return}o.material=look(n);o.castShadow=!/^(In_|Seat|Stitch|Defog|Light|OP_|Glass|Glaass)/.test(n);o.receiveShadow=true;if(n=='Red_glass')tail=o});
let b=new T.Box3().setFromObject(m);const size=b.getSize(V()),k=4.9/Math.max(size.x,size.z);m.scale.multiplyScalar(k);m.updateMatrixWorld(true);
if(tail&&new T.Box3().setFromObject(tail).getCenter(V()).z>new T.Box3().setFromObject(m).getCenter(V()).z)m.rotation.y=Math.PI;
m.updateMatrixWorld(true);b=new T.Box3().setFromObject(m);const c=b.getCenter(V());m.position.sub(V(c.x,b.min.y,c.z));m.updateMatrixWorld(true);try{rig(m)}catch(e){console.error(e)}body.add(m)},e=>{document.getElementById('hud').textContent='Model failed to load'});
/* headlights, rain streaks and the three atmospheres */
const lamp=new T.SpotLight(0xfff1d0,0,80,.6,.6,1);lamp.position.set(0,.9,2);lamp.target.position.set(0,0,18);body.add(lamp,lamp.target);
const rp=new Float32Array(1500*6);for(let i=0;i<rp.length;i+=6){let x,z;do{x=R(30,-30);z=R(30,-30)}while(Math.hypot(x,z)<3.5);const y=R(20);rp.set([x,y,z,x+.05,y-.9,z],i)}
const rg=new T.BufferGeometry();rg.setAttribute('position',new T.BufferAttribute(rp,3));
const drops=new T.Group(),rmat=new T.LineBasicMaterial({color:0xaabbdd,transparent:true,opacity:.45});for(const y of[0,20]){const l=new T.LineSegments(rg,rmat);l.position.y=y;l.frustumCulled=false;drops.add(l)}drops.visible=false;scene.add(drops);
let weather='sun';
function setWeather(w){weather=w;const n=w=='night',r=w=='rain',u=sky.material.uniforms;u.night.value=+n;u.rain.value=+r;
const old=envRT;envRT=pmrem.fromScene(env,0,1,800);scene.environment=envRT.texture;old.dispose();
sun.color.set(n?0x8899cc:r?0xaab4c4:0xffd6a8);sun.intensity=n?.3:r?.4:2.2;hemi.intensity=n?.12:r?.3:.15;lamp.intensity=n?4.5:r?1.2:0;drops.visible=r;
scene.fog.color.set(n?0x090d17:r?0x6f7883:0xd8b79a);scene.fog.near=r?35:80;scene.fog.far=r?180:235;
road.roughness=r?.5:.9;road.metalness=r?.15:0;lit.value=n?.05:r?.35:1;puffs.forEach(q=>q.material.color.set(n?0x222630:r?0x8a94a0:0xcbb59a));yellow.emissive.set(n?0x554400:0)}

/* particles */
const dc=document.createElement('canvas');dc.width=dc.height=64;const dg=dc.getContext('2d'),gr=dg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');dg.fillStyle=gr;dg.fillRect(0,0,64,64);const soft=new T.CanvasTexture(dc);
const puffs=[];for(let i=0;i<60;i++){const s=new T.Sprite(new T.SpriteMaterial({color:0xcbb59a,map:soft,transparent:true,opacity:0,depthWrite:false}));scene.add(s);puffs.push(s)}let pi=0;
/* missions */
const jobs=[['Delivery: reach the crossroads',()=>[[0,-240]],30],['Lake run: visit the lake shore',null,30],['City sprint: hit all 3 beacons',()=>[[-120,0],[-120,-120],[0,-120]],40],['Grand tour: 4 corners',()=>[[120,-120],[120,120],[-120,120],[-120,-120]],75]];
let targets=[];function plan(p){const[,make,time]=jobs[job],bx=Math.round(p.x/120)*120,bz=Math.round(p.z/120)*120;
if(make)targets=make().map(([x,z])=>[bx+x,bz+z]);else{const[x,z]=nearLake(p);targets=[[x,z-38]]}pt=0;left=Math.max(time,Math.hypot(p.x-targets[0][0],p.z-targets[0][1])/10)}
const beacon=mesh(new T.CylinderGeometry(3,3,40,24,1,true),new T.MeshBasicMaterial({color:0xffc040,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false}));beacon.castShadow=false;
let job=0,pt=0,left=30,score=0,go=false,note='';plan(V());
/* post: ambient occlusion, light shafts, motion blur, grade */
const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});rt.depthTexture=new T.DepthTexture();rt.depthTexture.type=T.UnsignedIntType;
const U={c:{value:rt.texture},z:{value:rt.depthTexture},px:{value:new T.Vector2()},sp:{value:new T.Vector2()},ray:{value:0},blur:{value:0},fx:{value:1}};
const ps=new T.Scene(),pc=new T.OrthographicCamera(-1,1,1,-1,0,1);ps.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:`uniform sampler2D c,z;uniform vec2 px,sp;uniform float ray,blur,fx;varying vec2 v;
float D(vec2 u){return 180./(900.1-(texture2D(z,u).x*2.-1.)*899.9);}
void main(){vec3 o=texture2D(c,v).rgb;
float d=D(v),a=0.;if(fx>1.5)for(int i=0;i<4;i++){float g=float(i)*.785+.3;vec2 k=vec2(cos(g),sin(g))*px*clamp(120./d,3.,28.);float q=d-(D(v+k)+D(v-k))*.5;a+=smoothstep(.04,.4,q)*(1.-smoothstep(1.,3.,q));}
if(fx<.5)a=0.;o*=1.-a*.15;vec3 bl=vec3(0.);if(fx>.5)for(int i=0;i<8;i++){float g=float(i)*2.4,r=3.+float(i)*3.2;bl+=max(texture2D(c,v+vec2(cos(g),sin(g))*px*r).rgb-1.,0.);}o+=bl*.08;if(ray>0.&&fx>.5){vec2 u=v,st=(sp-v)/12.;float l=0.;for(int i=0;i<12;i++){u+=st;l+=step(.99999,texture2D(z,u).x)*(1.-float(i)/12.);}
o+=vec3(1.,.7,.4)*l/12.*ray*max(0.,1.-length(sp-v));}
o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);o=mix(vec3(dot(o,vec3(.3,.6,.1))),o,1.12)*vec3(1.05,1.,.93);o*=1.-.5*dot(v-.5,v-.5);
gl_FragColor=vec4(pow(o,vec3(1./2.2)),1.);}`})));
let scale=1,slow=0,count=0;function resize(){ren.setPixelRatio(Math.min(devicePixelRatio,[.8,1.15,1.75][quality]*scale));ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();const s=ren.getDrawingBufferSize(new T.Vector2());rt.setSize(s.x,s.y);U.px.value.set(1/s.x,1/s.y)}addEventListener('resize',resize);resize();
const keys={},alias={KeyW:'ArrowUp',KeyS:'ArrowDown',KeyA:'ArrowLeft',KeyD:'ArrowRight'};
const set=(k,v)=>{keys[alias[k]||k]=v;if(v)go=true};addEventListener('keydown',e=>{set(e.code,1);if(e.code=='Space'||e.code.startsWith('Arrow'))e.preventDefault()});addEventListener('keyup',e=>set(e.code,0));addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
document.querySelectorAll('.b').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);set(b.dataset.k,1)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>set(b.dataset.k,0);b.oncontextmenu=e=>e.preventDefault()});
const HANDLING={default:{acc:14,grip:9,hb:1.2,turn:2,max:50},drift:{acc:17,grip:2.4,hb:.6,turn:2.5,max:50},stunt:{acc:20,grip:11,hb:1.5,turn:2.2,max:56}};let H=HANDLING.default;const vel=V();let fp=false,useWheel=false,angle=0,grab=null,padSteer=0,padGas=0,padHeld=false;
const $=i=>document.getElementById(i),wh=$('wheel');
const CAMS={default:[7.5,2.9,65],near:[5.2,2,65],far:[14,6,65],drift:[9,4.2,80],driver:[0,0,65]};let mode='default',aim=null;
/* 360 orbit: drag the scene to turn the camera, double-click or double-tap to recentre */
const orbit={yaw:0,pitch:0};{const c=ren.domElement;let id=null,x=0,y=0;c.style.touchAction='none';
c.addEventListener('pointerdown',e=>{if(id!==null||fp)return;id=e.pointerId;x=e.clientX;y=e.clientY;c.setPointerCapture(id)});
c.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;orbit.yaw=(orbit.yaw-(e.clientX-x)*.008)%(Math.PI*2);orbit.pitch=clamp(orbit.pitch+(e.clientY-y)*.005,-.4,1);x=e.clientX;y=e.clientY});
const end=e=>{if(e.pointerId===id)id=null};c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);c.addEventListener('lostpointercapture',end);
c.addEventListener('dblclick',()=>{orbit.yaw=orbit.pitch=0})}
function view(m){mode=m;orbit.yaw=orbit.pitch=0;fp=m=='driver';$('view').value=m;tint()}
function tint(){glass.forEach(g=>g.opacity=fp?.15:$('tint').value/100)}
$('paint').oninput=e=>paintMat.color.copy(lin(e.target.value));$('rims').oninput=e=>rimMat.color.copy(lin(e.target.value));$('tint').oninput=tint;
$('handling').onchange=e=>{H=HANDLING[e.target.value];e.target.blur()};
$('sky').onchange=e=>{setWeather(e.target.value);e.target.blur()};
$('gear').onclick=()=>$('menu').hidden=!$('menu').hidden;
$('sfx').oninput=e=>{if(sfxG)sfxG.gain.value=e.target.value/100};$('vol').oninput=e=>{if(radG)radG.gain.value=e.target.value/100};
$('station').onchange=e=>{audio();if(!media)return;media.pause();$('song').textContent='';if(e.target.value=='files')play(0);e.target.blur()};
$('files').onchange=e=>{audio();list.forEach(t=>URL.revokeObjectURL(t.url));list=[...e.target.files].map(f=>({name:f.name,url:URL.createObjectURL(f)}));track=0;if(list.length){$('station').value='files';play(0)}};
$('next').onclick=()=>{if($('station').value=='files')play(1)};
document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume()});
$('view').onchange=e=>{view(e.target.value);e.target.blur()};addEventListener('keydown',e=>{if(e.code=='KeyC'&&!e.repeat){const k=Object.keys(CAMS);view(k[(k.indexOf(mode)+1)%k.length])}});
$('mode').onclick=()=>{useWheel=!useWheel;angle=0;grab=null;wh.style.transform='';$('mode').textContent='Controls: '+(useWheel?'wheel':'buttons');wh.style.display=useWheel?'block':'none';
document.querySelectorAll('[data-k=ArrowLeft],[data-k=ArrowRight]').forEach(b=>b.style.display=useWheel?'none':'')};
const at=e=>{const r=wh.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)};
wh.onpointerdown=e=>{wh.setPointerCapture(e.pointerId);grab=at(e);go=true};
wh.onpointermove=e=>{if(grab===null)return;const a=at(e);let d=a-grab;d=Math.atan2(Math.sin(d),Math.cos(d));grab=a;angle=clamp(angle+d,-6.2832,6.2832)};
wh.onpointerup=wh.onpointercancel=wh.onlostpointercapture=()=>grab=null;
function pad(){padSteer=padGas=0;padHeld=false;let g;try{g=[...navigator.getGamepads()].find(x=>x)}catch(e){}if(!g)return;
const x=g.axes[0]||0;if(Math.abs(x)>.06)padSteer=-x;const b=i=>g.buttons[i]?g.buttons[i].value:0;padGas=b(7)-b(6);padHeld=b(0)>.5;if(padGas||padSteer)go=true}
function setQuality(q){quality=q;sun.castShadow=q>0;const n=q>1?1536:1024;if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}sun.shadow.mapSize.set(n,n);U.fx.value=q;resize()}
$('quality2').onchange=e=>{setQuality(+e.target.value);e.target.blur()};
let rainG,AC,eng,engF,engG,skidG,windG,sfxG,radG,media,list=[],track=0,beat=0,nextT=0;
function audio(){if(AC){if(AC.state!='running')AC.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C();
try{navigator.audioSession.type='playback'}catch(e){}
const gain=(v,to)=>{const g=AC.createGain();g.gain.value=v;g.connect(to||AC.destination);return g},filt=(type,f,to)=>{const n=AC.createBiquadFilter();n.type=type;n.frequency.value=f;n.connect(to);return n};
sfxG=gain($('sfx').value/100);radG=gain($('vol').value/100);engG=gain(.08,sfxG);engF=filt('lowpass',400,engG);
eng=[['sawtooth',1],['square',.5],['sawtooth',1.508]].map(([type,m])=>{const o=AC.createOscillator();o.type=type;o.connect(engF);o.start();return[o,m]});
const buf=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const src=AC.createBufferSource();src.buffer=buf;src.loop=true;skidG=gain(0,sfxG);windG=gain(0,sfxG);rainG=gain(0,sfxG);src.connect(filt('lowpass',900,rainG));src.connect(filt('bandpass',1700,skidG));src.connect(filt('lowpass',600,windG));src.start();
media=new Audio();media.playsInline=true;AC.createMediaElementSource(media).connect(radG);media.onended=()=>play(1)}
addEventListener('pointerdown',audio,true);addEventListener('keydown',audio,true);addEventListener('touchend',audio,true);
function tone(f,t,len,type,v){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(radG);o.start(t);o.stop(t+len)}
/* two original generated stations */
function radio(){const st=$('station').value;if(!AC||st=='off'||st=='files'||AC.state!='running')return;
const [step,roots,type]=st=='0'?[.27,[110,87,131,98],'triangle']:[.21,[147,131,110,165],'square'];
if(nextT<AC.currentTime)nextT=AC.currentTime+.05;
while(nextT<AC.currentTime+.3){const r=roots[(beat>>3)%4];if(beat%2==0)tone(r/2,nextT,step*1.6,'sine',.3);if(beat%4==0)tone(60,nextT,.12,'sine',.5);
tone(r*[2,3,4,3,2.4,3,4,6][beat%8],nextT,step*.9,type,.06);beat++;nextT+=step}}
setInterval(radio,100);
function play(move){if(!media||!list.length){$('song').textContent='Add songs from your phone first.';return}
track=(track+move+list.length)%list.length;media.src=list[track].url;$('song').textContent=list[track].name;media.play().catch(()=>$('song').textContent='Tap Next song to start.')}
function sound(f,side,gas){if(!AC)return;const v=Math.abs(f),gear=Math.min(5,v/9|0),rev=clamp((v-gear*9)/9,0,1),hz=42+rev*75+gear*7+(gas>0?6:0),t=AC.currentTime;
for(const[o,m]of eng)o.frequency.setTargetAtTime(hz*m,t,.05);engF.frequency.setTargetAtTime(250+rev*700+(gas>0?500:0),t,.05);engG.gain.setTargetAtTime(gas>0?.16:.08,t,.08);
skidG.gain.setTargetAtTime(clamp((Math.abs(side)-2)/8,0,.35),t,.05);windG.gain.setTargetAtTime(v/50*.25,t,.1)}
let speed=0,head=Math.PI,steer=0,last=performance.now(),frame=0;cam.position.set(0,2.9,7.5);
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.05);
/* every 90 frames, trade resolution for speed, or win it back */
slow+=Math.min(now-last,100);if(++count==90){const ms=slow/90,next=ms>22?Math.max(.6,scale-.1):ms<18?Math.min(1,scale+.05):scale;slow=count=0;if(next!=scale){scale=next;resize()}}last=now;frame++;const p=car.position;
pad();const gas=clamp((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0)+padGas,-1,1),hand=keys.Space||padHeld;
if(grab===null){angle*=Math.exp(-dt*9)}wh.style.transform=`rotate(${grab===null?-steer*6.2832:angle}rad)`;
steer+=(clamp((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0)+padSteer-(useWheel?angle/6.2832:0),-1,1)-steer)*(1-Math.exp(-dt*8));
let fx=Math.sin(head),fz=Math.cos(head),f=vel.x*fx+vel.z*fz,side=vel.x*fz-vel.z*fx;
const old=f;f+=gas*(gas*f<0?30:H.acc*(1-Math.min(Math.abs(f)/(H.max+2),.9)))*dt;f*=Math.exp(-dt*(gas?.06:.5));f=clamp(f,-12,H.max);side*=Math.exp(-dt*(hand?H.hb:H.grip));
head+=steer*clamp(f/9,-1,1)*(H.turn-Math.abs(f)/45)*(hand?1.4:1)*dt;
vel.set(fx*f+fz*side,0,fz*f-fx*side);const ox=p.x,oz=p.z;p.x+=vel.x*dt;p.z+=vel.z*dt;stream(p,1);
const here=chunks.get(Math.floor(p.x/S)+','+Math.floor(p.z/S)),[lx,lz]=nearLake(p);lake.position.set(lx,.08,lz);
if((here&&here.solid.some(b=>Math.abs(p.x-b[0])<b[2]+.6&&Math.abs(p.z-b[1])<b[2]+.6))||Math.hypot(p.x-lx,p.z-lz)<35){p.x=ox;p.z=oz;vel.multiplyScalar(-.3)}
speed=f;sound(f,side,gas);car.rotation.y=head;const k=1-Math.exp(-dt*6);/* stunt: a hard turn at speed lifts one side onto two wheels */
const tip=H==HANDLING.stunt&&Math.abs(steer)>.6&&f>12;body.rotation.z+=((tip?Math.sign(steer)*.55:clamp(steer*f*.002,-.06,.06))-body.rotation.z)*(tip?k*.5:k);
const lean=body.rotation.z,up=Math.abs(lean)>.07;body.position.set(up?-Math.sign(lean)*.8*(1-Math.cos(lean)):0,up?.8*Math.sin(Math.abs(lean)):0,0);body.rotation.x+=(clamp((old-f)/Math.max(dt,.001)*.0015,-.04,.04)-body.rotation.x)*k;
fx=Math.sin(head);fz=Math.cos(head);
if(steerWheel)steerWheel.g.quaternion.setFromAxisAngle(steerWheel.A,steer*6.2832);
for(const w of wheels){w.h.rotation.x+=speed*dt/w.c.y;if(w.c.z>0)w.h.rotation.y=steer*.45}
if(Math.abs(speed)>12&&frame%3==0){const s=puffs[pi++%60];s.position.set(p.x-fx*2.3+R(1,-1),.5,p.z-fz*2.3+R(1,-1));s.material.opacity=.22;s.scale.setScalar(.8)}
for(const s of puffs){s.material.opacity=Math.max(0,s.material.opacity-dt*.5);s.scale.addScalar(dt*3);s.position.y+=dt}
const name=jobs[job][0],[tx,tz]=targets[pt];beacon.position.set(tx,20,tz);const dist=Math.hypot(p.x-tx,p.z-tz);
if(go)left-=dt;if(dist<8){if(++pt==targets.length){score+=100+Math.ceil(left)*5;note='Mission complete! ';job=(job+1)%jobs.length;plan(p)}}
else if(left<=0){note='Out of time, try again. ';plan(p)}
if(frame%8==0)document.getElementById('hud').textContent=go?`${note}${name} · ${Math.round(dist)} m · ${Math.ceil(left)} s · ${Math.round(Math.abs(speed)*3.6)} km/h · ${score} pts`:'Press ▲ or W to start. Steer with ◀ ▶ or A D.';
if(fp){car.updateMatrixWorld();cam.position.copy(body.localToWorld(V(-.37,1.2,-.15)));cam.lookAt(body.localToWorld(V(-.37,1.03,6)))}else{const[back,up]=CAMS[mode];
/* drift camera trails the direction of travel, so the slide shows */
const moving=mode=='drift'&&vel.lengthSq()>16&&speed>0,want=moving?Math.atan2(vel.x,vel.z):head;
if(aim===null)aim=head;aim+=Math.atan2(Math.sin(want-aim),Math.cos(want-aim))*(1-Math.exp(-dt*(mode=='drift'?3:12)));
/* fixed follow: placed straight from the car position, so speed never changes the distance */
const drift=mode=='drift',ty=drift?.8:1.5,ahead=drift?0:5,yaw=aim+orbit.yaw,dist0=Math.hypot(back,up-1),el=clamp(Math.atan2(up-1,back)+orbit.pitch,.05,1.35),r=dist0*Math.cos(el);
cam.position.set(p.x-Math.sin(yaw)*r,1+dist0*Math.sin(el),p.z-Math.cos(yaw)*r);cam.lookAt(p.x+Math.sin(yaw)*ahead,ty,p.z+Math.cos(yaw)*ahead)}
if(cam.fov!=CAMS[mode][2]){cam.fov=CAMS[mode][2];cam.updateProjectionMatrix()}
const look=cam.getWorldDirection(V());for(const c of chunks.values()){const d=Math.hypot(c.x-p.x,c.z-p.z);c.g.visible=d<95||((c.x-cam.position.x)*look.x+(c.z-cam.position.z)*look.z>-60&&d<330);const near=d<100;if(c.near!==near){c.near=near;for(const m of c.g.children)if(m.isInstancedMesh)m.castShadow=near}}
sky.position.copy(cam.position);
sun.position.copy(p).addScaledVector(sd,120);sun.target.position.copy(p);lake.material.uniforms.time.value=now/600;
if(quality&&frame%(quality>1?3:6)==0&&lake.position.distanceTo(p)<150){const d=cam.getWorldDirection(V()).add(cam.position);mc.position.set(cam.position.x,.16-cam.position.y,cam.position.z);mc.up.set(0,-1,0);mc.lookAt(d.x,.16-d.y,d.z);mc.projectionMatrix.copy(cam.projectionMatrix);mc.updateMatrixWorld();
mm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
lake.visible=false;ren.clippingPlanes=[new T.Plane(V(0,1,0),-.09)];ren.setRenderTarget(rt2);ren.render(scene,mc);ren.clippingPlanes=[];lake.visible=true}
const s=cam.position.clone().addScaledVector(sd,500).project(cam);U.sp.value.set(s.x*.5+.5,s.y*.5+.5);U.ray.value=weather=='sun'&&cam.getWorldDirection(V()).dot(sd)>0?.6:0;
drops.position.set(cam.position.x,-(now*.022%20),cam.position.z);if(rainG)rainG.gain.value=weather=='rain'?$('rainvol').value/100*.12:0;U.blur.value=0;
ren.setRenderTarget(rt);ren.render(scene,cam);ren.setRenderTarget(null);ren.render(ps,pc)}
$('reset').onclick=()=>{const p=car.position;p.x=Math.round(p.x/120)*120+3;p.z+=8;vel.set(0,0,0);head=Math.PI;aim=null;$('menu').hidden=true};
const SAVE=['sky','handling','paint','rims','tint','view','quality2','sfx','rainvol','vol'];
try{const old=JSON.parse(localStorage.getItem('openroad')||'{}');for(const id of SAVE)if(old[id]!=null){const e=$(id);e.value=old[id];const f=e.oninput||e.onchange;f&&f({target:e})}
if(old.wheel)$('mode').click()}catch(e){}
const save=()=>{try{const o={wheel:useWheel};for(const id of SAVE)o[id]=$(id).value;localStorage.setItem('openroad',JSON.stringify(o))}catch(e){}};
$('menu').addEventListener('change',save);$('menu').addEventListener('click',save);addEventListener('pagehide',save);
requestAnimationFrame(loop);
