'use strict';
/* Moonlit Tank Battle - battle scene. Loaded after menu.js; talks to the menu through window.Moonlit. */
(()=>{
const W=1891,H=831;
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let scale=1,offX=0,offY=0,dpr=1,bg=null;

/* ---------- seeded rng ---------- */
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- terrain ---------- */
const PTS=[[-200,410],[0,408],[150,400],[290,396],[440,418],[600,452],[800,502],[1000,548],[1200,592],[1400,640],[1600,688],[1891,722],[2100,740]];
const G=new Float32Array(W+1);
(function(){for(let x=0;x<=W;x++){let i=1;while(PTS[i+1][0]<x)i++;const p0=PTS[i-1],p1=PTS[i],p2=PTS[i+1],p3=PTS[i+2]||p2;const t=(x-p1[0])/(p2[0]-p1[0]);const t2=t*t,t3=t2*t;G[x]=0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)}})();
const gy=x=>x>W?G[W]+(x-W)*0.15:G[Math.max(0,Math.round(x))];
const slope=x=>Math.atan2(gy(x+30)-gy(x-30),60);

/* ---------- helpers ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
const F=(s,w=700)=>`${w} ${s}px Rubik, "Arial Black", system-ui, sans-serif`;
function txt(c,s,x,y,size,col,align='left',w=700,stroke){c.font=F(size,w);c.textAlign=align;c.textBaseline='middle';if(stroke){c.lineWidth=stroke;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(s,x,y)}c.fillStyle=col;c.fillText(s,x,y)}

/* ---------- background render ---------- */
function pine(c,x,base,h,w,col,lite){
  c.fillStyle='#2a1d16';c.fillRect(x-w*0.06,base-h*0.18,w*0.12,h*0.2);
  const tiers=5;
  for(let i=0;i<tiers;i++){
    const ty=base-h*0.12-i*(h*0.17), tw=w*(1-i*0.17), th=h*0.3;
    c.fillStyle=col;c.beginPath();c.moveTo(x-tw/2,ty);c.lineTo(x,ty-th);c.lineTo(x+tw/2,ty);
    c.quadraticCurveTo(x,ty-th*0.18,x-tw/2,ty);c.fill();
    if(lite){c.fillStyle=lite;c.beginPath();c.moveTo(x,ty-th);c.lineTo(x+tw/2,ty);c.quadraticCurveTo(x+tw*0.2,ty-th*0.12,x+tw*0.05,ty-th*0.15);c.closePath();c.fill()}
  }
}
function mountains(c,r,col,baseY,amp,count,seedOff){
  c.fillStyle=col;c.beginPath();c.moveTo(0,H);c.lineTo(0,baseY);
  let x=0;while(x<W+100){const w=120+r()*220;const peak=baseY-amp*(0.4+r()*0.6);c.lineTo(x+w*0.5,peak);c.lineTo(x+w*0.75,peak+amp*0.15*r());x+=w;c.lineTo(x,baseY-amp*0.15*r())}
  c.lineTo(W,H);c.closePath();c.fill();
}
function cloud(c,x,y,s,col,lite){
  const blobs=[[0,0,1],[-0.9,0.25,0.7],[0.95,0.2,0.75],[-0.4,-0.35,0.75],[0.45,-0.3,0.8],[1.7,0.35,0.5],[-1.6,0.4,0.45]];
  c.fillStyle=col;blobs.forEach(b=>{c.beginPath();c.arc(x+b[0]*s,y+b[1]*s,b[2]*s,0,7);c.fill()});
  c.fillStyle=lite;blobs.forEach(b=>{c.beginPath();c.arc(x+b[0]*s,y+b[1]*s-b[2]*s*0.25,b[2]*s*0.75,Math.PI*1.1,Math.PI*1.9);c.fill()});
  c.fillStyle=col;c.fillRect(x-1.9*s,y+0.3*s,3.8*s,0.5*s);
}
function renderBG(){
  const k=Math.min(2,Math.max(1,scale*dpr));
  const b=document.createElement('canvas');b.width=Math.round(W*k);b.height=Math.round(H*k);
  const c=b.getContext('2d');c.scale(k,k);const r=rng(7);
  let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#081321');g.addColorStop(0.35,'#0f2840');g.addColorStop(0.6,'#1a4558');g.addColorStop(1,'#1c3f4c');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<140;i++){const x=r()*W,y=r()*380,s=r()*1.6+0.4;c.fillStyle=`rgba(220,235,255,${0.3+r()*0.7})`;c.beginPath();c.arc(x,y,s,0,7);c.fill()}
  [[588,45],[1288,37],[1538,45],[680,80],[1370,78]].forEach(p=>{c.fillStyle='#fff';c.beginPath();c.arc(p[0],p[1],2.4,0,7);c.fill()});
  // moon
  g=c.createRadialGradient(1425,148,30,1425,148,150);g.addColorStop(0,'rgba(190,225,255,.35)');g.addColorStop(1,'rgba(190,225,255,0)');c.fillStyle=g;c.fillRect(1250,0,350,320);
  g=c.createRadialGradient(1410,130,5,1425,148,46);g.addColorStop(0,'#f4f8f8');g.addColorStop(1,'#bccdd3');c.fillStyle=g;c.beginPath();c.arc(1425,148,45,0,7);c.fill();
  [[1408,130,9],[1440,160,7],[1418,170,5],[1446,132,5],[1398,155,4],[1430,118,4]].forEach(q=>{c.fillStyle='rgba(140,165,175,.45)';c.beginPath();c.arc(q[0],q[1],q[2],0,7);c.fill()});
  // clouds
  cloud(c,1560,185,38,'#264d68','#33617f');cloud(c,1230,245,34,'#234863','#2f5b78');cloud(c,560,262,30,'#21445e','#2d5874');cloud(c,170,300,26,'#1f405a','#2a526d');
  // mountains
  mountains(c,r,'#23465f',360,150,0);
  mountains(c,r,'#1d3d53',420,120,0);
  // far tree line
  for(let x=-20;x<W+40;x+=16+r()*14){const base=470+r()*30;pine(c,x,base,70+r()*70,34+r()*18,'#18374a',null)}
  c.fillStyle='#18374a';c.fillRect(0,480,W,H);
  // near tree line
  for(let x=380;x<W+40;x+=24+r()*26){const base=520+r()*40+(x>1200?20:0);pine(c,x,base,140+r()*130,60+r()*30,'#143041','#1b3b4d')}
  c.fillStyle='#143041';c.fillRect(380,520,W,H);
  // watchtower
  c.strokeStyle='#0e2230';c.lineWidth=7;
  [[1782,340,1768,520],[1842,340,1858,520]].forEach(l=>{c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);c.stroke()});
  c.lineWidth=4;[[1776,380,1852,430],[1852,380,1776,430],[1772,440,1856,500],[1856,440,1772,500]].forEach(l=>{c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);c.stroke()});
  c.fillStyle='#0f2432';c.fillRect(1766,300,92,46);c.fillRect(1760,340,104,8);
  c.beginPath();c.moveTo(1754,302);c.lineTo(1812,268);c.lineTo(1870,302);c.fill();
  c.fillStyle='#e9a23a';c.fillRect(1795,309,12,15);c.fillRect(1813,309,12,15);
  g=c.createRadialGradient(1810,316,2,1810,316,40);g.addColorStop(0,'rgba(240,170,60,.25)');g.addColorStop(1,'rgba(240,170,60,0)');c.fillStyle=g;c.fillRect(1770,276,80,80);
  // wire
  c.strokeStyle='rgba(10,25,35,.8)';c.lineWidth=1.5;c.beginPath();c.moveTo(1620,345);c.quadraticCurveTo(1700,380,1770,350);c.stroke();
  // big foreground pines (left)
  [[68,430,300,150],[248,410,190,110],[-30,440,240,120],[345,405,150,80],[1600,470,230,110],[1690,480,180,90]].forEach(p=>pine(c,p[0],p[1],p[2],p[3],'#1b4538','#276049'));
  // ground body
  c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=4)c.lineTo(x,G[x]);c.lineTo(W,H);c.closePath();
  g=c.createLinearGradient(0,400,0,H);g.addColorStop(0,'#24292c');g.addColorStop(1,'#15181a');c.fillStyle=g;c.fill();
  c.save();c.clip();
  for(let i=0;i<520;i++){const x=r()*W,y=gy(x)+20+r()*(H-gy(x));const s=6+r()*22;
    c.fillStyle=r()<0.5?'#2d3236':'#1a1d20';c.beginPath();c.ellipse(x,y,s,s*0.6,r()*3,0,7);c.fill();
    c.fillStyle='rgba(255,255,255,.035)';c.beginPath();c.ellipse(x-s*0.2,y-s*0.2,s*0.6,s*0.3,0,0,7);c.fill()}
  c.restore();
  // grass band
  c.beginPath();for(let x=0;x<=W;x+=4)c.lineTo(x,G[x]-4);for(let x=W;x>=0;x-=4)c.lineTo(x,G[x]+16);c.closePath();c.fillStyle='#2f6e2e';c.fill();
  c.beginPath();for(let x=0;x<=W;x+=4)c.lineTo(x,G[x]-5);for(let x=W;x>=0;x-=4)c.lineTo(x,G[x]+3);c.closePath();c.fillStyle='#4fa23d';c.fill();
  for(let x=0;x<W;x+=3){const h=4+r()*14,y=G[x]+1;c.fillStyle=['#3d8f35','#5fb446','#74c64e','#2f7a2c'][Math.floor(r()*4)];
    c.beginPath();c.moveTo(x-2,y);c.lineTo(x+(r()-0.5)*6,y-h);c.lineTo(x+2,y);c.fill()}
  bg=b;
}

/* ---------- tank drawing ---------- */
const GREEN={body:'#5f7b49',lite:'#7d9a62',dark:'#3f5432',line:'#1d2617'};
const BROWN={body:'#8a6446',lite:'#a77e5c',dark:'#5e412c',line:'#24170e'};
const BLUE={body:'#56748e',lite:'#85a8c5',dark:'#344c64',line:'#162332'};
function tankPose(t){if(t.mini)return{a:0,y:0};const a=slope(t.x);return{a,y:gy(t.x)+2}}
function barrelPivot(t){const{a,y}=tankPose(t);const lx=24*t.face,ly=-62;return{x:t.x+lx*Math.cos(a)-ly*Math.sin(a),y:y+lx*Math.sin(a)+ly*Math.cos(a)}}
function drawTank(c,t){
  const{a,y}=tankPose(t),P=t.dead?{body:'#2e2b28',lite:'#3c3834',dark:'#1d1b19',line:'#0c0b0a'}:t.pal;
  c.save();c.translate(t.x,y);c.rotate(a);c.scale(t.face,1);
  c.lineJoin='round';c.lineWidth=3;c.strokeStyle=P.line;
  // barrel
  let la=t.face===1?t.barrel-a:Math.PI-(t.barrel-a);
  c.save();c.translate(24,-62);c.rotate(la);
  c.fillStyle=P.dark;rr(c,0,-4.5,92-(t.recoil||0)*14,9,3);c.fill();c.stroke();
  c.fillStyle=P.body;c.fillRect(86-(t.recoil||0)*14,-6.5,12,13);c.strokeRect(86-(t.recoil||0)*14,-6.5,12,13);
  c.restore();
  // tracks
  c.fillStyle='#2a2a2a';rr(c,-80,-30,160,30,15);c.fill();c.stroke();
  c.strokeStyle='#444';c.lineWidth=2;for(let i=-72;i<=72;i+=8){c.beginPath();c.moveTo(i,-1);c.lineTo(i,-4);c.stroke()}
  c.strokeStyle=P.line;c.lineWidth=2.5;
  for(let i=0;i<7;i++){const wx=-60+i*20;c.fillStyle='#c9ccca';c.beginPath();c.arc(wx,-13,9,0,7);c.fill();c.stroke();c.fillStyle='#55595a';c.beginPath();c.arc(wx,-13,3.5,0,7);c.fill()}
  c.fillStyle='#c9ccca';[-74,74].forEach(wx=>{c.beginPath();c.arc(wx,-18,6,0,7);c.fill();c.stroke()});
  c.lineWidth=3;
  // side skirt + hull
  c.fillStyle=P.dark;c.beginPath();c.moveTo(-86,-24);c.lineTo(90,-24);c.lineTo(86,-34);c.lineTo(-84,-34);c.closePath();c.fill();c.stroke();
  c.fillStyle=P.body;c.beginPath();c.moveTo(-80,-34);c.lineTo(84,-34);c.lineTo(72,-50);c.lineTo(-74,-50);c.closePath();c.fill();c.stroke();
  c.fillStyle=P.lite;c.fillRect(-70,-49,138,4);
  // rivets
  c.fillStyle=P.line;for(let i=-70;i<=70;i+=14){c.beginPath();c.arc(i,-29,1.4,0,7);c.fill()}
  // turret
  c.fillStyle=P.body;c.beginPath();c.moveTo(-44,-50);c.lineTo(40,-50);c.lineTo(34,-70);c.lineTo(-34,-73);c.closePath();c.fill();c.stroke();
  c.fillStyle=P.lite;c.beginPath();c.moveTo(-32,-71);c.lineTo(32,-68);c.lineTo(34,-64);c.lineTo(-36,-66);c.closePath();c.fill();
  c.fillStyle=P.dark;rr(c,-18,-82,26,10,3);c.fill();c.stroke();
  c.strokeStyle=P.line;c.lineWidth=2;c.beginPath();c.moveTo(-28,-82);c.lineTo(-30,-98);c.stroke();
  c.fillStyle=P.dark;c.fillRect(-56,-46,14,10);c.strokeRect(-56,-46,14,10);
  c.restore();
}

/* ---------- state ---------- */
let S;
let active=false;
const CFG={mode:'deathmatch',skin:'green',he:0,aim:true,sound:true,level:1,name:'Commander'};
const MODE_TIME={deathmatch:165,endurance:240,blitz:90};
function reset(){
  const total=MODE_TIME[CFG.mode]||165;
  S={state:'play',time:total,total,recorded:false,reward:0,kills:0,hitsTaken:0,shake:0,
    player:{x:485,face:1,pal:CFG.skin==='desert'?BROWN:CFG.skin==='blue'?BLUE:GREEN,hp:100,barrel:-0.12,recoil:0,reload:1,shield:0},
    enemies:[{x:805,x0:805},{x:1040,x0:1040},{x:2040,x0:1330,wait:7}].map((e,i)=>({...e,face:-1,pal:BROWN,hp:100,barrel:Math.PI+0.2,recoil:0,cd:2.5+i*1.3+Math.random(),dir:Math.random()<.5?1:-1,mt:2,flash:0,dead:false})),
    ammo:{ap:Infinity,he:1+2*CFG.he,heMax:6+2*CFG.he,heRegen:0,sel:'ap'},abil:{rep:3,sh:2,air:1},
    shells:[],parts:[],texts:[],decals:[],strikes:[],auto:CFG.aim!==false,aim:{x:805,y:480},keys:{},held:{},toast:4.5,sfx:CFG.sound};
}
// The third hostile starts off-screen on the slope (wait timer) and rolls in as a reinforcement.
reset();


/* ---------- audio ---------- */
let AC=null;
function audio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
function boom(vol=0.5,low=400,dur=0.6){if(!AC||!S.sfx)return;const n=AC.sampleRate*dur,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.5);const s=AC.createBufferSource();s.buffer=b;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=low;const g=AC.createGain();g.gain.value=vol;s.connect(f);f.connect(g);g.connect(AC.destination);s.start()}
function blip(freq=600,dur=0.12,vol=0.15){if(!AC||!S.sfx)return;const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=freq;o.type='triangle';g.gain.setValueAtTime(vol,AC.currentTime);g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur)}

/* ---------- physics ---------- */
const GRAV=700;
function solve(sx,sy,tx,ty,v){const dx=tx-sx,dy=sy-ty,ax=Math.abs(dx)||1;const disc=v**4-GRAV*(GRAV*ax*ax+2*dy*v*v);let th=disc<0?Math.PI/4:Math.atan((v*v-Math.sqrt(disc))/(GRAV*ax));return dx>=0?-th:Math.PI+th}
function fire(t,type,targetAngle){
  const p=barrelPivot(t),a=targetAngle??t.barrel;const v=type==='ap'?1500:type==='he'?820:1000;
  const mx=p.x+Math.cos(a)*100,my=p.y+Math.sin(a)*100;
  S.shells.push({x:mx,y:my,vx:Math.cos(a)*v,vy:Math.sin(a)*v,type,owner:t,trail:[]});
  t.recoil=1;
  for(let i=0;i<10;i++)S.parts.push({x:mx,y:my,vx:Math.cos(a)*(80+Math.random()*160)+(Math.random()-.5)*80,vy:Math.sin(a)*(80+Math.random()*160)+(Math.random()-.5)*80,life:0.25+Math.random()*0.2,max:0.45,size:8+Math.random()*10,kind:'fire'});
  for(let i=0;i<6;i++)S.parts.push({x:mx,y:my,vx:Math.cos(a)*40+(Math.random()-.5)*40,vy:-20-Math.random()*30,life:1+Math.random()*.6,max:1.6,size:10+Math.random()*10,kind:'smoke'});
  boom(type==='ap'?0.35:0.4,type==='ap'?1600:900,0.35);
}
function explode(x,y,radius,dmg,owner){
  S.shake=Math.min(18,S.shake+radius/7);boom(0.6,500,0.8);
  for(let i=0;i<28;i++){const a=Math.random()*Math.PI*2,s=Math.random()*radius*3;S.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:.35+Math.random()*.35,max:.7,size:10+Math.random()*radius*0.3,kind:'fire'})}
  for(let i=0;i<14;i++){const a=-Math.PI*Math.random(),s=100+Math.random()*260;S.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1+Math.random(),max:2,size:3+Math.random()*4,kind:'dirt',g:true})}
  for(let i=0;i<14;i++)S.parts.push({x:x+(Math.random()-.5)*radius,y:y-Math.random()*20,vx:(Math.random()-.5)*40,vy:-30-Math.random()*50,life:1.5+Math.random(),max:2.5,size:16+Math.random()*20,kind:'smoke'});
  if(Math.abs(y-gy(x))<30)S.decals.push({x,y:gy(x)+4,r:radius*0.45});
  [S.player,...S.enemies].forEach(t=>{if(t.dead||t===owner)return;const{y:ty}=tankPose(t);const d=Math.hypot(t.x-x,(ty-45)-y);if(d<radius+60){const f=Math.max(0.35,1-Math.max(0,d-55)/(radius+10));hurt(t,Math.round(dmg*f))}});
}
function hurt(t,d){
  if(t.dead)return;
  if(t===S.player){if(t.shield>0){S.texts.push({x:t.x,y:gy(t.x)-120,t:1,s:'BLOCKED',c:'#7cc3ff'});return}S.hitsTaken++}
  t.hp=Math.max(0,t.hp-d);t.flash=0.15;S.texts.push({x:t.x+(Math.random()-.5)*30,y:gy(t.x)-120,t:1,s:'-'+d,c:t===S.player?'#ff5a5a':'#ffd23a'});
  if(t.hp<=0){t.dead=true;const{y}=tankPose(t);explode2(t.x,y-40);if(t!==S.player){S.kills++;}}
}
function explode2(x,y){S.shake=20;boom(0.9,300,1.4);for(let i=0;i<60;i++){const a=Math.random()*Math.PI*2,s=Math.random()*380;S.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-120,life:.5+Math.random()*.5,max:1,size:14+Math.random()*24,kind:'fire'})}for(let i=0;i<30;i++)S.parts.push({x:x+(Math.random()-.5)*80,y,vx:(Math.random()-.5)*60,vy:-40-Math.random()*80,life:2+Math.random()*2,max:4,size:22+Math.random()*30,kind:'smoke'})}

/* ---------- abilities ---------- */
function useAbil(k){
  if(S.state!=='play')return;const A=S.abil,P=S.player;
  if(k==='rep'&&A.rep>0&&P.hp<100){A.rep--;P.hp=Math.min(100,P.hp+35);blip(880,.25);S.texts.push({x:P.x,y:gy(P.x)-130,t:1.2,s:'+35 HP',c:'#6dff7a'});for(let i=0;i<20;i++)S.parts.push({x:P.x+(Math.random()-.5)*140,y:gy(P.x)-Math.random()*80,vx:0,vy:-60-Math.random()*60,life:1,max:1,size:4,kind:'heal'})}
  else if(k==='sh'&&A.sh>0&&P.shield<=0){A.sh--;P.shield=6;blip(520,.3)}
  else if(k==='air'&&A.air>0){if(!S.enemies.some(e=>!e.dead)){blip(160,.12,.1);return}A.air--;blip(300,.4,.2);S.texts.push({x:P.x,y:gy(P.x)-130,t:1.2,s:'AIRSTRIKE INBOUND',c:'#ffb347'});S.enemies.filter(e=>!e.dead).forEach((e,i)=>{for(let j=0;j<3;j++)S.strikes.push({x:e.x+(j-1)*40,y:-60-j*120-i*80,vy:300,delay:0.6+j*0.15+i*0.2})})}
  else blip(160,.12,.1);
}
function switchAmmo(t){if(S.ammo.sel!==t){S.ammo.sel=t;blip(700,.06,.08)}}
function tryFire(){
  const P=S.player;if(S.state!=='play'||P.dead||P.reload<1)return;
  const t=S.ammo.sel;
  if(t==='he'){if(S.ammo.he<=0){blip(160,.12,.1);switchAmmo('ap');return}S.ammo.he--}else{if(S.ammo.ap<=0)return;S.ammo.ap--}
  fire(P,t);P.reload=0;P.reloadTime=t==='ap'?0.85:1.6;
}

/* ---------- update ---------- */
function update(dt){
  if(S.toast>0)S.toast-=dt;
  [S.player,...S.enemies].forEach(t=>{t.recoil=Math.max(0,(t.recoil||0)-dt*5);t.flash=Math.max(0,(t.flash||0)-dt)});
  const P=S.player;
  if(S.state!=='play'){updParts(dt);return}
  S.time-=dt;if(S.time<=0){S.time=0;S.state='lose';S.why='TIME UP'}
  // movement
  const mv=(S.keys.ArrowRight||S.keys.KeyD||S.held.right?1:0)-(S.keys.ArrowLeft||S.keys.KeyA||S.held.left?1:0);
  if(!P.dead&&mv){const front=Math.min(...S.enemies.filter(e=>!e.dead).map(e=>e.x),1700)-190;P.x=Math.max(90,Math.min(front,P.x+mv*130*dt))}
  P.shield=Math.max(0,P.shield-dt);
  // aim
  const alive=S.enemies.filter(e=>!e.dead);
  if(S.auto&&alive.length){let n=alive.reduce((a,b)=>Math.abs(a.x-P.x)<Math.abs(b.x-P.x)?a:b);S.aim={x:n.x,y:tankPose(n).y-40}}
  const pv=barrelPivot(P);const v=S.ammo.sel==='ap'?1500:820;
  let want=solve(pv.x,pv.y,S.aim.x,S.aim.y,v);want=Math.max(-1.15,Math.min(0.25,want));
  P.barrel+=(want-P.barrel)*Math.min(1,dt*8);
  if(P.reload<1)P.reload=Math.min(1,P.reload+dt/(P.reloadTime||1));
  if(S.held.fire||S.keys.Space)tryFire();
  S.ammo.heRegen+=dt;if(S.ammo.heRegen>12){S.ammo.heRegen=0;if(S.ammo.he<S.ammo.heMax)S.ammo.he++}
  // enemies
  alive.forEach(e=>{
    if(e.wait>0){e.wait-=dt;return}
    if(e.x>e.x0+60){e.x-=70*dt;const p=barrelPivot(e);e.barrel=Math.PI+0.1;return}
    e.mt-=dt;if(e.mt<=0){e.mt=1.5+Math.random()*2.5;e.dir=Math.random()<.35?0:(Math.random()<.5?1:-1)}
    const nx=e.x+e.dir*35*dt;if(Math.abs(nx-e.x0)<70&&nx>P.x+200)e.x=nx;
    const p=barrelPivot(e);let w=solve(p.x,p.y,P.x,tankPose(P).y-40,1000);e.barrel+=(w-e.barrel)*Math.min(1,dt*3);
    e.cd-=dt;if(e.cd<=0&&!P.dead){e.cd=3+Math.random()*2.5;fire(e,'en',e.barrel+(Math.random()-.5)*0.09)}
  });
  // shells
  for(let i=S.shells.length-1;i>=0;i--){const s=S.shells[i];
    s.trail.push([s.x,s.y]);if(s.trail.length>8)s.trail.shift();
    const steps=3;let hit=false;
    for(let k=0;k<steps&&!hit;k++){s.vy+=GRAV*dt/steps;s.x+=s.vx*dt/steps;s.y+=s.vy*dt/steps;
      for(const t of [P,...S.enemies]){if(t===s.owner||t.dead)continue;const{y:ty,a}=tankPose(t);if(Math.abs(s.x-t.x)<78&&s.y>ty-80&&s.y<ty+5){hit=true;
        if(s.type==='ap'){hurt(t,28+Math.round(Math.random()*6));explode(s.x,s.y,28,0,s.owner)}else if(s.type==='he')explode(s.x,s.y,95,62,s.owner);else explode(s.x,s.y,55,9+Math.round(Math.random()*5),s.owner);break}}
      if(!hit&&(s.x<-50||s.x>W+50||s.y>H+50)){hit=true}
      else if(!hit&&s.x>=0&&s.x<=W&&s.y>=gy(s.x)){hit=true;explode(s.x,gy(s.x),s.type==='he'?95:s.type==='ap'?34:55,s.type==='he'?62:s.type==='ap'?14:9,s.owner)}
    }
    if(hit)S.shells.splice(i,1);
  }
  // airstrike
  for(let i=S.strikes.length-1;i>=0;i--){const b=S.strikes[i];if(b.delay>0){b.delay-=dt;continue}b.vy+=900*dt;b.y+=b.vy*dt;if(b.y>=gy(b.x)-20){explode(b.x,gy(b.x)-10,80,30,P);S.strikes.splice(i,1)}}
  updParts(dt);
  if(P.dead&&S.state==='play'){S.state='lose';S.why='TANK DESTROYED'}
  if(!alive.length&&S.state==='play'&&S.enemies.every(e=>e.dead)){S.state='win'}
}
function updParts(dt){
  for(let i=S.parts.length-1;i>=0;i--){const p=S.parts[i];p.life-=dt;if(p.life<=0){S.parts.splice(i,1);continue}
    p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.kind==='dirt'){p.vy+=900*dt}else if(p.kind==='fire'){p.vx*=0.9;p.vy*=0.9}else{p.vx*=0.98;p.vy*=0.99}}
  for(let i=S.texts.length-1;i>=0;i--){const t=S.texts[i];t.t-=dt;t.y-=40*dt;if(t.t<=0)S.texts.splice(i,1)}
  S.shake*=Math.pow(0.02,dt);
  // wreck smoke
  [S.player,...S.enemies].forEach(t=>{if(t.dead&&Math.random()<dt*8){const{y}=tankPose(t);S.parts.push({x:t.x+(Math.random()-.5)*40,y:y-50,vx:(Math.random()-.5)*20,vy:-40-Math.random()*30,life:2.5,max:2.5,size:14+Math.random()*14,kind:'smoke'})}});
}

/* ---------- HUD drawing ---------- */
function panel(c,x,y,w,h,r,fill='rgba(14,24,34,.88)',stroke='rgba(120,150,170,.35)'){rr(c,x,y,w,h,r);c.fillStyle=fill;c.fill();c.lineWidth=2;c.strokeStyle=stroke;c.stroke()}
function gear(c,x,y){c.save();c.translate(x,y);c.fillStyle='#d9e0e6';c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4;c.save();c.rotate(a);c.fillRect(-5,-19,10,9);c.restore()}c.arc(0,0,13,0,7);c.fill();c.fillStyle='#1b2733';c.beginPath();c.arc(0,0,5.5,0,7);c.fill();c.restore()}
function bulletIcon(c,x,y,s,rot,col='#f6b21c',dark='#8a5a00'){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
  c.fillStyle=col;c.strokeStyle=dark;c.lineWidth=2/s*1.5;c.beginPath();c.moveTo(-6,14);c.lineTo(-6,-4);c.quadraticCurveTo(-6,-16,0,-22);c.quadraticCurveTo(6,-16,6,-4);c.lineTo(6,14);c.closePath();c.fill();
  c.fillStyle=dark;c.fillRect(-7,14,14,5);c.fillStyle='rgba(255,255,255,.45)';c.fillRect(-4,-6,2.5,18);c.restore()}
function rocketIcon(c,x,y,s,rot){c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
  c.fillStyle='#e0322f';c.beginPath();c.moveTo(-6,12);c.lineTo(-13,20);c.lineTo(-6,20);c.fill();c.beginPath();c.moveTo(6,12);c.lineTo(13,20);c.lineTo(6,20);c.fill();
  c.fillStyle='#f2f4f6';c.beginPath();c.moveTo(-6,20);c.lineTo(-6,-4);c.quadraticCurveTo(0,-16,6,-4);c.lineTo(6,20);c.closePath();c.fill();
  c.fillStyle='#e0322f';c.beginPath();c.moveTo(-6,-2);c.quadraticCurveTo(0,-26,6,-2);c.quadraticCurveTo(0,-8,-6,-2);c.fill();c.beginPath();c.moveTo(-6,-4);c.quadraticCurveTo(0,-24,6,-4);c.closePath();c.fill();
  c.fillStyle='#b8c0c8';c.fillRect(-6,6,12,3);c.restore()}
function wrench(c,x,y,col){c.save();c.translate(x,y);c.rotate(-Math.PI/4);c.fillStyle=col;rr(c,-5,-4,10,30,4);c.fill();c.beginPath();c.arc(0,-12,12,0,7);c.fill();c.fillStyle='#16231b';c.beginPath();c.moveTo(-4.5,-28);c.lineTo(4.5,-28);c.lineTo(4,-14);c.lineTo(-4,-14);c.fill();c.restore()}
function shieldIcon(c,x,y){c.save();c.translate(x,y);let g=c.createLinearGradient(0,-24,0,24);g.addColorStop(0,'#5aa8ff');g.addColorStop(1,'#1d5fd0');c.fillStyle=g;c.strokeStyle='#bfe0ff';c.lineWidth=3;
  c.beginPath();c.moveTo(0,-24);c.quadraticCurveTo(12,-16,22,-17);c.quadraticCurveTo(24,10,0,25);c.quadraticCurveTo(-24,10,-22,-17);c.quadraticCurveTo(-12,-16,0,-24);c.closePath();c.fill();c.stroke();
  c.fillStyle='rgba(255,255,255,.3)';c.beginPath();c.moveTo(0,-19);c.quadraticCurveTo(-10,-12,-17,-13);c.quadraticCurveTo(-17,6,0,18);c.closePath();c.fill();c.restore()}
function targetIcon(c,x,y,col){c.save();c.translate(x,y);c.strokeStyle=col;c.lineWidth=3.5;c.beginPath();c.arc(0,0,22,0,7);c.stroke();c.beginPath();c.arc(0,0,12,0,7);c.stroke();c.fillStyle=col;c.beginPath();c.arc(0,0,4.5,0,7);c.fill();
  [[0,-28,0,-17],[0,17,0,28],[-28,0,-17,0],[17,0,28,0]].forEach(l=>{c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);c.stroke()});c.restore()}
function crosshair(c,x,y,col){c.save();c.translate(x,y);c.strokeStyle=col;c.lineWidth=5;c.beginPath();c.arc(0,0,28,0,7);c.stroke();c.lineWidth=5;
  [[0,-42,0,-14],[0,14,0,42],[-42,0,-14,0],[14,0,42,0]].forEach(l=>{c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(l[2],l[3]);c.stroke()});c.fillStyle=col;c.beginPath();c.arc(0,0,5,0,7);c.fill();c.restore()}

const MM=[[730,140],[760,110],[790,62],[810,42],[838,63],[855,72],[872,82],[900,100],[922,108],[935,124],[960,133],[990,127],[1020,118],[1050,115],[1080,108],[1110,96],[1140,88],[1160,82]];
function mmY(x){for(let i=0;i<MM.length-1;i++){if(x>=MM[i][0]&&x<=MM[i+1][0]){const t=(x-MM[i][0])/(MM[i+1][0]-MM[i][0]);return MM[i][1]+(MM[i+1][1]-MM[i][1])*t}}return 120}
const toMM=wx=>Math.max(812,Math.min(1140,753+wx*0.175));

function drawHUD(c){
  const P=S.player,pressed=S.held;
  // gear
  c.beginPath();c.arc(57,50,33,0,7);c.fillStyle='rgba(20,30,42,.9)';c.fill();c.lineWidth=2;c.strokeStyle='rgba(120,150,170,.35)';c.stroke();gear(c,57,50);
  // player card
  panel(c,200,22,242,78,14);
  rr(c,117,22,92,78,14);let g=c.createLinearGradient(0,22,0,100);g.addColorStop(0,'#3fd06a');g.addColorStop(1,'#14843b');c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#0d4a22';c.stroke();
  c.save();rr(c,117,22,92,78,14);c.clip();c.translate(163,78);c.scale(0.38,0.38);drawTank(c,{x:0,mini:1,face:1,pal:{body:'#5ea65a',lite:'#8fd07f',dark:'#3b7a3a',line:'#164d1f'},barrel:-0.04,recoil:0,dead:false});c.restore();
  // patch tankPose for mini (uses gy at x=0) – compensated by translate
  txt(c,'M1A2_E VIPER',227,48,24,'#f2f6f8','left',700);txt(c,'Lv. '+CFG.level,227,77,19,'#d5dde3','left',600);
  // HP/Ammo
  panel(c,117,103,380,74,14);
  c.fillStyle='#43d153';c.beginPath();c.moveTo(143,128);c.bezierCurveTo(130,116,134,108,143,113);c.bezierCurveTo(152,108,156,116,143,128);c.fill();
  txt(c,'HP',163,121,18,'#f2f6f8','left',700);
  bar(c,205,112,218,17,P.hp/100,['#5be36a','#22a83a']);txt(c,Math.round(P.hp)+'%',485,121,19,'#f2f6f8','right',700);
  bulletIcon(c,142,157,0.6,Math.PI/4);txt(c,'Ammo',163,157,18,'#f2f6f8','left',700);
  bar(c,225,148,192,17,P.reload,['#ffd23a','#f08c12']);txt(c,Math.round(P.reload*100)+'%',485,157,19,'#f2f6f8','right',700);
  // minimap
  c.save();c.beginPath();c.moveTo(730,25);c.lineTo(1180,25);c.lineTo(1150,150);c.lineTo(750,150);c.closePath();c.fillStyle='rgba(10,30,26,.92)';c.fill();c.lineWidth=3;c.strokeStyle='rgba(90,140,120,.5)';c.stroke();c.clip();
  c.strokeStyle='rgba(60,160,110,.18)';c.lineWidth=1;for(let x=730;x<1180;x+=22){c.beginPath();c.moveTo(x,25);c.lineTo(x,150);c.stroke()}for(let y=35;y<150;y+=20){c.beginPath();c.moveTo(730,y);c.lineTo(1180,y);c.stroke()}
  c.beginPath();c.moveTo(MM[0][0],150);MM.forEach(p=>c.lineTo(p[0],p[1]));c.lineTo(1170,150);c.closePath();g=c.createLinearGradient(0,40,0,150);g.addColorStop(0,'rgba(40,160,90,.55)');g.addColorStop(1,'rgba(20,90,50,.25)');c.fillStyle=g;c.fill();
  c.beginPath();MM.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineWidth=3;c.strokeStyle='#36e07a';c.stroke();
  c.strokeStyle='rgba(255,200,40,.7)';c.lineWidth=2;c.beginPath();c.moveTo(810,40);c.lineTo(810,150);c.stroke();
  // flag
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#173a2a':'#dfffe0';c.fillRect(1110+i*6,103+j*6,6,6)}
  c.restore();
  const dot=(x,col)=>{c.beginPath();c.arc(x,mmY(x)-3,6,0,7);c.fillStyle=col;c.fill();c.lineWidth=1.5;c.strokeStyle='rgba(0,0,0,.4)';c.stroke()};
  S.enemies.forEach(e=>{if(!e.dead)dot(toMM(e.x),'#ff2b3b')});dot(toMM(P.x),'#33ff8a');
  c.beginPath();c.arc(810,41,6,0,7);c.fillStyle='#33ff8a';c.fill();
  // score badges
  c.beginPath();c.moveTo(712,28);c.lineTo(798,28);c.lineTo(782,74);c.lineTo(720,74);c.closePath();g=c.createLinearGradient(0,28,0,74);g.addColorStop(0,'#16a35a');g.addColorStop(1,'#0b6b38');c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#0a3f24';c.stroke();
  txt(c,String(S.kills),752,51,30,'#fff','center',800);
  c.beginPath();c.moveTo(1094,28);c.lineTo(1180,28);c.lineTo(1170,74);c.lineTo(1108,74);c.closePath();g=c.createLinearGradient(0,28,0,74);g.addColorStop(0,'#c42033');g.addColorStop(1,'#7e0f1d');c.fillStyle=g;c.fill();c.strokeStyle='#4a0810';c.stroke();
  txt(c,String(S.hitsTaken),1137,51,30,'#ff8a8a','center',800);
  // timer
  rr(c,847,150,198,36,12);c.fillStyle='rgba(12,22,30,.95)';c.fill();c.lineWidth=2;c.strokeStyle='rgba(120,150,170,.3)';c.stroke();
  const m=Math.floor(S.time/60),s=Math.floor(S.time%60);txt(c,'TIME',907,168,19,'#f2f6f8','center',700);txt(c,`0${m}:${String(s).padStart(2,'0')}`,977,168,19,S.time<30?'#ff6a6a':'#f2f6f8','center',700);
  // hostiles
  c.beginPath();c.moveTo(1612,28);c.lineTo(1772,28);c.lineTo(1755,110);c.lineTo(1598,110);c.closePath();c.fillStyle='rgba(14,24,34,.9)';c.fill();c.lineWidth=2;c.strokeStyle='rgba(120,150,170,.35)';c.stroke();
  txt(c,'HOSTILES',1685,50,19,'#cfd8df','center',700);const left=S.enemies.filter(e=>!e.dead).length;
  txt(c,`${left}`,1657,85,32,'#ff3448','center',800);txt(c,'/',1682,85,30,'#ff3448','center',700);txt(c,String(S.enemies.length),1708,85,32,'#ff3448','center',800);
  // pause
  c.beginPath();c.arc(1832,60,40,0,7);c.fillStyle='rgba(14,24,34,.92)';c.fill();c.lineWidth=2.5;c.strokeStyle='rgba(150,175,195,.45)';c.stroke();
  c.fillStyle='#fff';rr(c,1815,43,12,34,3);c.fill();rr(c,1837,43,12,34,3);c.fill();
  // move buttons
  [[45,593,217,162,-1],[285,593,215,162,1]].forEach(b=>{const on=b[4]<0?(pressed.left||S.keys.ArrowLeft||S.keys.KeyA):(pressed.right||S.keys.ArrowRight||S.keys.KeyD);
    rr(c,b[0],b[1],b[2],b[3],34);g=c.createLinearGradient(0,b[1],0,b[1]+b[3]);g.addColorStop(0,on?'rgba(95,120,140,.75)':'rgba(70,88,104,.6)');g.addColorStop(1,on?'rgba(55,72,88,.8)':'rgba(38,50,62,.65)');c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='rgba(150,175,195,.5)';c.stroke();
    const cx=b[0]+b[2]/2,cy=b[1]+b[3]/2;c.save();c.translate(cx,cy);c.scale(b[4],1);c.fillStyle='#9fb3c4';c.strokeStyle='#cbd8e2';c.lineWidth=2;
    c.beginPath();c.moveTo(-22,-36);c.lineTo(18,-2);c.quadraticCurveTo(21,0,18,2);c.lineTo(-22,36);c.quadraticCurveTo(-12,0,-22,-36);c.closePath();c.fill();c.restore()});
  // ability buttons
  const ab=[[803,'rep','#2fbf54','#1a6b33',S.abil.rep],[926,'sh','#2f7fe0','#1a3f78',S.abil.sh],[1049,'air','#f0a020','#7a4a10',S.abil.air]];
  ab.forEach(b=>{const x=b[0],y=682;const off=b[4]<=0;c.save();if(off)c.globalAlpha=0.45;
    rr(c,x,y,92,108,18);g=c.createLinearGradient(0,y,0,y+108);g.addColorStop(0,'#1d2a36');g.addColorStop(1,'#121a22');c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle=b[3];c.stroke();
    rr(c,x+4,y+4,84,4,2);c.fillStyle=b[2];c.globalAlpha*=0.6;c.fill();c.globalAlpha=off?0.45:1;
    if(b[1]==='rep')wrench(c,x+46,y+40,'#3fd55e');else if(b[1]==='sh')shieldIcon(c,x+46,y+38);else targetIcon(c,x+46,y+38,'#f0a020');
    txt(c,String(b[4]),x+46,y+90,24,'#fff','center',700);c.restore()});
  if(P.shield>0){c.save();rr(c,926,682,92,108,18);c.clip();c.fillStyle='rgba(90,170,255,.25)';c.fillRect(926,682+108*(1-P.shield/6),92,108);c.restore()}
  // ammo selectors
  const sel=S.ammo.sel;
  [[452,'ap'],[555,'he']].forEach(([y,t])=>{const on=sel===t;rr(c,1418,y,235,78,20);g=c.createLinearGradient(0,y,0,y+78);g.addColorStop(0,'#1e2a36');g.addColorStop(1,'#131b24');c.fillStyle=g;c.fill();
    if(on){c.save();c.shadowColor='rgba(255,190,30,.7)';c.shadowBlur=16;c.lineWidth=4;c.strokeStyle='#f6b21c';c.stroke();c.restore()}else{c.lineWidth=2.5;c.strokeStyle='rgba(150,175,195,.5)';c.stroke()}
    if(t==='ap'){bulletIcon(c,1460,y+39,1.05,Math.PI/4);txt(c,'APFSDS',1504,y+23,19,'#f2f6f8','left',700);txt(c,'\u221E',1504,y+56,26,'#fff','left',800)}
    else{rocketIcon(c,1460,y+39,1.05,Math.PI/4);txt(c,'HE-FRAG',1504,y+23,19,'#f2f6f8','left',700);txt(c,String(S.ammo.he),1504,y+55,21,S.ammo.he<=1?'#ff3a45':'#fff','left',800);c.font=F(21,800);const w=c.measureText(String(S.ammo.he)+' ').width;txt(c,'/ 6',1504+w,y+55,21,'#cfd8df','left',700)}
    c.strokeStyle=on?'#f6b21c':'#9fb3c4';c.lineWidth=3;c.beginPath();c.moveTo(1625,y+30);c.lineTo(1633,y+39);c.lineTo(1625,y+48);c.stroke()});
  // crosshair button
  c.beginPath();c.arc(1783,507,66,0,7);c.fillStyle='rgba(24,36,48,.8)';c.fill();c.lineWidth=3;c.strokeStyle=S.auto?'rgba(170,195,215,.65)':'rgba(130,150,170,.45)';c.stroke();
  c.beginPath();c.arc(1783,507,58,0,7);c.lineWidth=1.5;c.strokeStyle='rgba(150,175,195,.2)';c.stroke();
  crosshair(c,1783,507,S.auto?'#b9c8d4':'#7b8b98');
  // fire button
  c.beginPath();c.arc(1758,695,100,0,7);c.fillStyle='rgba(20,28,36,.75)';c.fill();
  c.save();c.shadowColor='rgba(255,180,20,.55)';c.shadowBlur=26;c.beginPath();c.arc(1758,695,82,0,7);c.lineWidth=13;c.strokeStyle='#f6b21c';c.stroke();c.restore();
  g=c.createRadialGradient(1745,680,10,1758,695,76);g.addColorStop(0,pressed.fire?'#3a3010':'#2a2a22');g.addColorStop(1,'#141410');c.beginPath();c.arc(1758,695,75,0,7);c.fillStyle=g;c.fill();
  c.beginPath();c.arc(1758,695,88,0,7);c.lineWidth=2;c.strokeStyle='rgba(255,220,120,.35)';c.stroke();
  if(P.reload<1){c.beginPath();c.arc(1758,695,82,-Math.PI/2,-Math.PI/2+Math.PI*2*P.reload);c.lineWidth=6;c.strokeStyle='rgba(255,255,255,.85)';c.stroke()}
  if(sel==='ap')bulletIcon(c,1758,698,2.3,Math.PI/4);else rocketIcon(c,1758,698,2.2,Math.PI/4);
  // toast
  if(S.toast>0&&S.state==='play'){c.save();c.globalAlpha=Math.min(1,S.toast);rr(c,646,200,600,34,17);c.fillStyle='rgba(10,20,30,.75)';c.fill();txt(c,'Click or tap the field to aim · Space or FIRE to shoot · ← → to move',946,217,15,'#d5dde3','center',600);c.restore()}
}
function bar(c,x,y,w,h,v,cols){rr(c,x,y,w,h,h/2);c.fillStyle='rgba(0,0,0,.5)';c.fill();if(v>0){rr(c,x,y,Math.max(h,w*v),h,h/2);const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,cols[0]);g.addColorStop(1,cols[1]);c.fillStyle=g;c.fill();c.fillStyle='rgba(255,255,255,.3)';rr(c,x+4,y+3,Math.max(0,w*v-8),3,1.5);c.fill()}}

/* ---------- world drawing ---------- */
function drawWorld(c,time){
  c.drawImage(bg,0,0,W,H);
  S.decals.forEach(d=>{c.fillStyle='rgba(8,8,8,.55)';c.beginPath();c.ellipse(d.x,d.y,d.r,d.r*0.35,slope(d.x),0,7);c.fill()});
  // aim reticle
  const P=S.player;
  if(S.state==='play'&&!S.auto){c.save();c.translate(S.aim.x,S.aim.y);c.strokeStyle='rgba(255,210,60,.85)';c.lineWidth=2.5;c.beginPath();c.arc(0,0,16,0,7);c.stroke();c.beginPath();c.moveTo(-24,0);c.lineTo(-8,0);c.moveTo(8,0);c.lineTo(24,0);c.moveTo(0,-24);c.lineTo(0,-8);c.moveTo(0,8);c.lineTo(0,24);c.stroke();c.restore()}
  [P,...S.enemies].forEach(t=>{drawTank(c,t);if(t.flash>0){c.save();c.globalAlpha=t.flash*4;c.globalCompositeOperation='lighter';drawTank(c,{...t,pal:{body:'#ff6040',lite:'#ff9070',dark:'#a03020',line:'#401008'}});c.restore()}});
  // enemy hp bars
  S.enemies.forEach(e=>{if(e.dead)return;const y=gy(e.x)-118;c.fillStyle='rgba(20,20,25,.85)';c.fillRect(e.x-45,y,90,8);c.fillStyle='#ff2e3e';c.fillRect(e.x-45,y,90*e.hp/100,8);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(e.x-45,y,90*e.hp/100,2)});
  // shield bubble
  if(P.shield>0&&!P.dead){const{y}=tankPose(P);c.save();const g=c.createRadialGradient(P.x,y-45,40,P.x,y-45,110);g.addColorStop(0,'rgba(90,170,255,0)');g.addColorStop(1,'rgba(90,170,255,.35)');c.fillStyle=g;c.beginPath();c.ellipse(P.x,y-45,110,78,0,0,7);c.fill();c.strokeStyle=`rgba(150,210,255,${0.5+0.3*Math.sin(time*8)})`;c.lineWidth=2.5;c.stroke();c.restore()}
  // shells
  S.shells.forEach(s=>{c.strokeStyle=s.type==='ap'?'rgba(255,230,150,.7)':'rgba(255,170,90,.55)';c.lineWidth=3;c.beginPath();s.trail.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.lineTo(s.x,s.y);c.stroke();
    c.fillStyle=s.type==='ap'?'#fff3c0':s.type==='he'?'#ffb050':'#ff6a4a';c.beginPath();c.arc(s.x,s.y,s.type==='he'?6:4.5,0,7);c.fill()});
  // airstrike bombs
  S.strikes.forEach(b=>{if(b.delay>0){const y=gy(b.x);c.strokeStyle='rgba(255,60,60,.8)';c.lineWidth=2;c.beginPath();c.arc(b.x,y-10,14+Math.sin(time*20)*3,0,7);c.stroke();return}c.save();c.translate(b.x,b.y);c.rotate(Math.PI);rocketIcon(c,0,0,1.1,0);c.restore()});
  // particles
  S.parts.forEach(p=>{const k=p.life/p.max;
    if(p.kind==='smoke'){c.fillStyle=`rgba(60,62,66,${0.45*k})`;c.beginPath();c.arc(p.x,p.y,p.size*(1.6-k*0.6),0,7);c.fill()}
    else if(p.kind==='fire'){c.fillStyle=k>0.6?`rgba(255,240,180,${k})`:k>0.3?`rgba(255,160,40,${k})`:`rgba(200,60,20,${k})`;c.beginPath();c.arc(p.x,p.y,p.size*(0.4+k*0.6),0,7);c.fill()}
    else if(p.kind==='dirt'){c.fillStyle='#2b2420';c.fillRect(p.x,p.y,p.size,p.size)}
    else if(p.kind==='heal'){c.fillStyle=`rgba(110,255,130,${k})`;c.fillRect(p.x-1,p.y-5,3,10);c.fillRect(p.x-5,p.y-1,10,3)}});
  S.texts.forEach(t=>{c.globalAlpha=Math.min(1,t.t*1.5);txt(c,t.s,t.x,t.y,24,t.c,'center',800,4);c.globalAlpha=1});
}
const OV={resume:[W/2-150,420,300,84],menu:[W/2-150,518,300,50],menuHalf:[W/2-150,518,145,50],sound:[W/2+5,518,145,50]};
const inRect=(x,y,r)=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3];
function smallButton(c,r,label){rr(c,r[0],r[1],r[2],r[3],14);c.fillStyle='rgba(38,54,70,.95)';c.fill();c.lineWidth=2;c.strokeStyle='rgba(150,175,195,.55)';c.stroke();txt(c,label,r[0]+r[2]/2,r[1]+r[3]/2+1,19,'#e6edf2','center',700)}
function drawOverlay(c){
  if(S.state==='play')return;
  c.fillStyle='rgba(5,10,18,.62)';c.fillRect(0,0,W,H);
  const title=S.state==='win'?'VICTORY':S.state==='lose'?'DEFEAT':'PAUSED';
  const col=S.state==='win'?'#3fe07a':S.state==='lose'?'#ff3448':'#f2f6f8';
  panel(c,W/2-260,230,520,360,26,'rgba(14,24,34,.95)','rgba(150,175,195,.45)');
  txt(c,title,W/2,305,62,col,'center',800);
  const sub=S.state==='win'?`All hostiles destroyed · ${Math.max(0,Math.floor(S.total-S.time))}s`:S.state==='lose'?S.why:`Kills ${S.kills} · Hits taken ${S.hitsTaken}`;
  txt(c,sub,W/2,360,22,'#cfd8df','center',600);
  if(S.state!=='paused') {
    const reward = typeof S.reward === 'number' ? { coins: S.reward, xp: 0, levels: 0 } : S.reward;
    txt(c,`+${reward.coins} coins · +${reward.xp} XP`,W/2,389,17,'#f3cf70','center',700);
    if(reward.levels) txt(c,`RANK UP · ${reward.levels} level${reward.levels===1?'':'s'} · +${reward.levels*200} coins · +${reward.levels*2} gems`,W/2,409,14,'#8de8ff','center',700);
  }
  const r=OV.resume;rr(c,r[0],r[1],r[2],r[3],22);const g=c.createLinearGradient(0,r[1],0,r[1]+r[3]);g.addColorStop(0,'#ffc93a');g.addColorStop(1,'#e8920e');c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle='#7a4a08';c.stroke();
  txt(c,S.state==='paused'?'RESUME':'PLAY AGAIN',W/2,r[1]+r[3]/2+3,30,'#2a1a04','center',800);
  if(S.state==='paused'){smallButton(c,OV.menuHalf,'MAIN MENU');smallButton(c,OV.sound,`SOUND: ${S.sfx?'ON':'OFF'}`)}
  else smallButton(c,OV.menu,'MAIN MENU');
}

/* ---------- loop ---------- */
let last=performance.now(),T=0;
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
  if(!active){requestAnimationFrame(frame);return}
  T+=dt;
  if(S.state!=='paused')update(dt);
  if((S.state==='win'||S.state==='lose')&&!S.recorded){S.recorded=true;S.reward=Moonlit.menu.recordBattle(S.kills,S.state==='win',CFG.mode);announce(S.state==='win'?'Victory':'Defeat. '+(S.why||''))}
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#0a1626';ctx.fillRect(0,0,cv.width,cv.height);
  ctx.setTransform(scale*dpr,0,0,scale*dpr,offX*dpr,offY*dpr);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
  const sx=(Math.random()-.5)*S.shake,sy=(Math.random()-.5)*S.shake;ctx.save();ctx.translate(sx,sy);drawWorld(ctx,T);ctx.restore();
  drawHUD(ctx);drawOverlay(ctx);ctx.restore();
  requestAnimationFrame(frame)}

function resize(){dpr=Math.min(2,window.devicePixelRatio||1);const w=window.innerWidth,h=window.innerHeight;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);scale=Math.min(w/W,h/H);offX=(w-W*scale)/2;offY=(h-H*scale)/2;renderBG()}
window.addEventListener('resize',resize);

/* ---------- input ---------- */
const BTN=[
  {id:'gear',c:[57,50,36]},{id:'pause',c:[1832,60,42]},
  {id:'left',r:[45,593,217,162]},{id:'right',r:[285,593,215,162]},
  {id:'rep',r:[803,682,92,108]},{id:'sh',r:[926,682,92,108]},{id:'air',r:[1049,682,92,108]},
  {id:'ap',r:[1418,452,235,78]},{id:'he',r:[1418,555,235,78]},
  {id:'cross',c:[1783,507,68]},{id:'fire',c:[1758,695,100]}];
function hit(x,y){for(const b of BTN){if(b.c&&Math.hypot(x-b.c[0],y-b.c[1])<=b.c[2])return b.id;if(b.r&&x>=b.r[0]&&x<=b.r[0]+b.r[2]&&y>=b.r[1]&&y<=b.r[1]+b.r[3])return b.id}return null}
const ptrs=new Map();
function toL(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left-offX)/scale,(e.clientY-r.top-offY)/scale]}
function refreshHeld(){S.held={};ptrs.forEach(id=>{if(id)S.held[id]=true})}
function setSound(v){S.sfx=v;CFG.sound=v;Moonlit.menu.setSound(v)}
function setAuto(v){S.auto=v;CFG.aim=v;Moonlit.menu.setAutoAim(v)}
function announce(msg){const el=document.getElementById('sr-status');if(el)el.textContent=msg}
function goMenu(){active=false;S.keys={};ptrs.clear();refreshHeld();Moonlit.menu.show()}
cv.addEventListener('pointerdown',e=>{if(!active)return;audio();cv.focus();const[x,y]=toL(e);
  if(S.state!=='play'){
    if(inRect(x,y,OV.resume)){if(S.state==='paused'){S.state='play'}else{reset()}blip(660,.1)}
    else if(S.state==='paused'&&inRect(x,y,OV.menuHalf))goMenu();
    else if(S.state!=='paused'&&inRect(x,y,OV.menu))goMenu();
    else if(S.state==='paused'&&inRect(x,y,OV.sound))setSound(!S.sfx);
    else if(S.state==='paused'&&hit(x,y)==='gear')setSound(!S.sfx);
    else if(S.state==='paused'&&hit(x,y)==='pause')S.state='play';
    return}
  const id=hit(x,y);
  if(id==='gear'){setSound(!S.sfx);S.texts.push({x:57,y:110,t:1.2,s:S.sfx?'Sound on':'Sound off',c:'#cfd8df'});return}
  if(id==='pause'){S.state='paused';return}
  if(id==='rep'||id==='sh'||id==='air'){useAbil(id);return}
  if(id==='ap'||id==='he'){switchAmmo(id);return}
  if(id==='cross'){setAuto(!S.auto);blip(S.auto?900:500,.08,.1);S.texts.push({x:1650,y:420,t:1.2,s:S.auto?'Auto aim on':'Manual aim',c:'#cfd8df'});return}
  if(id==='left'||id==='right'||id==='fire'){ptrs.set(e.pointerId,id);refreshHeld();cv.setPointerCapture(e.pointerId);if(id==='fire')tryFire();return}
  // aim on field
  if(S.auto){setAuto(false);S.texts.push({x:1650,y:420,t:1.2,s:'Manual aim',c:'#cfd8df'})}
  S.aim={x,y};ptrs.set(e.pointerId,'aim');cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove',e=>{if(ptrs.get(e.pointerId)==='aim'){const[x,y]=toL(e);S.aim={x,y}}});
const up=e=>{ptrs.delete(e.pointerId);refreshHeld()};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(!active)return;audio();S.keys[e.code]=true;if(e.code==='Space')e.preventDefault();
  if(e.code==='Digit1')useAbil('rep');if(e.code==='Digit2')useAbil('sh');if(e.code==='Digit3')useAbil('air');
  if(e.code==='KeyQ')switchAmmo('ap');if(e.code==='KeyE')switchAmmo('he');if(e.code==='KeyT')setAuto(!S.auto);
  if(e.code==='Escape'||e.code==='KeyP')S.state=S.state==='paused'?'play':S.state==='play'?'paused':S.state});
addEventListener('keyup',e=>{S.keys[e.code]=false});
addEventListener('blur',()=>{S.keys={};ptrs.clear();refreshHeld()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&S.state==='play'){S.state='paused';S.keys={};ptrs.clear();refreshHeld()}});

/* ---------- public API ---------- */
Moonlit.game={
  start(cfg){Object.assign(CFG,cfg);reset();active=true;last=performance.now();cv.focus();announce('Battle started')},
  stop(){active=false}
};

resize();
requestAnimationFrame(frame);

})();
