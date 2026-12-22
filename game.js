import forestURL from './forest.png';import unitsURL from './units.png'
import './game.css'
const types=[
 ['Druid','Rapid thorn bolts',50,310,13,.48,'#a1ff60'],
 ['Frost wolf','Slows enemies',65,248,20,.8,'#75eaff'],
 ['Iron bear','Hits groups',85,193,52,1.3,'#ffb74f']
]
const $=s=>document.querySelector(s)
const icon=i=>`<i style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`
$('#app').innerHTML=`
<header><span>✦ &nbsp; THE ELDER WOOD &nbsp; ✦</span><h1>Thornwatch</h1></header>
<section><article>
<div class="field"><canvas width="1536" height="1024" aria-label="Forest battlefield. Choose a guardian, then select a gold circle."></canvas>
<div id="veil" hidden><h2></h2><p></p><button id="again"></button></div></div>
<div class="hud"><b>♥ <em id="hp"></em></b><b>${icon(8)} <em id="gold"></em></b><b>◷ <em id="clock"></em></b><button id="sound" aria-label="Toggle sound">♫</button><button id="pause" aria-label="Pause">Ⅱ</button></div>
</article><aside>
<div class="queen">${icon(6)}<div><small>YOUR QUEST</small>Defend the Elder Tree for <strong>60 seconds</strong>.</div></div>
<h3>Summon guardians</h3>
<div id="cards">${types.map(([name,desc,cost],i)=>`<button data-unit="${i}">${icon(i)}<span>${name}<small>${desc}</small></span><strong>${cost}</strong></button>`).join('')}</div>
<button id="stag">${icon(7)}<span>Spirit stag<small id="spell"></small></span></button>
<div id="hint" role="status"></div>
<button id="start"></button>
</aside></section>`
const canvas=$('canvas'), ctx=canvas.getContext('2d'), sheet=new Image(), map=new Image()
sheet.src=unitsURL;map.src=forestURL
const route=[[-30,270],[135,244],[367,278],[500,266],[748,218],[909,201],[996,210],[1068,241],[1111,292],[1105,345],[1062,393],[977,421],[850,436],[472,440],[376,454],[303,485],[243,534],[215,594],[226,644],[276,692],[365,728],[480,744],[685,723],[860,708],[953,723],[1130,786],[1210,792],[1309,756]]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
let length=0
const path=route.map(([x,y],i)=>({x,y,d:i?length+=Math.hypot(x-route[i-1][0],y-route[i-1][1]):0}))
function point(d){
 let i=1
 while(i<path.length-1&&path[i].d<d)i++
 const a=path[i-1],b=path[i],f=(d-a.d)/(b.d-a.d)
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,flip:b.x<a.x}
}
const sites=[[295,378],[549,358],[838,335],[1235,339],[462,580],[767,572],[988,560],[350,845],[848,830]]
let slots,army,fx,gold,hp,time,mode,choice,selected,hover,next,count,cool,stag,kills,boss,muted=false,audio
function tone(freq,duration=.12){
 if(muted||!audio)return
 const osc=audio.createOscillator(),gain=audio.createGain()
 osc.frequency.value=freq; gain.gain.value=.045
 gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)
}
function reset(){
 slots=sites.map(([x,y])=>({x,y,type:-1,lvl:1,cd:0}))
 army=[];fx=[];gold=160;hp=10;time=0;mode='plan';choice=0;selected=hover=null
 next=count=cool=kills=0;stag=null;boss=false;$('#veil').hidden=true
 hint('Place a druid on a gold circle.');ui()
}
function hint(s){$('#hint').textContent=s}
const cost=s=>Math.floor(types[s.type][2]*.75*s.lvl)
function ui(){
 $('#hp').textContent=hp+' / 10';$('#gold').textContent=gold
 $('#clock').textContent='0'+(time<1?'1:00': '0:'+String(Math.ceil(60-time)).padStart(2,'0'))
 $('#pause').disabled=mode!=='run'
 $('#stag').disabled=mode!=='run'||cool>0
 $('#spell').textContent=cool>0?'Ready in '+Math.ceil(cool)+'s':'Tramples the entire road'
 document.querySelectorAll('[data-unit]').forEach((el,i)=>{
 el.classList.toggle('chosen',!selected&&choice===i);el.disabled=gold<types[i][2]
 })
 const btn=$('#start')
 btn.textContent=selected?(selected.lvl===3?'Max level · Done':'Upgrade · '+cost(selected)+' gold'):mode==='plan'?'Begin siege  ›':boss?'Santa has arrived!':'Wave '+(1+Math.floor(time/15))+' / 4'
 btn.disabled=selected?selected.lvl<3&&gold<cost(selected):mode!=='plan'
}
for(const el of document.querySelectorAll('[data-unit]'))el.onclick=()=>{
 choice=+el.dataset.unit;selected=null;hint('Tap a gold circle to summon your '+types[choice][0].toLowerCase()+'.');ui()
}
function nearest(e){
 const r=canvas.getBoundingClientRect(),p={x:(e.clientX-r.left)*1536/r.width,y:(e.clientY-r.top)*1024/r.height}
 return slots.find(s=>distance(p,s)<85)
}
canvas.onpointermove=e=>{hover=nearest(e)}
canvas.onpointerleave=()=>hover=null
canvas.onclick=e=>{
 if(!['plan','run'].includes(mode))return
 const s=nearest(e);selected=null
 if(!s)hint('Choose a guardian and tap a gold circle.')
 else if(s.type>=0){
 selected=s;hint(types[s.type][0]+' · Level '+s.lvl+' · Tap the meadow to cancel.')
 }else if(gold>=types[choice][2]){
 s.type=choice;gold-=types[choice][2];tone(620)
 hint(mode==='plan'?'Summon more or begin the siege.':'Tap a guardian to upgrade it.')
 }else hint('Earn more gold by defeating invaders.')
 ui()
}
$('#start').onclick=()=>{
 if(selected){
 if(selected.lvl<3&&gold>=cost(selected)){gold-=cost(selected);selected.lvl++;tone(800)}
 selected=null;hint('Choose another guardian or tap a circle.')
 }else if(mode==='plan'){
 if(!slots.some(s=>s.type>=0)){hint('Summon a guardian before the siege.');return}
 if(window.AudioContext)audio??=new AudioContext()
 mode='run';tone(320,.4);hint('Tap a guardian to upgrade. Call the stag against crowds!')
 }
 ui()
}
$('#sound').onclick=()=>{muted=!muted;$('#sound').textContent=muted?'×♫':'♫';tone(550)}
function overlay(state,title,desc){
 mode=state;$('#veil').hidden=false;$('#veil h2').textContent=title;$('#veil p').textContent=desc
 $('#again').textContent=state==='pause'?'Resume':'Play again';ui()
}
$('#pause').onclick=()=>overlay('pause','Paused','The forest waits.')
$('#again').onclick=()=>{if(mode==='pause'){mode='run';$('#veil').hidden=true;ui()}else reset()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')$('#pause').click()})
$('#stag').onclick=()=>{cool=17;stag=length;tone(880,.7);ui()}
function spawn(kind){
 const life=kind===5?1500:(kind===4?120:48)*(1+time/42)
 army.push({...point(0),d:0,kind,life,max:life,speed:kind===5?210:kind===4?166:235+time*1.1,slow:0})
}
function tick(dt){
 time=Math.min(60,time+dt);cool=Math.max(0,cool-dt)
 if(time>=41&&!boss){spawn(5);boss=true;hint('Santa costs 6 hearts. Send the stag!')}
 if(time>=next&&time<49){spawn(++count%4===0?4:3);next+=1.24-Math.floor(time/15)*.235}
 if(stag!==null){
 const prev=stag;stag-=dt*1340
 for(const a of army)if(a.d<=prev&&a.d>=stag){a.life-=85;a.slow=1.5}
 if(stag<0)stag=null
 }
 for(const s of slots){
 if(s.type<0||(s.cd-=dt)>0)continue
 const [,,,range,damage,reload,color]=types[s.type]
 let target
 for(const a of army)if(a.life>0&&distance(a,s)<range&&(!target||target.d<a.d))target=a
 if(!target)continue
 s.cd=reload;s.flip=target.x<s.x
 for(const a of army)if(a===target||(s.type===2&&distance(a,target)<148)){
 a.life-=damage*(1+.78*(s.lvl-1));if(s.type===1)a.slow=1.55
 }
 fx.push({s,x:target.x,y:target.y-26,t:.21,color});tone([465,690,120][s.type],.08)
 }
 fx=fx.filter(f=>(f.t-=dt)>0)
 army=army.filter(a=>{
 if(a.life<=0){gold+=a.kind===5?80:a.kind===4?13:8;kills++;return false}
 a.slow-=dt;a.d+=dt*a.speed*(a.slow>0?.48:1)
 if(a.d>=length){hp=Math.max(0,hp-(a.kind===5?6:a.kind===4?2:1));tone(76,.5);return false}
 Object.assign(a,point(a.d));return true
 })
 if(!hp)overlay('lost','The tree fell',Math.floor(time)+' seconds held · '+kills+' invaders defeated')
 else if(time>=60)overlay('won','The grove stands!',kills+' invaders defeated · '+hp+' hearts left')
 ui()
}
function oval(x,y,w,h,fill,line,width=3){
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()
 if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke()}
}
function sprite(i,x,y,size,flip=false){
 const u=sheet.width/3
 ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1)
 oval(0,0,size*.41,size*.1,'#06110db0')
 ctx.drawImage(sheet,i%3*u+2,Math.floor(i/3)*u+2,u-5,u-7,-size/2,-size*.94,size,size)
 ctx.restore()
}
function draw(t){
 ctx.drawImage(map,0,0,1536,1024)
 const focus=selected||hover
 if(focus){const r=types[focus.type<0?choice:focus.type][3];oval(focus.x,focus.y,r,r,'#ecffad24','#fff5a8bf')}
 for(const s of slots){
 const {x,y}=s
 if(s.type<0){
 oval(x,y+5,53,42,'#10231fc4','#453416',7)
 oval(x,y,51,40,s===hover?'#92702d':'#18382be6','#ffe290',5)
 oval(x,y,43,33,'transparent','#ad884c',2)
 ctx.fillStyle='#ffebae';ctx.fillRect(x-19,y-3,38,6);ctx.fillRect(x-3,y-18,6,36)
 }else{
 oval(x,y,52,21,'#234637','#e7c876',4)
 sprite(s.type,x,y,124+(s.cd>.4?5:0),s.flip)
 for(let j=0;j<s.lvl;j++)oval(x+(j-(s.lvl-1)/2)*17,y+14,7,7,'#ffde6b','#473009')
 }
 }
 for(const a of army){
 const size=a.kind===5?138:a.kind===4?89:76
 sprite(a.kind,a.x,a.y+15+Math.sin(a.d/13)*5,size,a.flip)
 ctx.fillStyle='#240f12';ctx.fillRect(a.x-33,a.y-size+1,66,11)
 ctx.fillStyle=a.slow>0?'#62faff':'#fa5647';ctx.fillRect(a.x-30,a.y-size+3,60*a.life/a.max,6)
 }
 for(const f of fx){
 ctx.save();ctx.globalAlpha=f.t/.21;ctx.strokeStyle=f.color;ctx.shadowColor=f.color;ctx.shadowBlur=14;ctx.lineWidth=7
 ctx.beginPath();ctx.moveTo(f.s.x,f.s.y-57);ctx.lineTo(f.x,f.y);ctx.stroke()
 oval(f.x,f.y,(.22-f.t)*(f.s.type===2?660:130),(.22-f.t)*110,'#ffffff50',f.color);ctx.restore()
 }
 if(stag!==null){const p=point(stag);sprite(7,p.x,p.y,175,!p.flip)}
 for(let i=0;i<55;i++)oval((i*379+15*Math.sin(i+t))%1536,(i*211+t*13)%1024,3,3,'rgba(255,244,154,'+(.45+.4*Math.sin(i+t*2))+')')
}
let last=0
function frame(ms){
 const dt=Math.min(.1,(ms-last)/1000);last=ms
 if(mode==='run')tick(dt)
 draw(ms/1000);requestAnimationFrame(frame)
}
reset()
Promise.all([sheet.decode(),map.decode()]).then(()=>requestAnimationFrame(frame))
