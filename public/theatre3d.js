/* CineBook 3D theatre: walk the hall, view from any seat, book. Needs three.js r128 (global THREE). */
(()=>{
const note=m=>{const h=app.querySelector(".hall");if(h&&!h.querySelector(".t3err")){const p=document.createElement("p");p.className="err t3err";p.textContent="3D hall could not start: "+m;h.prepend(p)}};
const show3=show;show=async function(m){await show3(m);try{if(s&&s.time!==null){const h=app.querySelector(".hall");if(h){if(!window.CB3D)throw Error(window.CB3Derr||(window.THREE?"WebGL is not available on this device":"three.js did not load (offline or blocked)"));window.CB3D.mount(h)}}}catch(e){console.error("3D hall",e);note(e.message)}};
try{(()=>{
if(!window.THREE)return;
const TH=THREE,V3=TH.Vector3,ROWS="ABCDEF",ZR=i=>5+1.9*i,FY=i=>.42*i,CL=(v,a,b)=>Math.max(a,Math.min(b,v));
const SX=c=>(c<=4?-1:1)*(1.15+(c<=4?4-c:c-5)*.9);
const floorY=z=>{const i=Math.floor((z-4.05)/1.9);return i<0?0:FY(Math.min(i,5))};
const TIER=r=>r<2?"#1b9aaa":r<4?"#2ec27e":"#e5a50a",C=new V3(0,2.6,8.5);
const css=document.createElement("style");css.textContent=`
.t3{position:relative;height:min(72vh,620px);min-height:380px;border-radius:16px;overflow:hidden;background:#12060a url(img/hall.jpg) center/cover;touch-action:none;user-select:none;-webkit-user-select:none}
.t3.full{position:fixed;inset:0;height:100dvh;z-index:60;border-radius:0}
.t3 canvas{width:100%;height:100%;display:block;outline:0}
.t3 button{all:unset;box-sizing:border-box;cursor:pointer;color:#fff;background:#140a1ecc;border:1px solid #ffffff40;border-radius:999px;padding:8px 14px;font:600 .8rem system-ui,sans-serif;backdrop-filter:blur(8px);-webkit-tap-highlight-color:transparent}
.t3 button:hover{background:#3a2370}.t3 button.on{background:#ffc94d;color:#2b1116;border-color:#ffc94d}
.t3 .top{position:absolute;top:10px;left:10px;right:10px;display:flex;gap:8px;flex-wrap:wrap}.t3 .top .sp{flex:1}
.t3 .tip{position:absolute;top:56px;left:50%;transform:translateX(-50%);background:#000a;color:#fff;padding:6px 14px;border-radius:999px;font:600 .85rem system-ui;opacity:0;transition:opacity .4s;pointer-events:none;white-space:nowrap}
.t3 .tip.on{opacity:1}
.t3 .bar{position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:10px;align-items:center;justify-content:space-between;background:#140a1ecc;border:1px solid #ffffff30;border-radius:16px;padding:8px 8px 8px 14px;color:#fff;font:600 .9rem system-ui;backdrop-filter:blur(8px);transform:translateY(130%);transition:transform .4s}
.t3 .bar.on{transform:none}.t3 .bar button{background:#7c4dff;border-color:#7c4dff}.t3 .bar button.rm{background:#c0392b;border-color:#c0392b}
.t3 .pad{position:absolute;left:12px;bottom:70px;display:none;grid-template:repeat(2,44px)/repeat(3,44px);gap:6px}
.t3.walk .pad{display:grid}.t3 .pad button{padding:0;display:grid;place-items:center;font-size:1rem;border-radius:12px}
.hall .screen{display:none}.hall .seats{transform:none!important;margin-top:14px!important}.t3 .hint{position:absolute;left:0;right:0;bottom:62px;text-align:center;color:#ffffffb0;font:.72rem system-ui;pointer-events:none;text-shadow:0 1px 3px #000}`;
document.head.appendChild(css);
// ---------- DOM ----------
const root=document.createElement("div");root.className="t3";
root.innerHTML=`<canvas tabindex="0"></canvas><div class="top"><button data-a="tour" class="on">Overview</button><button data-a="walk">Walk inside</button><span class="sp"></span><button data-a="full">Full screen</button></div><div class="tip"></div><div class="pad"><span></span><button data-k="f">▲</button><span></span><button data-k="l">◀</button><button data-k="b">▼</button><button data-k="r">▶</button></div><div class="hint">Tap a seat to see the screen from it · drag to look · pinch or scroll to move</div><div class="bar"><span></span><button data-a="pick">Select seat</button></div>`;
const cv=root.querySelector("canvas"),$=q=>root.querySelector(q),tipEl=$(".tip"),bar=$(".bar"),barT=bar.querySelector("span"),pick=$("[data-a=pick]");
// ---------- renderer / scene ----------
let R;try{R=new TH.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"})}catch(e){return}
R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.shadowMap.enabled=true;R.shadowMap.type=TH.PCFSoftShadowMap;
R.outputEncoding=TH.sRGBEncoding;R.toneMapping=TH.ACESFilmicToneMapping;R.toneMappingExposure=1.25;
const scene=new TH.Scene();scene.background=new TH.Color(0x02040c);scene.fog=new TH.FogExp2(0x050a18,.013);
const cam=new TH.PerspectiveCamera(62,1,.1,70),tc=new TH.PerspectiveCamera(),ray=new TH.Raycaster(),ptr=new TH.Vector2();
const M=(o)=>new TH.MeshStandardMaterial(o),B=(w,h,d)=>new TH.BoxGeometry(w,h,d);
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new TH.Mesh(g,m);o.position.set(x,y,z);(p||scene).add(o);return o};
const cvTex=(w,h,fn,rep)=>{const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new TH.CanvasTexture(c);t.encoding=TH.sRGBEncoding;if(rep){t.wrapS=t.wrapT=TH.RepeatWrapping;t.repeat.set(rep[0],rep[1])}t.anisotropy=4;return t};
// textures
const seatTex=new TH.TextureLoader().load("img/seat.jpg");seatTex.encoding=TH.sRGBEncoding;seatTex.wrapS=seatTex.wrapT=TH.RepeatWrapping;seatTex.repeat.set(1.4,1.4);seatTex.anisotropy=4;
const carpet=cvTex(128,128,(x,w,h)=>{x.fillStyle="#0b1530";x.fillRect(0,0,w,h);for(let i=0;i<2200;i++){x.fillStyle=`rgba(20,${60+Math.random()*60|0},${120+Math.random()*100|0},${Math.random()*.3})`;x.fillRect(Math.random()*w,Math.random()*h,2,2)}x.strokeStyle="#ffffff10";for(let i=-h;i<w;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i+h,h);x.stroke()}},[7,9]);
// lights
scene.add(new TH.HemisphereLight(0x7f9bff,0x080c1c,.75),new TH.AmbientLight(0xffffff,.3));
const PJ=new V3(0,9.4,18),SC=new V3(0,4.2,0);
const spot=new TH.SpotLight(0xdfe8ff,1.7,70,.42,.7,1.2);spot.position.copy(PJ);spot.target.position.copy(SC);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.camera.near=6;spot.shadow.camera.far=40;spot.shadow.bias=-.0004;scene.add(spot,spot.target);
const glow=new TH.PointLight(0x9fb4ff,1.4,26,1.6);glow.position.set(0,4.2,3);scene.add(glow);
for(const x of[-6.4,6.4])for(const z of[4,10,16]){const l=new TH.PointLight(0x3d7bff,.9,14,2);l.position.set(x,5,z);scene.add(l)}
// room
const carpetM=M({map:carpet,roughness:.95}),dark=M({color:0x05070f,roughness:.9}),wallM=M({color:0x0b1430,roughness:.55,metalness:.25}),wood=M({color:0x101a36,roughness:.6}),blk=M({color:0x0b0b0d,roughness:.5,metalness:.3});
const fl0=mesh(new TH.PlaneGeometry(15,21),carpetM,0,0,9);fl0.rotation.x=-Math.PI/2;fl0.receiveShadow=true;
for(let i=0;i<6;i++){const h=FY(i)+.4,r=mesh(B(15,h,1.9),carpetM,0,(FY(i)-.4)/2,ZR(i));r.receiveShadow=true}
{const r=mesh(B(15,FY(5)+.4,3.6),carpetM,0,(FY(5)-.4)/2,17.5);r.receiveShadow=true}
const imaxT=cvTex(512,160,(x,w,h)=>{x.font="900 130px Impact,system-ui";x.textAlign="center";x.textBaseline="middle";x.fillStyle="#e8f1ff";x.shadowColor="#3d8bff";x.shadowBlur=24;x.fillText("IMAX",w/2,h/2)});
for(const sx of[-1,1]){const w=mesh(new TH.PlaneGeometry(22,12),wallM,sx*7.5,6,9);w.rotation.y=-sx*Math.PI/2;w.receiveShadow=true;
 {const p=mesh(new TH.PlaneGeometry(5,1.56),new TH.MeshBasicMaterial({map:imaxT,transparent:true,fog:false,toneMapped:false}),sx*7.47,7.6,10);p.rotation.y=-sx*Math.PI/2;
  for(const y of[1.2,3.4,10,11.3])mesh(B(.05,.05,20),new TH.MeshBasicMaterial({color:0x3d8bff,fog:false}),sx*7.47,y,9)}
 for(const z of[3.5,15])mesh(B(.7,1.3,.8),blk,sx*7.1,7.2,z).add(mesh(new TH.CircleGeometry(.28,20),M({color:0x222226,roughness:.4}),-sx*.36,0,0,new TH.Object3D()))}
mesh(new TH.PlaneGeometry(15,22),dark,0,12,9).rotation.x=Math.PI/2;
mesh(new TH.PlaneGeometry(15,12),dark,0,6,19).rotation.y=Math.PI;
const dl=new TH.CircleGeometry(.16,14),dlm=new TH.MeshBasicMaterial({color:0xfff0d8,fog:false});
for(let x=-6;x<=6;x+=2)for(let z=1;z<=18;z+=2.6){const d=mesh(dl,dlm,x,11.97,z);d.rotation.x=Math.PI/2}
// stage, screen, curtains
mesh(B(14.4,.3,3),dark,0,.15,.9);
const sTex=cvTex(1024,430,()=>{});sTex.wrapS=TH.RepeatWrapping;sTex.repeat.x=-1;sTex.offset.x=1;
const RS=28,SW=14.4,SH=6.5,T0=Math.PI-SW/RS/2,TL=SW/RS,bk=new TH.MeshBasicMaterial({color:0x020204,side:TH.BackSide}),glowM=new TH.MeshBasicMaterial({color:0x4d9bff,fog:false,side:TH.BackSide});
mesh(new TH.CylinderGeometry(RS,RS,SH,48,1,true,T0,TL),new TH.MeshBasicMaterial({map:sTex,toneMapped:false,side:TH.BackSide}),0,4.4,RS-.02);
mesh(new TH.CylinderGeometry(RS+.12,RS+.12,SH+.7,48,1,true,T0-.012,TL+.024),bk,0,4.4,RS-.02);
for(const y of[4.4+SH/2+.3,4.4-SH/2-.3])mesh(new TH.CylinderGeometry(RS+.05,RS+.05,.07,48,1,true,T0-.012,TL+.024),glowM,0,y,RS-.02);
// projector + beam + dust
const pj=new TH.Group();pj.position.copy(PJ);scene.add(pj);mesh(B(1,.6,1.5),M({color:0x1b1b20,roughness:.4,metalness:.6}),0,0,0,pj);
const lens=mesh(new TH.CylinderGeometry(.2,.26,.5,20),blk,0,0,-.95,pj);lens.rotation.x=Math.PI/2;
mesh(new TH.CircleGeometry(.17,20),new TH.MeshBasicMaterial({color:0xeaf0ff,fog:false}),0,0,-1.21,pj).rotation.y=Math.PI;
mesh(B(.08,2.6,.08),blk,0,1.3,0,pj);
mesh(B(2.6,1.4,.05),new TH.MeshBasicMaterial({color:0x1a1018}),0,9.4,18.97);
{const L=PJ.distanceTo(SC),g=new TH.CylinderGeometry(.15,1,L,4,1,true);g.rotateY(Math.PI/4);
 const b=new TH.Mesh(g,new TH.MeshBasicMaterial({color:0xa9bcff,transparent:true,opacity:.05,blending:TH.AdditiveBlending,depthWrite:false,side:TH.DoubleSide,fog:false}));
 b.scale.set(6/.707,1,2.8/.707);b.position.copy(PJ).add(SC).multiplyScalar(.5);b.quaternion.setFromUnitVectors(new V3(0,1,0),PJ.clone().sub(SC).normalize());scene.add(b)}
const N=380,dp=new Float32Array(N*3),dv=[];
const dust=new TH.Points(new TH.BufferGeometry(),new TH.PointsMaterial({size:.07,color:0xdfe6ff,transparent:true,opacity:.55,blending:TH.AdditiveBlending,depthWrite:false,fog:false}));
for(let i=0;i<N;i++){dv.push([Math.random(),Math.random()*2-1,Math.random()*2-1,.01+Math.random()*.03])}
dust.geometry.setAttribute("position",new TH.BufferAttribute(dp,3));dust.frustumCulled=false;scene.add(dust);
const dpos=()=>{const d=PJ.clone().sub(SC);for(let i=0;i<N;i++){const v=dv[i],t=v[0],k=.15+t*5.85,j=i*3;dp[j]=SC.x+d.x*t+v[1]*k;dp[j+1]=SC.y+d.y*t+v[2]*k*.47;dp[j+2]=SC.z+d.z*t}dust.geometry.attributes.position.needsUpdate=true};
// aisle step lights
const stM=new TH.MeshBasicMaterial({color:0x4da3ff,fog:false});
for(let i=0;i<6;i++)for(const x of[-.7,.7,-4.55,4.55])mesh(B(.4,.05,.06),stM,x,FY(i)+.03,ZR(i)-.93);
// ---------- seats ----------
const seatG=B(.7,.16,.6),backG=B(.7,.84,.13),armG=B(.07,.1,.55),legG=B(.06,.46,.5),plateG=new TH.PlaneGeometry(.3,.15),cupG=new TH.CylinderGeometry(.05,.04,.1,12);
const S={},hits=[],personM=M({color:0x24252c,roughness:.8}),skinM=M({color:0x3a2c2c,roughness:.8});
for(let r=0;r<6;r++)for(let c=1;c<=8;c++){
 const id=ROWS[r]+c,g=new TH.Group(),mat=M({map:seatTex,color:0x3f74ff,roughness:.72,emissive:0x07173d});
 g.position.set(SX(c),FY(r),ZR(r));scene.add(g);
 const base=mesh(seatG,mat,0,.46,0,g),back=mesh(backG,mat,0,.98,.34,g);back.rotation.x=.18;
 base.castShadow=back.castShadow=true;base.userData.id=back.userData.id=id;hits.push(base,back);
 for(const sx of[-1,1]){mesh(armG,blk,sx*.39,.68,.02,g).castShadow=true;mesh(legG,blk,sx*.34,.23,.05,g)}
 mesh(cupG,blk,.39,.74,-.18,g);
 const pl=cvTex(128,64,(x,w,h)=>{x.fillStyle=TIER(r);x.fillRect(0,0,w,h);x.fillStyle="#0009";x.fillRect(5,5,w-10,h-10);x.fillStyle="#fff";x.font="bold 38px system-ui";x.textAlign="center";x.textBaseline="middle";x.fillText(id,w/2,h/2+2)});
 const p=mesh(plateG,new TH.MeshBasicMaterial({map:pl,fog:false}),0,.22,-.075,back);p.rotation.y=Math.PI;
 const per=new TH.Group();per.visible=false;g.add(per);
 mesh(B(.46,.56,.22),personM,0,.98,.2,per);mesh(new TH.SphereGeometry(.12,14,12),skinM,0,1.45,.2,per);mesh(B(.4,.14,.42),personM,0,.62,-.1,per);
 S[id]={g,mat,per,r,c,st:0};
}
const ring=new TH.Mesh(new TH.TorusGeometry(.5,.03,8,32),new TH.MeshBasicMaterial({color:0x66e0ff,fog:false}));ring.rotation.x=Math.PI/2;ring.visible=false;scene.add(ring);
// ---------- state ----------
let taken=new Set(),foc=null,hov=null,mode="tour",fl=null,az=0,el=.55,rad=11.5,yaw=0,pitch=0,sit=false,ign=-1,running=false,mounted=false,last=0,tm=0,sTick=0;
const K={f:0,b:0,l:0,r:0};
const price=id=>"AB".includes(id[0])?120:"CD".includes(id[0])?180:250;
function paint(id){const o=S[id],sel=s&&s.seats.has(id),tk=taken.has(id);o.per.visible=tk;
 o.mat.color.set(tk?0x2a2d3a:sel?0xffd98a:0x3f74ff);o.mat.emissive.set(sel?0x8a5a00:id===hov&&!tk?0x1b4aa0:0x07173d)}
const paintAll=()=>{for(const id in S)paint(id)};
function tip(m,ms=2200){tipEl.textContent=m;tipEl.classList.add("on");clearTimeout(tip.t);tip.t=setTimeout(()=>tipEl.classList.remove("on"),ms)}
function hud(){root.classList.toggle("walk",mode==="walk");$("[data-a=tour]").classList.toggle("on",mode==="tour");$("[data-a=walk]").classList.toggle("on",mode==="walk");
 bar.classList.toggle("on",!!foc);if(foc){const sel=s.seats.has(foc);barT.textContent=`Seat ${foc} · ₹${price(foc)}`;pick.textContent=sel?"Remove seat":"Select seat";pick.classList.toggle("rm",sel)}
 ring.visible=!!foc&&mode==="tour";if(foc)ring.position.set(S[foc].g.position.x,FY(S[foc].r)+.05,S[foc].g.position.z)}
function summary(){const b=app.querySelector(".row.between b"),n=document.getElementById("next");if(b)b.textContent=`${t("seats")}: ${s.seats.size}, ₹${total()}`;if(n)n.disabled=!s.seats.size}
function toggle(id){if(taken.has(id))return tip("Seat "+id+" is already booked");
 if(s.seats.has(id))s.seats.delete(id);else if(s.seats.size<MAX)s.seats.add(id);else return tip(t("max"));
 paint(id);const b2=app.querySelector(`.seat[data-v="${id}"]`);if(b2)b2.classList.toggle("on",s.seats.has(id));summary();hud()}
// ---------- camera poses / flights ----------
function tourPose(){const p=new V3(C.x+rad*Math.cos(el)*Math.sin(az),C.y+rad*Math.sin(el),C.z+rad*Math.cos(el)*Math.cos(az));p.set(CL(p.x,-6.8,6.8),CL(p.y,.8,10.8),CL(p.z,1.5,18.4));tc.position.copy(p);tc.lookAt(C);return{p,q:tc.quaternion.clone()}}
const walkQ=(y,p)=>new TH.Quaternion().setFromEuler(new TH.Euler(p,y,0,"YXZ"));
function fly(p,q,end,dur=1.9,arc=1){fl={p0:cam.position.clone(),q0:cam.quaternion.clone(),p,q,t:0,dur,arc,end}}
function seatPose(id){const o=S[id],p=new V3(SX(o.c),FY(o.r)+1.12,ZR(o.r)+.08),d=SC.clone().sub(p);return{p,y:Math.atan2(-d.x,-d.z),pt:Math.atan2(d.y,Math.hypot(d.x,d.z))}}
function goTour(){mode="tour";foc=null;sit=false;const o=tourPose();fly(o.p,o.q,null,1.8,.8);hud()}
function goWalk(){if(mode==="walk"&&!fl){sit=false;return hud()}mode="walk";foc=null;const p=new V3(0,FY(5)+1.65,17.2),pt=-.08;fly(p,walkQ(0,pt),()=>{yaw=0;pitch=pt;sit=false;ign=-1},1.9,.6);hud()}
function focus(id){foc=id;const o=seatPose(id);mode="walk";tip("Your screen view · "+id);fly(o.p,walkQ(o.y,o.pt),()=>{yaw=o.y;pitch=o.pt;sit=true;ign=S[id].r},2,.9);hud()}
// ---------- controls ----------
const ptrs=new Map();let mv=0,pd=0;
const blocked=(x,z)=>{if(z<2.8||z>18.4||Math.abs(x)>6.9)return true;const a=Math.abs(x);if(a>.62&&a<4.45)for(let i=0;i<6;i++)if(i!==ign&&Math.abs(z-ZR(i)-.05)<.5)return true;return false};
function step(f,r){sit=false;const p=cam.position,dx=-Math.sin(yaw)*f+Math.cos(yaw)*r,dz=-Math.cos(yaw)*f-Math.sin(yaw)*r;
 if(!blocked(p.x+dx,p.z))p.x+=dx;if(!blocked(p.x,p.z+dz))p.z+=dz}
function look(dx,dy){if(fl)return;if(mode==="tour"){az=CL(az-dx*.006,-1.15,1.15);el=CL(el+dy*.005,.12,1.25)}else{yaw-=dx*.005;pitch=CL(pitch-dy*.004,-1.3,1.3)}}
function zoom(k){if(fl)return;if(mode==="tour")rad=CL(rad*k,5,13);else step((1-k)*18,0)}
function pickAt(e){const r=cv.getBoundingClientRect();ptr.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ptr,cam);const h=ray.intersectObjects(hits,false);return h.length?h[0].object.userData.id:null}
cv.addEventListener("pointerdown",e=>{ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.setPointerCapture(e.pointerId);mv=0;if(ptrs.size===2){const[a,b]=[...ptrs.values()];pd=Math.hypot(a.x-b.x,a.y-b.y)}});
cv.addEventListener("pointermove",e=>{const o=ptrs.get(e.pointerId);
 if(!o){if(e.pointerType==="mouse"&&!fl){const id=pickAt(e);if(id!==hov){const h=hov;hov=id;h&&paint(h);id&&paint(id);cv.style.cursor=id?"pointer":"grab"}}return}
 const dx=e.clientX-o.x,dy=e.clientY-o.y;o.x=e.clientX;o.y=e.clientY;mv+=Math.abs(dx)+Math.abs(dy);
 if(ptrs.size===1)look(dx,dy);else if(ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pd)zoom(pd/d);pd=d}});
const up=e=>{const was=ptrs.has(e.pointerId);ptrs.delete(e.pointerId);if(was&&e.type==="pointerup"&&mv<8&&ptrs.size===0&&!fl){const id=pickAt(e);if(id){if(taken.has(id))tip("Seat "+id+" is already booked");else focus(id)}}};
cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
cv.addEventListener("wheel",e=>{e.preventDefault();zoom(1+Math.sign(e.deltaY)*.08)},{passive:false});
const KM={w:"f",arrowup:"f",s:"b",arrowdown:"b",a:"l",arrowleft:"l",d:"r",arrowright:"r"};
addEventListener("keydown",e=>{if(!root.isConnected||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;const k=KM[e.key.toLowerCase()];
 if(k&&mode==="walk"){K[k]=1;e.preventDefault()}else if(e.key==="Escape"){root.classList.remove("full");goTour();resize()}else if((e.key==="Enter"||e.key===" ")&&foc&&document.activeElement===cv){e.preventDefault();toggle(foc)}});
addEventListener("keyup",e=>{const k=KM[e.key.toLowerCase()];if(k)K[k]=0});
root.querySelectorAll(".pad [data-k]").forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();K[k]=1},off=()=>K[k]=0;b.addEventListener("pointerdown",on);["pointerup","pointerleave","pointercancel"].forEach(n=>b.addEventListener(n,off))});
root.addEventListener("click",e=>{const a=e.target.closest("[data-a]");if(!a)return;const v=a.dataset.a;
 if(v==="tour")goTour();else if(v==="walk")goWalk();else if(v==="pick"&&foc)toggle(foc);else if(v==="full"){root.classList.toggle("full");a.textContent=root.classList.contains("full")?"Exit full screen":"Full screen";resize()}});
// ---------- screen picture ----------
let pImg=null,pIdx=-2;
function drawScreen(){let name="CINEBOOK",idx=-1;try{name=movies[s.movie][0];idx=s.movie}catch(e){}
 if(idx!==pIdx){pIdx=idx;pImg=null;try{const im=new Image();im.onload=()=>{pImg=im};im.src=PIC[idx]}catch(e){}}
 const c=sTex.image.getContext("2d"),w=1024,h=430,t=tm;c.fillStyle="#03060e";c.fillRect(0,0,w,h);
 if(pImg){const z=1.12+.04*Math.sin(t*.2),sc=Math.max(w/pImg.naturalWidth,h/pImg.naturalHeight)*z,dw=pImg.naturalWidth*sc,dh=pImg.naturalHeight*sc;c.globalAlpha=.85;c.drawImage(pImg,(w-dw)/2,(h-dh)*.28,dw,dh);c.globalAlpha=1}
 else{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,"#0b2a6b");g.addColorStop(1,"#3a1066");c.fillStyle=g;c.fillRect(0,0,w,h)}
 const v=c.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,w*.62);v.addColorStop(0,"#0000");v.addColorStop(1,"#000c");c.fillStyle=v;c.fillRect(0,0,w,h);
 const b=c.createLinearGradient(0,h*.35,0,h);b.addColorStop(0,"#0000");b.addColorStop(1,"#000d");c.fillStyle=b;c.fillRect(0,0,w,h);
 const sw=c.createLinearGradient((t*220)%(w*2.2)-w*.6,0,(t*220)%(w*2.2),0);sw.addColorStop(0,"#fff0");sw.addColorStop(.5,"#ffffff1c");sw.addColorStop(1,"#fff0");c.fillStyle=sw;c.fillRect(0,0,w,h);
 c.textAlign="center";c.fillStyle="#bcd4ffd0";c.font="600 20px system-ui";c.fillText("IMAX  ·  NOW SHOWING",w/2,h-92);
 let fs=84;c.font=`900 ${fs}px Impact,system-ui`;const T=name.toUpperCase();while(c.measureText(T).width>w-120&&fs>24)c.font=`900 ${--fs}px Impact,system-ui`;
 c.shadowColor="#5ea0ff";c.shadowBlur=30;c.fillStyle="#f2f7ff";c.fillText(T,w/2,h-26);c.shadowBlur=0;
 sTex.needsUpdate=true;glow.color.setHSL(.6+.03*Math.sin(t*.4),.8,.65)}
// ---------- loop ----------
function resize(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1?78:62;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(root);
function frame(now){if(!root.isConnected){running=false;return}requestAnimationFrame(frame);const dt=Math.min((now-last)/1000||.016,.05);last=now;tm+=dt;
 if(fl){fl.t+=dt;const k=Math.min(fl.t/fl.dur,1),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cam.position.lerpVectors(fl.p0,fl.p,e);cam.position.y+=Math.sin(Math.PI*e)*fl.arc;cam.quaternion.copy(fl.q0).slerp(fl.q,e);if(k>=1){const f=fl;fl=null;f.end&&f.end();if(mode==="tour"){const o=tourPose();cam.position.copy(o.p);cam.quaternion.copy(o.q)}}}
 else if(mode==="tour"){if(!ptrs.size)az=CL(az+Math.sin(tm*.3)*dt*.05,-1.15,1.15);const o=tourPose();cam.position.lerp(o.p,Math.min(1,dt*10));cam.quaternion.slerp(o.q,Math.min(1,dt*10))}
 else{const f=K.f-K.b,r=K.r-K.l;if(f||r)step(f*3.2*dt,r*3.2*dt);
  if(ign>=0&&Math.abs(cam.position.z-ZR(ign))>.8)ign=-1;
  const ty=floorY(cam.position.z)+(sit?1.12:1.65);cam.position.y+=(ty-cam.position.y)*Math.min(1,dt*8);cam.rotation.set(pitch,yaw,0,"YXZ")}
 sTick+=dt;if(sTick>.1){sTick=0;drawScreen()}
 spot.intensity=1.7+.08*Math.sin(tm*13)+.05*Math.sin(tm*5.3);
 for(let i=0;i<N;i++){const v=dv[i];v[0]+=v[3]*dt*.4;v[1]+=Math.sin(tm+i)*dt*.02;if(v[0]>1)v[0]=0}dpos();
 if(foc)ring.scale.setScalar(1+.08*Math.sin(tm*4));
 R.render(scene,cam)}
// ---------- public mount ----------
let first=true,lastKey="",pend=null;app.addEventListener("click",e=>{const b=e.target.closest(".seat");if(b)pend=b.dataset.v},true);
window.CB3D={mount(hall){hall.prepend(root);taken=new Set(store.booked.get(key())||[]);foc=null;hov=null;
 const intro=first&&!matchMedia("(prefers-reduced-motion:reduce)").matches;
 if(first){first=false;const o=tourPose();if(intro){cam.position.set(8,10.5,18.2);tc.position.copy(cam.position);tc.lookAt(0,3,2);cam.quaternion.copy(tc.quaternion);fl={p0:cam.position.clone(),q0:cam.quaternion.clone(),p:o.p,q:o.q,t:0,dur:4,arc:0,end:null};tip("Welcome to IMAX · tap a seat",3500)}else{cam.position.copy(o.p);cam.quaternion.copy(o.q)}}
 else if(key()!==lastKey&&mode!=="tour"){goTour()}
 lastKey=key();
 paintAll();summary();hud();drawScreen();resize();if(pend){const id=pend;pend=null;if(!taken.has(id))setTimeout(()=>focus(id),60)}if(!running){running=true;last=performance.now();requestAnimationFrame(frame)}}};
})()}catch(e){window.CB3Derr=e.message;console.error("3D hall error",e)}
})();
