const http=require('http'),fs=require('fs'),crypto=require('crypto'),{WebSocketServer}=require('ws');
const COLORS=['#e5383b','#2f6fed','#22a35a','#f2b705','#8b4ad9','#f77f00','#ef5da8'];
const TIME={easy:10,normal:8,hard:6},SCALE=+process.env.TIME_SCALE||1;
const PROMPTS={
easy:['A happy sun','A cat in a hat','A house on a hill','A fish in a bowl','A snowman','A birthday cake','A rocket','A smiling tree','A turtle','An ice cream tower','A sailboat','A sleepy moon'],
normal:['A dog with wings','An elephant in a hot-air balloon','A cat working as a firefighter','A robot cooking pizza','A dinosaur riding a bicycle','A penguin at the beach','A giraffe on a skateboard','A shark at the dentist','A camel selling lemonade','A frog playing drums','A lion getting a haircut','A monster having a tea party'],
hard:['An octopus playing basketball','A dinosaur working as a doctor','A cat flying an airplane','A robot dancing ballet','A fish living in the desert','An elephant wearing a spacesuit','Half crocodile, half toaster','A snail winning a car race','A cactus giving a hug','A volcano with a cold','A ghost afraid of the dark','A whale stuck in an elevator','A dragon working as a barista','An upside-down city']};
const MORE={easy:['A balloon','A hungry frog','A crown','A kite','A pizza slice','A ladybug','A campfire','A teapot'],
normal:['A bear riding a scooter','An owl reading in bed','A pirate parrot','A cow on the moon','A mouse lifting weights','A duck with an umbrella','A crab taking a selfie','A sloth running late'],
hard:['A jellyfish giving a speech','A knight made of spaghetti','A mermaid in a traffic jam','A kangaroo delivering mail','A cloud going to school','A vampire sunbathing','A turtle with a jet engine','A banana detective']};
for(const k in MORE)PROMPTS[k].push(...MORE[k]);
const rooms=new Map(),page=__dirname+'/index.html';
const server=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});fs.createReadStream(page).pipe(r)});
const send=(ws,m)=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const all=(R,m,not)=>R.players.forEach(p=>p.ws!==not&&send(p.ws,m));
function state(R){R.players.forEach(p=>send(p.ws,{t:'state',code:R.code,you:p.id,token:p.token,host:R.host,phase:R.phase,award:R.award,results:['results','final'].includes(R.phase)?R.results:null,difficulty:R.difficulty,prompt:R.prompt,order:R.order,turn:R.turn,left:Math.max(0,R.ends-Date.now()),
players:R.players.map(x=>({id:x.id,name:x.name,color:x.color,ready:x.ready,online:!!x.ws,score:x.score||0,voted:!!(R.votes&&R.votes[x.id])}))}))}
const later=(R,s,fn)=>{clearTimeout(R.timer);R.ends=Date.now()+s*1000*SCALE;R.timer=setTimeout(fn,s*1000*SCALE)};
function turn(R,i){
 while(i<R.order.length&&!R.players.find(p=>p.id===R.order[i]).ws)i++;
 R.turn=i;
 if(i>=R.order.length){R.phase='done';R.ends=0;return state(R)}
 R.phase='draw';R.started=Date.now();later(R,TIME[R.difficulty],()=>turn(R,i+1));state(R);
}
function ballot(R,i){
 clearTimeout(R.timer);R.votes={};R.award=i;
 if(i>3){R.phase='results';R.ends=0;R.results.forEach(r=>r.winners.forEach(id=>{const p=R.players.find(x=>x.id===id);if(p)p.score=(p.score||0)+r.points}));return state(R)}
 R.phase='vote';later(R,30,()=>count(R));state(R)}
function count(R){
 const n={};Object.values(R.votes).forEach(id=>n[id]=(n[id]||0)+1);
 const top=Math.max(0,...Object.values(n)),winners=top?Object.keys(n).filter(id=>n[id]===top):[];
 R.results.push({winners,votes:top,points:winners.length?3/winners.length:0});ballot(R,R.award+1)}
const check=R=>{const v=R.players.filter(p=>p.ws&&R.order.includes(p.id));if(R.phase==='vote'&&v.length&&v.every(p=>R.votes[p.id]))count(R);else state(R)};
function start(R){
 R.order=R.players.filter(p=>p.ws).map(p=>p.id);
 for(let i=R.order.length-1;i>0;i--){const j=crypto.randomInt(i+1);[R.order[i],R.order[j]]=[R.order[j],R.order[i]]}
 const list=PROMPTS[R.difficulty];let free=list.filter(x=>!R.used.has(x));
 if(!free.length){list.forEach(x=>R.used.delete(x));free=list}
 R.prompt=free[crypto.randomInt(free.length)];R.used.add(R.prompt);
 R.strokes=[];R.turn=0;R.phase='intro';all(R,{t:'canvas',strokes:[]});later(R,4,()=>turn(R,0));state(R);
}
new WebSocketServer({server,maxPayload:16384}).on('connection',ws=>{
 let R,P;ws.alive=true;ws.on('pong',()=>ws.alive=true);
 const err=text=>send(ws,{t:'error',text});
 const attach=()=>{P.ws=ws;state(R);send(ws,{t:'canvas',strokes:R.strokes})};
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw);handle(m)}catch{err('That request did not work.')}});
 function handle(m){
  if(m.t==='peek'){const r=rooms.get(m.code);return send(ws,{t:'taken',colors:r?r.players.map(p=>p.color):[]})}
  if(m.t==='create'||m.t==='join'){
   if(P)return;
   const name=String(m.name||'').trim().slice(0,14);
   let r=rooms.get(m.code);
   if(!name)return err('Enter a nickname.');
   if(!COLORS.includes(m.color))return err('Pick a color.');
   if(m.t==='create'){let code;do{code=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('')}while(rooms.has(code));
    r={code,players:[],host:null,phase:'lobby',difficulty:TIME[m.difficulty]?m.difficulty:'normal',order:[],turn:0,strokes:[],used:new Set(),ends:0,seen:Date.now()};rooms.set(code,r)}
   if(!r)return err('No room with that code. Check it and try again.');
   if(r.phase!=='lobby')return err('That game already started. Join when it returns to the lobby.');
   if(r.players.length>=7)return err('That room is full (7/7).');
   if(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))return err('That nickname is taken.');
   if(r.players.some(p=>p.color===m.color))return err('That color is taken. Pick another.');
   R=r;P={id:crypto.randomUUID(),token:crypto.randomUUID(),name,color:m.color,ready:false};
   R.players.push(P);R.host=R.host||P.id;return attach();
  }
  if(m.t==='rejoin'){const r=rooms.get(m.code),p=r&&r.players.find(x=>x.token===m.token);if(!p)return send(ws,{t:'gone'});R=r;P=p;if(p.ws&&p.ws!==ws)p.ws.close();return attach()}
  if(!P)return;
  const host=P.id===R.host,mine=R.phase==='draw'&&R.order[R.turn]===P.id;
  if(m.t==='ready'&&R.phase==='lobby'){P.ready=!P.ready;state(R)}
  else if(m.t==='difficulty'&&host&&R.phase==='lobby'&&TIME[m.value]){R.difficulty=m.value;state(R)}
  else if(m.t==='start'&&host&&R.phase==='lobby'){
   const on=R.players.filter(p=>p.ws);
   if(on.length<2)return err('You need at least 2 players.');
   if(on.some(p=>p.id!==R.host&&!p.ready))return err('Waiting for everyone to be ready.');
   start(R)}
  else if(m.t==='poll'&&host&&R.phase==='done'){R.results=[];ballot(R,0)}
  else if(m.t==='pick'&&R.phase==='vote'&&m.award===R.award&&R.order.includes(P.id)&&R.order.includes(m.id)&&m.id!==P.id&&!R.votes[P.id]){R.votes[P.id]=m.id;check(R)}
  else if(m.t==='final'&&host&&R.phase==='results'){R.phase='final';state(R)}
  else if((m.t==='again'&&R.phase==='results'||m.t==='reset'&&R.phase==='final')&&host){R.phase='lobby';if(m.t==='reset')R.players.forEach(p=>p.score=0);R.players=R.players.filter(p=>p.ws||p.score);R.players.forEach(p=>p.ready=false);state(R)}
  else if(m.t==='draw'&&mine&&Date.now()<R.ends){
   const pts=(m.pts||[]).slice(0,100).filter(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1000));
   if(!pts.length||typeof m.id!=='string')return;
   let s=R.strokes.find(x=>x.id===m.id);
   if(s&&s.by!==P.id)return;
   if(!s){if(R.strokes.length>=1500)return;s={id:m.id.slice(0,40),by:P.id,turn:R.turn,color:P.color,size:Math.min(40,Math.max(3,+m.size||8)),pts:[]};R.strokes.push(s)}
   const t=Date.now()-R.started,add=pts.map(p=>[p[0],p[1],t]);
   if(s.pts.length+add.length>3000)return;
   s.pts.push(...add);all(R,{t:'draw',s:{...s,pts:add}},ws)}
  else if(m.t==='erase'&&mine){const i=R.strokes.findIndex(s=>s.id===m.id&&s.by===P.id&&s.turn===R.turn);if(i>=0){R.strokes.splice(i,1);all(R,{t:'erase',id:m.id})}}
 }
 ws.on('close',()=>{if(!P||P.ws!==ws)return;P.ws=null;
  if(R.host===P.id){const n=R.players.find(p=>p.ws);if(n)R.host=n.id}
  check(R)});
});
setInterval(()=>rooms.forEach((R,c)=>{if(R.players.some(p=>p.ws)){R.seen=Date.now();R.players.forEach(p=>{const w=p.ws;if(!w)return;if(!w.alive)return w.terminate();w.alive=false;w.ping()})}else if(Date.now()-R.seen>6e5){clearTimeout(R.timer);rooms.delete(c)}}),10000);
server.listen(process.env.PORT||3000,()=>console.log('PASS THE DRAW on http://localhost:'+(process.env.PORT||3000)));
