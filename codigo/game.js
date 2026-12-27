'use strict';
const $=s=>document.querySelector(s), court=$('#court'),g=court.getContext('2d'),panel=$('#panel'),overlay=$('#overlay');
const paths={
 whatsapp:'<path stroke-width="2" d="M4.1 16.9A9.4 9.4 0 1 1 7.6 20l-5 1.4Z"/><path stroke="none" fill="currentColor" d="M8.2 6.8q-.7 0-1.3.8c-1.4 1.6-.4 3.9 1.5 6.1 1.7 2 4.1 3.4 6.3 3.7 1.7.2 3.1-1 3.1-2.5 0-.4-.2-.5-.6-.7l-2.3-1.1q-.5-.2-.8.2l-1 1.1c-1.7-.7-3-1.9-3.8-3.3l.9-1.2q.3-.4 0-1l-.8-1.8q-.1-.4-1.2-.3Z"/>',
 sound:'<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
 muted:'<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 10l5 5m0-5-5 5"/>',
 pause:'<rect x="5" y="4" width="5" height="16" rx="1.6" fill="currentColor" stroke="none"/><rect x="14" y="4" width="5" height="16" rx="1.6" fill="currentColor" stroke="none"/>',
 help:'<path stroke-width="3.3" d="M7.4 8a4.6 4.3 0 1 1 7 3.4q-2.4 1.2-2.4 3.1"/><circle cx="12" cy="19.3" r="1.8" fill="currentColor" stroke="none"/>',
 game:'<path d="M8 5h8c3 0 4 2 5 6l1 5q0 5-4 3l-3.1-3H9l-3 3q-4 2-4-3l1-5q1-6 5-6Z"/><path d="M6 10.7h4m-2-2v4m7-1h.1m2.5-2.3h.1"/>',
 cup:'<path d="M6 6H2q0 6 6 6m10-6h4q0 6-6 6M12 15v4m-4 2h8"/><path d="M6 3h12q0 12-6 12T6 3Z" fill="#ffb512"/><path d="M9 6q0 2 1 3" stroke="#fff7b1"/>',
 hand:'<path d="M9 13V6a1.6 1.6 0 1 1 3.2 0v5-2a1.55 1.55 0 0 1 3.1 0v2-1a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 .3v4Q21 22 15 22h-2c-4 0-5-4-8-7q-1-3 2-2l2 2Z" fill="currentColor" stroke-width="1.5"/><path d="M3.5 9V2m-2 2L3.5 2l2 2"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 share:'<path d="M8 8H5v13h14V8h-3M12 14V2m-4 4 4-4 4 4"/>',
 target:'<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="3"/><path d="M11 13 21 3m-5 5V4m0 4h4"/>',
 dual:'<circle cx="8" cy="8" r="3.5"/><path d="M2 20q0-7 6-7t6 7M15 5q5 3 0 6m2 3q5 1 5 6"/>',
 play:'<path fill="currentColor" d="M6 4v16l13-8Z"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+paths[k]+'</svg>';
for(let [id,k,label] of [['help','help'],['pause','pause'],['daily','cup','Reto diario'],['modes','game','Modos']])$('#'+id).innerHTML=icon(k)+(label?'<span>'+label+'</span>':'');
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const read=(k,d=0)=>{try{return Number(localStorage.getItem('sol:'+k)??d)}catch{return d}};
function save(k,v){try{localStorage.setItem('sol:'+k,v)}catch{}}
let silent=!!read('mute'),ac;
function unlock(){if(silent)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}}
function fx(f,end,vol,duration,noise=false,delay=0){
 if(!ac||silent)return;
 const t=ac.currentTime+delay,amp=ac.createGain();amp.connect(ac.destination);amp.gain.setValueAtTime(vol,t);amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
 let s;if(noise){s=ac.createBufferSource();s.buffer=ac.createBuffer(1,Math.floor(ac.sampleRate*duration),ac.sampleRate);let a=s.buffer.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=rand(-1,1);const filter=ac.createBiquadFilter();filter.frequency.value=f;s.connect(filter);filter.connect(amp)}
 else{s=ac.createOscillator();s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(end,t+duration);s.connect(amp)}
 s.start(t);s.stop(t+duration)
}
function soundIcon(){$('#sound').innerHTML=icon(silent?'muted':'sound');$('#sound').setAttribute('aria-label',silent?'Activar sonido':'Silenciar')}
soundIcon();
$('#sound').onclick=()=>{silent=!silent;save('mute',+silent);soundIcon();unlock();fx(800,1200,.08,.14)};
const R=.21,J=.134,L=10,SIDE=2.95,STEP=1/150,FRICTION=5.7;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W,H,start,end,scale,compact,t=0,last=0,mode='solo',state,level=clamp(read('level',1),0,2),round,points,left,team,first,balls,jack,shot,aim,drag,delay,clock,acc,streak,day,stage,results,parts=[],marks=[],chips=[],status='',completed=false;
const daily=()=>mode==='daily', bot=()=>mode==='solo'&&team===1;
function resize(){
 W=court.clientWidth;H=court.clientHeight;
 let dpr=Math.min(devicePixelRatio||1,2.4,Math.sqrt(5e6/(W*H)));
 court.width=W*dpr;court.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0);
 compact=matchMedia('(max-width:760px) and (min-height:501px), (max-aspect-ratio:1/1)').matches;
 end=W<=H?.39:.391;
 start=compact?Math.min(.797,1-($('#hint').offsetHeight+parseFloat(getComputedStyle($('#hint')).bottom)+H*.06)/H):H<=500?.811:.821;
 scale=Math.min(H*.098,W*(W<=H?.082:.063));
 if(drag)cancelAim();
}
window.addEventListener('resize',resize);
function project(x,z){
 const p=(L-z)/(L+.81*z),s=scale*(1+1.57*p);
 return {x:W*.5+x*s,y:H*(end+(start-end)*p),s}
}
function ball(x,z,team){return {x,z,team,r:team===2?J:R,vx:0,vz:0,h:0,spin:rand(-.55,.55)}}
function cast(a,tm){
 let b=ball(0,0,tm),d=Math.hypot(a.x,a.z),flight=.36+.033*d;
 let speed=Math.sqrt(2*FRICTION*d*.39);
 Object.assign(b,{dx:a.x*.61,dz:a.z*.61,age:0,flight,arch:.32+.069*d,vx:speed*a.x/d,vz:speed*a.z/d});
 return b
}
function physics(list,dt,live){
 let moving=false;
 for(const b of list){
  if(b.flight){
   b.age+=dt;let f=Math.min(1,b.age/b.flight);b.h=4*f*(1-f)*b.arch;b.x=b.dx*f;b.z=b.dz*f;b.spin+=dt*6;moving=true;
   if(f===1){b.flight=0;if(live){puff(b,15);fx(153,48,.25,.17);fx(2300,0,.15,.19,true);marks.push({x:b.x,z:b.z})}}
   continue
  }
  let v=Math.hypot(b.vx,b.vz);
  if(v>0){
   moving=true;let w=Math.max(0,v-(b.team===2?6.7:FRICTION)*dt),k=(v+w)*.5*dt/v;
   b.x+=b.vx*k;b.z+=b.vz*k;b.spin+=b.vz*k/b.r;b.vx*=w/v;b.vz*=w/v;
   if(live&&v>1.3&&Math.random()<.25)puff(b,1)
  }
  for(const [key,vel,lo,hi] of [['x','vx',-SIDE+b.r,SIDE-b.r],['z','vz',.45,L-b.r]]){
   if(b[key]<lo||b[key]>hi){
    if(live&&Math.abs(b[vel])>.6)fx(260,80,.11,.14);
    b[key]=clamp(b[key],lo,hi);b[vel]*=-.38
   }
  }
 }
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
  const a=list[i],b=list[j];if(a.flight||b.flight)continue;
  const d=dist(a,b),over=a.r+b.r-d;if(over<=0)continue;
  const nx=d?(b.x-a.x)/d:0,nz=d?(b.z-a.z)/d:1,ia=a.team===2?3.6:1,ib=b.team===2?3.6:1;
  let k=over/(ia+ib);
  a.x-=nx*k*ia;a.z-=nz*k*ia;b.x+=nx*k*ib;b.z+=nz*k*ib;
  let v=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
  if(v<=0)continue;
  const hit=v*1.72/(ia+ib);
  a.vx-=nx*hit*ia;a.vz-=nz*hit*ia;b.vx+=nx*hit*ib;b.vz+=nz*hit*ib;
  if(live&&v>.25){let wood=a.team===2||b.team===2;fx(wood?680:1690,wood?355:1540,.12,.19);fx(wood?410:3080,wood?200:2860,.06,.12);puff(b,6,true);if(v>2.2&&!wood)status='¡Clac!'}
 }
 return moving
}
function ranking(list=balls){
 let order=list.slice(1).sort((a,b)=>dist(a,list[0])-dist(b,list[0])),best=order[0],rival=order.find(b=>b.team!==best.team);
 let limit=rival?dist(rival,list[0]):Infinity,wins=order.filter(b=>dist(b,list[0])<limit-.00001);
 return {best,wins,n:wins.length}
}
function cpu(){
 const ranked=ranking(),enemy=ranked.best?.team===0?ranked.best:null;
 let top=-Infinity,choice;
 for(let i=0;i<[2,7,24][level];i++){
  let a=i%4===2&&enemy?{x:enemy.x*1.19,z:enemy.z*1.19}:{x:jack.x+rand(-.66,.66),z:jack.z+rand(-.8,.46)};
  a.x=clamp(a.x,-2.7,2.7);a.z=clamp(a.z,.85,11);
  let sim=balls.map(b=>({...b}));sim.push(cast(a,1));
  for(let n=0;n<450&&physics(sim,STEP,false);n++){}
  let r=ranking(sim),value=(r.best.team===1?1:-1)*r.n-dist(sim.at(-1),sim[0])*.65+rand(-.14,.14);
  if(value>top){top=value;choice=a}
 }
 let error=[.65,.32,.115][level];
 return {x:clamp(choice.x+rand(-error,error),-2.75,2.75),z:clamp(choice.z+rand(-error,error),.8,11)}
}
function dateKey(){
 const now=new Date();return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('')
}
function targetFor(key,n){
 let seed=Number(key)+n*9443;const rn=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 return ball((rn()<.5?-1:1)*(.33+rn()*1.5),4.4+rn()*4.4,2)
}
function startGame(type='solo',key=dateKey()){
 mode=type;day=key;stage=0;points=[0,0];first=0;round=1;results=[];completed=false;streak=[0,0];chips=[];$('#waHome').href=whatsappLink(invitation());closePanel();newRound()
}
function newRound(){
 jack=daily()?targetFor(day,stage):round===1?ball(0,6.6,2):ball(rand(-1.78,1.78),rand(5.1,8.35),2);
 balls=[jack];left=daily()?[3-stage,0]:[3,3];marks=[];parts=[];status='';team=first;nextTurn()
}
function nameOf(tm){return mode==='duo'?(tm?'Rojo':'Azul'):tm?'Paco':'Tú'}
function hud(){
 for(let tm of [0,1]){
  const el=$('#t'+tm);el.querySelector('span').textContent=daily()&&tm?'Meta':nameOf(tm);
  el.querySelector('strong').textContent=daily()&&tm?300:points[tm];
  el.querySelector('.ammo').innerHTML=Array.from({length:3},(_,i)=>'<i class="'+(i>=left[tm]?'spent':'')+'"></i>').join('');
  el.querySelector('.ammo').setAttribute('aria-label',left[tm]+(left[tm]===1?' bola':' bolas'));
 }
 $('#tag').innerHTML=daily()?'<b>Reto</b><i></i>Tiro '+(stage+1)+' de 3':'<b>Ronda '+round+'</b><i></i>A 5 puntos';
 $('#board').style.fontSize=daily()?'calc(var(--size) * .81)':'var(--size)';
 $('#divider').textContent=daily()?'/':':'
}
function hint(s,ic='hand'){
 let h=$('#hint'),html=(ic?icon(ic):'')+'<span>'+s+'</span>';if(h.innerHTML!==html)h.innerHTML=html
}
function readyHint(){
 if(bot()){hint('Paco está apuntando…','target');return}
 if(mode==='duo')hint('<b>'+nameOf(team)+'</b> Desliza para lanzar');
 else if(validChallenge())hint('<b>Marca · '+Number(challengeScore)+'/300</b> Tu turno','target');
 else if(daily())hint('Apunta y suelta para lanzar');
 else hint('Arrastra hacia arriba y suelta')
}
function nextTurn(){
 drag=aim=null;state=bot()?'cpu':'ready';delay=.86;hud();readyHint()
}
function launch(a){
 drag=aim=null;shot=cast(a,team);balls.push(shot);left[team]--;state='moving';clock=acc=0;status='';hud();fx(850,200,.11,.32,true);hint(bot()?'Lanza Paco':mode==='duo'?'Lanza '+nameOf(team):'¡Allá va!','target')
}
const gap=b=>Math.max(0,dist(jack,b)-R-J);
const measure=b=>gap(b)<.012?'¡Pegada!':(gap(b)*20).toFixed(1).replace('.',',')+' cm';
function settle(){
 state='rest';delay=1.15;
 const r=ranking(),near=gap(shot);
 if(daily()){
  let score=Math.round(100*Math.exp(-near*.90));results.push(score);points[0]+=score;hud();
  hint('<b>+'+score+' puntos</b> '+measure(shot),'cup');if(score>=90)confetti();delay=1.65;return
 }
 let good=r.best.team===team&&r.n;
 let message=near<.03?'¡Pegadísima!':good&&r.best===shot&&near<.25?'¡Qué mano!':status||'';
 if(r.wins.includes(shot)&&near<.6){streak[team]++;if(streak[team]>=2&&!bot())message='¡Racha de '+streak[team]+'!'}else streak[team]=0;
 hint((message?'<b>'+message+'</b> ':'')+measure(shot),'target');
 if(r.wins.includes(shot)&&near<.15){fx(1100,1850,.08,.19);if(!bot())confetti(20)}
}
function advance(){
 if(daily()){if(stage<2){stage++;newRound()}else finishDaily();return}
 let {best,n}=ranking();
 if(!left[0]&&!left[1]){
  points[best.team]+=n;first=n?best.team:1-first;hud();
  completed=points[best.team]>=5;state='over';
  if(completed&&mode==='solo'&&!best.team)save('wins',read('wins')+1);
  if((mode!=='solo'||best.team===0)&&n)confetti(completed?104:38);
  resultPanel();return
 }
 team=!left[0]?1:!left[1]?0:n?1-best.team:1-team;nextTurn()
}
const TAU=2*Math.PI;
function oval(x,y,rx,ry,c,stroke=0){
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);
 if(stroke){g.lineWidth=stroke;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
}
function radial(x,y,r,stops){
 let fill=g.createRadialGradient(x,y,0,x,y,r);for(let [f,c] of stops)fill.addColorStop(f,c);return fill
}
function mobileFactor(b){return W/H<.63?(b.team===2?1.32:(b.z<2?1.25-b.z*.125:1)):1}
function sphere(b){
 const p=project(b.x,b.z),r=p.s*b.r*mobileFactor(b),isJack=b.team===2,blue=b.team===0;
 g.save();g.translate(p.x,p.y-r*.93-b.h*p.s*.8);g.scale(r,r);
 let grad=radial(-.36,-.48,1.56,isJack?
 [[0,'#fff895'],[.19,'#ffcc2e'],[.42,'#ff9000'],[.66,'#ff5704'],[.85,'#ad2503'],[1,'#ff9922']]:
 blue?[[0,'#e1faff'],[.13,'#75dfff'],[.27,'#349cff'],[.43,'#065fff'],[.52,'#0239c2'],[.56,'#012991'],[.72,'#001555'],[.87,'#0946b8'],[.94,'#58bdff'],[1,'#061b59']]:
 [[0,'#ffe7c0'],[.14,'#ffaf84'],[.29,'#ff6850'],[.43,'#fc2f1e'],[.56,'#c3191a'],[.72,'#76081a'],[.87,'#eb3725'],[.94,'#ffaf69'],[1,'#8e1928']]);
 oval(0,0,.996,.996,grad);oval(0,0,1,1,isJack?'#b84b09':blue?'#07286c':'#8f2922',.036);
 g.clip();
 if(!isJack){
  g.save();g.rotate(b.spin-.65);
  for(let a of [-.125,.125]){
   const curve=()=>{g.beginPath();g.moveTo(-1.04,a-.16);g.bezierCurveTo(-.72,a+.55,.68,a+.69,1.05,a-.15)};
   g.translate(0,.026);curve();g.strokeStyle='#b8e4ffbd';g.lineWidth=.06;g.stroke();
   g.translate(0,-.038);curve();g.strokeStyle=blue?'#001440':'#5f0d15';g.lineWidth=.069;g.stroke();
   g.translate(0,.012);curve();g.strokeStyle=blue?'#1f5dd5':'#e83a27';g.lineWidth=.02;g.stroke()
  }
  g.restore();
  g.save();g.rotate(.26);g.beginPath();g.arc(0,0,.916,.02,1);g.strokeStyle='#ffe2ab9e';g.lineWidth=.065;g.stroke();g.restore();
  oval(.05,-.03,.984,.976,'#b9edff77',.026)
 }
 g.rotate(-.56);oval(-.024,-.63,.285,.135,'#ffffff8c');oval(-.08,-.66,.15,.076,'#fff');oval(.31,-.55,.064,.045,'#fff9');g.restore()
}
function shadow(b){
 let p=project(b.x,b.z),r=b.r*p.s*mobileFactor(b);
 g.save();g.globalAlpha=1/(1+3*b.h);g.translate(p.x+r*.44,p.y-r*.01);g.scale(r*1.72,r*.55);
 oval(0,0,1,1,radial(0,0,1,[[0,'#532402c7'],[.56,'#66290778'],[1,'#73330c00']]));g.restore();
 if(!b.h)oval(p.x,p.y-.036*r,.84*r,.184*r,'#5b280979')
}
function puff(b,count,spark=false){
 if(reduced)return;
 for(let i=0;i<count;i++)parts.push({x:b.x,z:b.z,h:spark?.16:0,vx:rand(-.9,.9),vz:rand(-.4,.4),vh:rand(.24,1.46),life:rand(.16,.45),r:rand(.016,.047),color:spark?'#fffbab':Math.random()>.5?'#b37745':'#fff1c8'})
}
function confetti(count=50){
 if(reduced)return;
 for(let i=0;i<count;i++)chips.push({x:rand(.15,.85),y:rand(-.25,.04),vx:rand(-.36,.36),vy:rand(.18,.92),a:rand(0,6),color:['#ffda28','#f45535','#fffbdf','#44d8ff','#1267ec'][i%5]})
}
function particles(dt){
 parts=parts.filter(p=>(p.life-=dt)>0);
 for(const p of parts){
  p.x+=dt*p.vx;p.z+=dt*p.vz;p.h+=dt*p.vh;p.vh-=5*dt;const q=project(p.x,p.z);g.globalAlpha=Math.min(1,p.life*5);oval(q.x,q.y-q.s*p.h,q.s*p.r,q.s*p.r,p.color)
 }g.globalAlpha=1;
 chips=chips.filter(c=>c.y<1.1);for(let c of chips){
  c.vy+=dt*.52;c.x+=dt*c.vx;c.y+=dt*c.vy;c.a+=dt*6;g.save();g.translate(c.x*W,c.y*H);g.rotate(c.a);g.fillStyle=c.color;g.fillRect(0,0,8*Math.cos(c.a),12);g.restore()
 }
}
function chalk(p,r){
 g.save();g.shadowBlur=2;g.shadowColor='#994b1744';g.shadowOffsetY=2;
 oval(p.x,p.y,r*2.18,r*.81,'#fffff8ee',r*.098);
 g.setLineDash([r*.38,r*.24]);oval(p.x,p.y,r*1.93,r*.686,'#fff9e6d9',r*.036);g.restore()
}
function guide(p,r){
 let a=aim||{x:0,z:6.25},q=project(a.x,a.z),dx=q.x-p.x,dy=q.y-p.y+r*.9;
 g.save();g.shadowColor='#863a1e77';g.shadowBlur=3;g.shadowOffsetY=2;
 if(aim){
  let rr=q.s*R;
  oval(q.x,q.y,rr*1.1,rr*.56,team?'#d9303580':'#0064e897');
  oval(q.x,q.y,rr*1.1,rr*.56,'#fff',2.5);
  oval(q.x,q.y,3,2,'white')
 }
 let len=Math.hypot(dx,dy),u=Math.max(.54*r,11),offset=reduced?0:(t*.95)%1;
 for(let i=0;i<len/u;i++){
  let f=(i+offset)*u/len;if(f>1||f<0||f*len<r*(aim?1.12:2.25)||(1-f)*len<(aim?.5:1.04)*r)continue;
  oval(p.x+dx*f,p.y-r*.9+dy*f,r*(.14-.078*f),r*(.14-.078*f),'#fff')
 }
 if(!aim){
  g.translate(p.x,p.y-r*2.55-(reduced?0:Math.sin(t*4)*r*.08));g.scale(r,r);
  g.lineCap='round';g.lineJoin='round';g.lineWidth=.14;g.strokeStyle='#fff';
  g.beginPath();g.moveTo(-.39,.06);g.lineTo(0,-.28);g.lineTo(.39,.06);g.stroke()
 }
 g.restore()
}
function closeView(){
 // Around the jack, orthographic distances remain readable when the boules overlap.
 const size=clamp(Math.min(W*.135,H*.108),39,102),gap=clamp(W*.028,10,42);
 g.save();g.translate(jack.x<0?W-gap-size:size+gap,compact?H*.316:H*.57);
 g.shadowColor='#49240955';g.shadowBlur=8;g.shadowOffsetY=4;
 oval(0,0,size,size,'#102344');g.shadowColor='transparent';
 oval(0,0,size-3,size-3,'#fff7dd');
 oval(0,0,size-6,size-6,radial(0,0,size,[[0,'#ffdea3'],[1,'#e59650']]));g.clip();
 let unit=(size-6)/1.44;
 for(let f of [.5,1])oval(0,0,unit*f,unit*f,'#fff7',1.8);
 const marked=ranking().wins;
 for(let b of balls){
  let x=(b.x-jack.x)*unit,y=(jack.z-b.z)*unit,r=b.r*unit;
  if(marked.includes(b))oval(x,y,r+2,r+2,'white',2.4);
  let palette=[['#2c92ff','#002674'],['#ff5448','#920d13'],['#ff9b0a','#b13d03']][b.team];
  oval(x,y,r,r,radial(x-r*.35,y-r*.47,r*1.6,[[0,'white'],[.33,palette[0]],[1,palette[1]]]));
  oval(x,y,r,r,palette[1],1.2)
 }
 if(aim){
  g.setLineDash([4,3]);oval((aim.x-jack.x)*unit,(jack.z-aim.z)*unit,R*unit,R*unit,'#102344',2.2)
 }
 g.restore()
}
function draw(dt){
 g.clearRect(0,0,W,H);
 const p=project(0,0),r=R*p.s*mobileFactor({z:0});
 for(let m of marks){let q=project(m.x,m.z);oval(q.x,q.y,q.s*.17,q.s*.075,'#9b410d2c')}
 let q=project(jack.x,jack.z),jr=q.s*J*mobileFactor(jack);
 let pulse=reduced?0:Math.sin(3*t);
 if(state!=='moving'){
  oval(q.x,q.y,jr*(2.18+pulse*.11),jr*(.90+pulse*.05),'#fff9dccc',Math.max(1.7,jr*.14));
  oval(q.x,q.y,jr*2.85,jr*1.16,'#fff5cd80',1.4)
 }
 if(state==='ready'||state==='cpu'){chalk(p,r);if(state==='ready')guide(p,r)}
 if(balls.length>1&&state!=='moving'){
  for(const b of ranking().wins){
   let o=project(b.x,b.z),br=b.r*o.s;
   oval(o.x,o.y,br*1.12,br*.43,b.team?'#e83d29':'#0067ed',3.3);
   oval(o.x,o.y,br*1.12,br*.43,'white',1.45)
  }
 }
 let list=[...balls].sort((a,b)=>b.z-a.z||a.h-b.h);
 if(state==='ready'||state==='cpu')list.push({x:0,z:0,r:R,team,spin:0,h:0});
 for(const b of list)shadow(b);
 for(const b of list)if(!b.flight)sphere(b);
 for(const b of list)if(b.flight)sphere(b);
 if(state!=='moving'){
  g.save();g.translate(q.x,q.y-jr*(3.25+.15*pulse));g.scale(jr,jr);g.shadowColor='#703a1ea6';g.shadowBlur=4;g.shadowOffsetY=2;g.fillStyle='white';g.strokeStyle='white';g.lineJoin='round';g.lineWidth=.28;
  g.beginPath();g.moveTo(-.54,-.27);g.lineTo(.54,-.27);g.lineTo(0,.28);g.closePath();g.fill();g.stroke();g.restore()
 }
 if((balls.length>1||aim)&&state!=='moving'&&state!=='over')closeView();
 particles(dt)
}
function frame(now){
 const dt=Math.min(.12,(now-last)/1000);last=now;
 if(overlay.hidden){
  t+=dt;
  if(state==='moving'){
   acc+=dt;clock+=dt;
   while(acc>=STEP){acc-=STEP;if(!physics(balls,STEP,true)||clock>5){settle();break}}
  }else if(state==='rest'&&(delay-=dt)<=0)advance();
  else if(state==='cpu'&&(delay-=dt)<=0)launch(cpu())
 }
 if(overlay.hidden||chips.length)draw(dt);requestAnimationFrame(frame)
}
function aimHint(){
 let pct=Math.round(aim.z/11*100);
 hint('Fuerza <em class="meter"><i style="width:'+pct+'%"></i></em><b>'+pct+' %</b>','target')
}
function cancelAim(){
 drag=aim=null;if(state==='ready')readyHint()
}
function updateDrag(e){
 const dy=drag.y-e.clientY,dx=e.clientX-drag.x;
 if(dy<Math.max(10,H*.022)){aim=null;hint('Desliza hacia arriba');return}
 let z=clamp(dy/(H*(compact?.385:.45))*10,.85,11);
 aim={x:clamp(dx/(scale*1.55),-2.73,2.73),z};aimHint()
}
court.onpointerdown=e=>{
 if(!overlay.hidden||state!=='ready'||drag||e.button!==0)return;
 unlock();court.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};aim=null;
 hint('Desliza hacia arriba')
};
court.onpointermove=e=>{if(drag?.id===e.pointerId)updateDrag(e)};
court.onpointercancel=court.onlostpointercapture=e=>{if(drag?.id===e.pointerId)cancelAim()};
court.onpointerup=e=>{
 if(drag?.id!==e.pointerId)return;updateDrag(e);
 if(aim)launch(aim);else cancelAim()
};
court.oncontextmenu=e=>e.preventDefault();
window.addEventListener('keydown',e=>{
 if(!overlay.hidden){
  if(e.key==='Escape'){e.preventDefault();back()}
  if(e.key==='Tab'){let els=[...panel.querySelectorAll('button,a[href],input,textarea')],i=els.indexOf(document.activeElement);e.preventDefault();els[(i+(e.shiftKey?-1:1)+els.length)%els.length]?.focus()}
  return
 }
 if(e.key==='Escape'){if(aim||drag)cancelAim();else pauseMenu();return}
 if(state!=='ready'||drag||e.target.closest('button,a'))return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key)){
  e.preventDefault();unlock();aim??={x:0,z:5.65};
  if(e.key===' '||e.key==='Enter'){if(!e.repeat)launch(aim);return}
  let k=e.shiftKey?.025:.105;
  aim.x=clamp(aim.x+k*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),-2.73,2.73);
  aim.z=clamp(aim.z+k*((e.key==='ArrowUp')-(e.key==='ArrowDown')),.85,11);aimHint()
 }
});
let back,record=false;
function closePanel(){overlay.hidden=true;court.focus({preventScroll:true})}
function returnGame(){if(state==='over'){if(daily())dailyResults();else resultPanel()}else closePanel()}
function dialog(title,body,exit=returnGame){
 cancelAim();overlay.hidden=false;back=exit||(()=>{});
 panel.innerHTML=(exit?'<button class="close" id="close" aria-label="Cerrar">'+icon('close')+'</button>':'')+'<h1 id="heading">'+title+'</h1>'+body;
 if(exit)$('#close').onclick=exit;
 overlay.scrollTop=0;panel.querySelector('.solid,button,input')?.focus({preventScroll:true})
}
const button=(id,label,ic,primary=false)=>'<button class="solid '+(primary?'gold':'')+'" id="'+id+'">'+(ic?icon(ic):'')+label+'</button>';
const link=(id,label)=>'<button class="link" id="'+id+'">'+label+'</button>';
const on=(id,fn)=>$('#'+id).onclick=()=>fn();
const trophy=text=>'<div class="badge">'+icon('cup')+text+'</div>';
function help(){
 dialog('Cómo jugar','<div class="rules"><p><b>1. Apunta.</b> Arrastra la bola hacia arriba. Cuanto más lejos deslices, más fuerte sale. El círculo marca dónde se pararía sin choques. La lupa muestra la zona del boliche desde arriba.</p><p><b>2. Suelta.</b> Acércate al boliche naranja. Puedes desplazarlo o sacar del medio una bola rival. Vuelve al inicio del gesto para cancelar.</p>'+
 (daily()?'<p><b>3. Afina la puntería.</b> Tienes tres tiros en pistas despejadas. Cada bola puede darte hasta 100 puntos según el espacio que quede hasta el boliche.</p>':'<p><b>3. Gana el punto.</b> Cada jugador tiene tres bolas. Lanza quien va perdiendo la ronda o quien aún tenga bolas. Los aros señalan las que puntúan.</p><p>Al final sumas un punto por cada bola más cerca que la mejor del rival. Gana quien llegue a 5.</p>')+
 '</div><small>Teclado · Flechas para apuntar, Mayús para afinar, espacio para lanzar y Esc para cancelar o pausar.</small>'+button('resume','¡A jugar!','play',true));on('resume',returnGame)
}
function pauseMenu(){
 dialog('Pausa',button('resume','Continuar','play',true)+button('reset','Reiniciar partida')+button('choose','Modos de juego','game')+link('download','Guardar juego sin conexión')+'<small>Victorias contra Paco · '+read('wins')+'</small>');
 on('resume',returnGame);on('reset',()=>startGame(mode,day));on('choose',modes);on('download',downloadGame)
}
function modes(){
 let selection=level;
 dialog('Modos de juego','<p>Dificultad de Paco</p><div class="opt">'+['Fácil','Normal','Experto'].map((l,i)=>'<button data-l="'+i+'" class="'+(i===level?'on':'')+'">'+l+'</button>').join('')+'</div>'+button('solo','Jugar contra Paco','target',true)+button('duo','Dos jugadores','dual')+button('today','Reto diario','cup')+'<small>Dos jugadores comparten la pantalla por turnos. Al empezar se sustituye la partida actual.</small>');
 panel.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{selection=+b.dataset.l;panel.querySelector('.on').classList.remove('on');b.classList.add('on')});
 on('solo',()=>{level=selection;save('level',level);startGame()});on('duo',()=>startGame('duo'));on('today',dailyMenu)
}
function dailyMenu(key=dateKey()){
 dialog('Reto diario',trophy('Récord local · '+read(key)+' / 300')+'<p>Tres tiros, tres posiciones. Deja cada bola lo más cerca posible del boliche para sumar hasta 100 puntos por tiro.</p><p>Todos jugáis el mismo reto con este código.</p><input id="code" aria-label="Código de reto de ocho cifras" type="text" inputmode="numeric" maxlength="8" value="'+key+'">'+button('go','Jugar el reto','cup',true)+'<small id="msg">Al empezar se sustituye la partida actual.</small>');
 on('go',()=>{let code=$('#code').value.trim();if(!/^[0-9]{8}$/.test(code)){$('#msg').textContent='Escribe un código de ocho cifras.';return}startGame('daily',code)})
}
function resultPanel(){
 const {best,n}=ranking(),mine=mode==='solo'&&best.team===0;
 let title=!n?'¡Empate!':completed?mine?'¡Has ganado!':'¡Gana '+nameOf(best.team)+'!':mine?'¡Ronda para ti!':'¡Punto para '+nameOf(best.team)+'!';
 let summary=!n?'Misma distancia. Nadie puntúa.':(mine?'Sumas ':nameOf(best.team)+' suma ')+n+(n===1?' punto':' puntos')+' en la ronda '+round+'.';
 dialog(title,trophy(summary)+'<div class="result"><div class="face" style="color:#146cea"></div>'+points.join(' – ')+'<div class="face" style="color:#e44237"></div></div>'+
 '<p>'+(!n?'¡A desempatar!':(mine?'Tu mejor bola':'Mejor bola de '+nameOf(best.team))+' · '+measure(best))+'</p>'+
 (completed?resultActions('Revancha'):button('next','Siguiente ronda','play',true)+link('choose','Otros modos')),null);
 on('next',()=>{if(completed)startGame(mode);else{round++;closePanel();newRound()}});
 if(completed)on('share',share);on('choose',modes)
}
function finishDaily(){
 state='over';completed=true;record=points[0]>read(day);
 if(record)save(day,points[0]);confetti();dailyResults()
}
function dailyResults(){
 dialog(points[0]>=270?'¡Mano de oro!':record?'¡Nuevo récord!':'¡Reto completado!',trophy('Reto '+day)+'<div class="result">'+points[0]+' / 300</div><p>Tus tiros · '+results.join(' / ')+'</p><p>Mejor marca local · '+read(day)+'</p>'+comparison()+resultActions('Volver a intentar'),null);
 on('next',()=>startGame('daily',day));on('share',share);on('choose',modes)
}
// Use a stable public address even when running from an extracted ZIP.
const PUBLIC_GAME='https://petanca-al-sol-t7p4.fruitycorgi18.chatgpt.site/';
const incoming=new URLSearchParams(location.search);
const challengeCode=incoming.get('reto');
const challengeScore=incoming.get('marca');
const difficulty=['fácil','normal','experto'];
function validChallenge(){
 return daily() && day===challengeCode && /^\d{1,3}$/.test(challengeScore||'') && Number(challengeScore)<=300
}
function comparison(){
 if(!validChallenge())return '';
 const diff=points[0]-Number(challengeScore);
 return '<p>'+(diff===0?'¡Empate a '+points[0]+'!':diff>0?'¡Has superado la marca por '+diff+'!':'Te quedaste a '+(-diff)+' del empate.')+'</p>'
}
function invitation(){
 if(daily())return '☀️ ¡Te reto a tres tiros en Petanca al Sol! ¿Cuántos puntos consigues de 300?\n'+PUBLIC_GAME+'?reto='+day;
 return '☀️ ¿Echamos una partida de Petanca al Sol? A ver quién llega antes a 5 puntos. 🎯\n'+PUBLIC_GAME
}
function resultMessage(){
 const url=new URL(PUBLIC_GAME);
 let description;
 if(daily()){
  url.searchParams.set('reto',day);url.searchParams.set('marca',points[0]);
  description='🎯 He conseguido '+points[0]+'/300 puntos en el reto '+day+'.\nMis tres tiros: '+results.join(' + ')+'.\n'+(points[0]===300?'¿Puedes igualarme?':'¿Puedes superarme con los mismos tres tiros?')
 }else if(mode==='duo'){
  url.searchParams.set('modo','duo');
  description='🔵 Azul '+points[0]+' – '+points[1]+' Rojo 🔴\n¡Ha ganado el '+(points[0]>points[1]?'azul':'rojo')+'! ¿Echamos otra a 5 puntos?'
 }else{
  url.searchParams.set('nivel',level);
  description=(points[0]>points[1]?'🏆 ¡He ganado a Paco '+points[0]+'–'+points[1]+'!':'Paco me ha ganado '+points[1]+'–'+points[0]+'.')+' Nivel '+difficulty[level]+'.\n¿Te atreves a jugar contra él?'
 }
 return '☀️ Petanca al Sol\n'+description+'\n'+url.href
}
function whatsappLink(text){return 'https://wa.me/?text='+encodeURIComponent(text)}
function resultActions(replay){
 return '<a class="solid wa" id="waResult" target="_blank" rel="noopener noreferrer" href="'+whatsappLink(resultMessage())+'">'+icon('whatsapp')+'Compartir por WhatsApp</a>'+
 button('next',replay,'play',true)+'<div class="extras">'+link('share','Otras formas de compartir')+link('choose','Otros modos')+'</div>'
}
function openGame(){
 $('#waHome').innerHTML=icon('whatsapp');
 if(/^\d{8}$/.test(challengeCode||''))startGame('daily',challengeCode);
 else if(incoming.get('modo')==='duo')startGame('duo');
 else{
  if(/^[012]$/.test(incoming.get('nivel')||''))level=Number(incoming.get('nivel'));
  startGame()
 }
}
async function share(){
 const text=resultMessage();
 if(navigator.share){try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}}
 dialog('Comparte tu reto','<textarea readonly aria-label="Resultado"></textarea>'+button('copy','Copiar texto','share',true)+link('download','Guardar juego para compartir')+'<small>También puedes enviar el archivo HTML del juego para abrirlo en un navegador.</small>');
 $('textarea').value=text;on('copy',async()=>{try{await navigator.clipboard.writeText(text);$('#copy').textContent='¡Copiado!'}catch{$('textarea').select();$('#copy').textContent='Selecciona y copia el texto'}});on('download',downloadGame)
}
async function downloadGame(){
 const b=$('#download');b.textContent='Preparando el juego…';
 try{
 let html=window.originalGame;
 if(!html){
  if(location.protocol==='file:'){b.textContent='Abre la copia portátil incluida en el ZIP';return}
  let files=['index.html','game.js','sol.webp','duo.webp','vertical.webp','costa.webp','n.woff','favicon.ico','favicon-32.png','apple-touch-icon.png'];
  let parts=await Promise.all(files.map(async (url,i)=>{
   let r=await fetch(url);if(!r.ok)throw Error();
   if(i<2)return r.text();
   let blob=await r.blob();if(url.endsWith('.ico'))blob=blob.slice(0,blob.size,'image/x-icon');return new Promise((ok,fail)=>{let fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=fail;fr.readAsDataURL(blob)})
  }));
  html=parts[0].replace(/<meta property="og:image"[^>]*>/,'').replace('</head>','<!-- '+await (await fetch('OFL.txt')).text()+' -->\n</head>');for(let i=2;i<files.length;i++)html=html.replaceAll(files[i],parts[i]);
  html=html.replace('<script src="game.js"><\/script>',()=>'<script>window.originalGame="<!doctype html>"+document.documentElement.outerHTML+"\\n";\n'+parts[1]+'<\/script>');
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download='Petanca-al-Sol.html';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);b.textContent='Guardar otra copia'
 }catch{b.textContent='Reintentar descarga'}
}
on('daily',dailyMenu);on('pause',pauseMenu);on('help',help);on('modes',modes);
overlay.onclick=e=>{if(e.target===overlay)back()};
window.addEventListener('blur',()=>{if(drag)cancelAim()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&overlay.hidden&&state!=='over'&&balls.length>1)pauseMenu()});
document.addEventListener('click',e=>{if(e.target.closest('button')){unlock();if(!silent)fx(480,240,.053,.085)}});
openGame();resize();requestAnimationFrame(frame);
