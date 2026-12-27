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
/*P*/
const WHO='dog,cat,octopus,dinosaur,elephant,penguin,dragon,robot,fish,giraffe,frog,camel,shark,lion,owl,snail,whale,monkey,rabbit,crocodile,turtle,cow,duck,bear,wizard,pirate,astronaut,chef,ghost,alien,knight,mermaid,cactus,banana,teapot,snowman,pizza slice,toaster,cloud,volcano'.split(',');
const DOES='playing basketball,working as a doctor,flying an airplane,dancing ballet,riding a bicycle,cooking pizza,running a restaurant,baking a cake,fighting a fire,playing drums,painting a portrait,surfing a wave,driving a bus,getting a haircut,selling lemonade,taking a selfie,lifting weights,delivering mail,fishing,skateboarding,having a tea party,playing football,teaching a class,washing a car,planting a garden,singing in a band,doing magic,building a sandcastle,walking a pet,reading in bed,going shopping,playing chess,flying a kite,ice skating,fixing a robot,conducting an orchestra,climbing a mountain,opening a huge present,juggling,camping'.split(',');
const WHERE='on the moon,underwater,inside a spaceship,in the desert,on a tiny island,in a traffic jam,on top of a skyscraper,inside a volcano,in a snowstorm,at a wedding,in a haunted house,on a cloud'.split(',');
const WITH='with a hat,with sunglasses,holding a balloon,wearing boots,with butterfly wings,with a crown,in a box,with an umbrella,eating ice cream,with a giant bow,in a car,with a flower,with a backpack,sleeping,under a rainbow'.split(',');
const SAME={pilot:'fly',piloting:'fly',flying:'fly',plane:'airplane',aircraft:'airplane',controlling:'fly',puppy:'dog',kitten:'cat',bike:'bicycle',ballet:'dance',dancing:'dance',performing:'dance',making:'cook',cooking:'cook',baking:'cook'};
const words=t=>new Set(t.toLowerCase().match(/[a-z]+/g).filter(w=>!['a','an','the','is','as','to','of','in','on','with','working','trying'].includes(w)).map(w=>SAME[w]||w));
const similar=(a,b)=>{const x=words(a),y=words(b),n=[...x].filter(w=>y.has(w)).length;return n/(x.size+y.size-n)>=.5};
const FILE=__dirname+'/history.json';let history=[];try{history=JSON.parse(fs.readFileSync(FILE))}catch{}
const any=a=>a[crypto.randomInt(a.length)],an=w=>(/^[aeiou]/.test(w)?'An ':'A ')+w;
function pick(level,used,seen){
 const recent=[...used,...seen,...history.slice(-150).map(h=>h.p)];
 const last=used.length?used[used.length-1]:'';
 let p;for(let i=0;i<300;i++){
  const w=any(WHO);
  p=crypto.randomInt(4)===0?any(PROMPTS[level]):level==='easy'?an(w)+' '+any(WITH):an(w)+' '+any(DOES)+(level==='hard'?' '+any(WHERE):'');
  if(used.includes(p))continue;
  if(i<200&&(recent.some(r=>similar(p,r))||WHO.some(x=>p.includes(x)&&last.includes(x))))continue;
  break}
 return p}
function record(p,room,players){history.push({p,at:Date.now(),room,players});history=history.slice(-1000);fs.writeFile(FILE,JSON.stringify(history),()=>{})}
/*E*/
const AWARD=[2,1,-1],PTS={vote:3,survive:1,guess:1},ITIME={easy:20,normal:15,hard:10};
// word | three lookalike answers | missions that never name the word
const WORDS=`Giraffe|Zebra,Horse,Camel|a very long neck;a small head with two tiny horns;four thin legs;patches all over the coat;a thin tail with a tuft;a tall tree with leaves at head height
Elephant|Rhino,Hippo,Mammoth|a huge floppy ear;a long bendy nose;two curved tusks;thick round feet;a big heavy back;a splash of water in the air
Penguin|Puffin,Duck,Seagull|a white belly;two stiff little wings;orange feet;a short pointed beak;a sheet of ice underneath;something tasty swimming nearby
Octopus|Squid,Jellyfish,Crab|a big rounded head;two curling arms;rows of little suction cups;a pair of sleepy eyes;bubbles rising;seaweed on the sea floor
Lighthouse|Windmill,Castle tower,Chimney|a tall narrow tower;stripes across it;a glass room on top;beams shining outward;rocks at the bottom;waves and a distant boat
Bicycle|Motorbike,Scooter,Tricycle|one spoked wheel;the other wheel;the frame joining things;something to steer with;a place to sit;pedals and a chain
Guitar|Violin,Banjo,Ukulele|a curvy hollow body;a long straight neck;several thin lines stretched along;a round hole;small pegs at one end;music floating away
Castle|Palace,Church,Fortress|a jagged wall top;a tall tower with a pointed roof;a large arched door;a waving flag;water around the base;small narrow windows
Pizza|Pie,Pancake,Cake|a wide circle;lines cutting it into pieces;a bumpy outer edge;round toppings;a stretchy drip from one piece;steam rising
Airplane|Helicopter,Rocket,Bird|a long rounded body;one wide wing;a tail fin;a row of little windows;clouds around it;a trail behind it
Volcano|Mountain,Iceberg,Pyramid|two steep slopes;an open top;liquid running down one side;thick smoke;rocks flying;tiny trees at the foot
Snowman|Scarecrow,Robot,Ghost|a stack of round shapes;stick arms;a pointed nose;a warm scarf;a hat;falling flakes and the ground
Cactus|Tree,Fork,Candle|a tall rounded trunk;an arm bending upward;many tiny spikes;a small flower on top;sand and a pebble;a blazing sun
Camera|Phone,Radio,Binoculars|a box shape;a big round glass in front;a button on top;a strap;a burst of light;a printed picture coming out`.split('\n').map(l=>{const[w,d,m]=l.split('|');return{w,d:d.split(','),m:m.split(';')}});
const TWIST=['Add it in a bold, exaggerated size: ','Show only its outline, sketched fast: ','Give it some texture or shading: ','Add it, plus one motion line: ','Draw it as if seen from the side: '];
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function setup(R){
 let pool=WORDS.filter(x=>!R.usedWords.has(x.w));if(!pool.length){R.usedWords.clear();pool=WORDS}
 const e=pool[crypto.randomInt(pool.length)];R.usedWords.add(e.w);
 const imp=R.order[crypto.randomInt(R.order.length)],parts=mix(e.m);R.imp={id:imp,word:e.w,decoys:e.d,missions:{}};
 R.order.filter(i=>i!==imp).forEach((id,i)=>R.imp.missions[id]=(crypto.randomInt(3)?'Draw ':mix(TWIST)[0])+parts[i%parts.length]);R.prompt=''}
const secretFor=(R,p)=>{
 if(R.mode==='pass'){if(!['draw','write'].includes(R.phase)||R.order[R.turn]!==p.id)return null;const last=R.chain[R.chain.length-1];return R.phase==='draw'?{text:last?last.text:R.phrase,rule:R.rule}:{strokes:last.strokes}}
 return imposterSecret(R,p)};
const imposterSecret=(R,p)=>R.mode!=='imposter'||!R.imp||!['intro','draw','accuse'].includes(R.phase)||!R.order.includes(p.id)?null:p.id===R.imp.id?{imposter:true}:{word:R.imp.word,mission:R.imp.missions[p.id]};
const quiet=R=>R.mode!=='classic'&&['intro','draw','write'].includes(R.phase);
const add=(R,id,n)=>{const p=R.players.find(x=>x.id===id);if(p)p.score=(p.score||0)+n};
function accuse(R){R.phase='accuse';R.votes={};later(R,30,()=>judge(R));state(R)}
function judge(R){
 const n={};Object.values(R.votes).forEach(i=>n[i]=(n[i]||0)+1);const id=R.imp.id,mine=n[id]||0;
 const caught=mine>0&&Object.keys(n).every(k=>k===id||n[k]<mine);
 Object.entries(R.votes).forEach(([v,t])=>{if(t===id)add(R,v,PTS.vote)});
 const survived=R.order.filter(x=>x!==id&&R.votes[x]!==id).length;add(R,id,PTS.survive*survived);
 R.reveal={id,word:R.imp.word,caught,right:null,votes:n,survived};
 if(!caught)return finish(R);
 R.options=choices(R.imp);R.ackd=false;R.phase='guess';later(R,30,()=>finish(R));state(R)}
function choices(imp){const o=new Set([imp.word,...(imp.decoys||[])].filter(Boolean));for(const x of mix(WORDS)){if(o.size>=4)break;o.add(x.w)}return mix([...o].slice(0,4))}
function finish(R){clearTimeout(R.timer);R.phase='reveal';R.ends=0;state(R)}
// optional AI prompts, fetched ahead of time so a round never waits
const AI={easy:[],normal:[],hard:[]},busy={};
async function refill(l){const key=process.env.ANTHROPIC_API_KEY;if(!key||busy[l]||AI[l].length>3)return;busy[l]=true;
 try{const r=await fetch((process.env.ANTHROPIC_BASE_URL||'https://api.anthropic.com')+'/v1/messages',{method:'POST',signal:AbortSignal.timeout(8000),headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},
   body:JSON.stringify({model:'claude-haiku-5-5',max_tokens:600,messages:[{role:'user',content:'Write 15 original, funny, drawable prompts for a party drawing game, '+l+' difficulty, family friendly, each under 12 words, one per line, no numbering. Vary the themes. Avoid ideas like: '+history.slice(-30).map(h=>h.p).join('; ')}]})});
  if(!r.ok)throw Error('status '+r.status);
  const text=(await r.json()).content.map(c=>c.text||'').join('\n');
  for(const p of text.split('\n').map(x=>x.replace(/^[-*\d.) ]+/,'').trim()))if(p.length>7&&p.length<81&&!p.endsWith(':')&&![...history.slice(-300).map(h=>h.p),...AI[l]].some(q=>similar(p,q)))AI[l].push(p);
 }catch(e){console.log('AI prompts unavailable:',e.message)}busy[l]=false}
/*L*/
// hand-written prompts: mode|difficulty|category|prompts. Add lines or items here to grow the library.
const LIB=`n|easy|Animals|A frog wearing a crown;A penguin with a suitcase;A cow on a swing;A snail with a jetpack;An owl drinking coffee;A pig in rain boots;A sheep getting a tan;A crab holding balloons;A sloth alarm clock;A duck with a mustache
n|easy|Food|An angry tomato;A melting popsicle crying;A burger taking a nap;A carrot lifting weights;A shy watermelon;A donut wearing glasses;An egg afraid of a pan;A lemon making a sour face;A sandwich in pyjamas;Popcorn escaping the bag
n|easy|Objects|A sleepy lamp;A sock looking for its twin;A dancing kettle;A nervous balloon near a cactus;A clock running late;An umbrella in the bath;A chair with tired legs;A phone begging for battery;A haunted washing machine;A pencil with a haircut
n|normal|Funny situations|A penguin robbing a bank;A cat giving a presidential speech;A man arguing with his fridge;A police officer chasing a flying chicken;A baby teaching a professor;A millionaire sleeping in a supermarket;A king afraid of butterflies;A lifeguard who cannot swim;A dentist scared of teeth;A wedding interrupted by goats;A chef serving a single pea;A waiter skating with soup;A barber for a very hairy monster;A selfie with an unimpressed camel;A judge judging a sandcastle;A clown at a serious meeting
n|normal|Jobs|A shark driving a taxi;A crocodile working as a dentist;A giraffe as a window cleaner;An octopus directing traffic;A bear running a flower shop;A ghost at a job interview;A dragon working as a candle maker;A kangaroo delivering parcels;A vampire working at a blood donation desk;A mummy selling bandages
n|normal|Strange mixes|A banana fighting a giant strawberry;A chicken in a racing car;A camel exploring space;A fish walking its pet human;A cactus at a balloon party;A robot with stage fright;A yeti at the beach;A mermaid learning to ski;A skeleton eating spaghetti;A turtle winning a sprint
n|hard|Impossible places|A city where everyone walks upside down;A nightclub for aliens under a manhole;A luxury hotel inside a whale;A school on the back of a turtle;A library where books fly away;A farm that grows furniture;An airport for dragons;A supermarket on the moon;A village inside a teapot;A highway made of noodles
n|hard|Wild ideas|A superhero whose power is causing sneezes;A restaurant where the food is alive;A world where pets keep humans;A machine that folds clouds;A car that thinks it is a submarine;A mirror that shows yesterday;A volcano holding in a sneeze;A statue sneaking out for lunch;A thief stealing the sunset;A tree that collects phones
p|easy|Animals|A king riding a giant flamingo;A rich cat buying an island;A gorilla in a sports car;A dog scoring a penalty;A hamster lifting a car;A parrot reading the news;A panda stuck in a slide;A horse taking a bubble bath;A rabbit magician losing his hat;A whale using a tiny umbrella
p|easy|Silly moments|A giant baby stomping a tiny city;A superhero stuck in an elevator;A grandma winning an arm wrestle;A man chasing his runaway toupee;A birthday cake blowing out a person;A snowman sunbathing;A boy vacuuming the beach;A girl walking a pet cloud;A dad asleep in a shopping cart;A queen on a skateboard
p|normal|Characters|A zombie catching the wedding bouquet;A wizard flipping burgers;A pirate opening a beauty salon;A detective hunting a missing pizza;An alien ordering at a restaurant;A singer performing for penguins;A dinosaur failing its driving test;A ninja caught by a squeaky floor;A knight afraid of a duckling;An astronaut who locked himself out;A cowboy riding a vacuum cleaner;A viking doing yoga;A genie granting wishes to a goldfish;A vampire at a garlic festival;A robot on a first date;A mermaid running a marathon
p|normal|Activities|A football player wrestling an octopus;A businessman negotiating with a dog;A shark applying sunscreen;A magician sawing a sandwich;A chef juggling live lobsters;A monkey conducting an orchestra;A bride parachuting into her wedding;A ghost bowling with pumpkins;A sumo wrestler doing ballet;A farmer interviewing a scarecrow
p|hard|Stories|A time traveller explaining wifi to a caveman;A penguin lawyer defending a stolen fish;An octopus babysitting eight crying babies;A tourist haggling with a sphinx;A mayor cutting a ribbon that fights back;A sleepwalker leading a parade of cats;A dragon returning a faulty toaster;A spy hiding inside a birthday cake;A scientist who shrank his boss;A lion attending anger management`.split('\n').flatMap(l=>{const[m,d,c,list]=l.split('|');return list.split(';').map(p=>({m,d,c,p}))});
const PAL=[...COLORS,'#111111','#8d5524','#9aa0a6','#38bdf8'];
function curated(R,seen){const m=R.mode==='pass'?'p':'n';let a=LIB.filter(x=>x.m===m&&x.d===R.difficulty&&!R.used.has(x.p));
 if(!a.length)return;const unseen=a.filter(x=>!seen.includes(x.p));if(unseen.length)a=unseen;
 const c=any([...new Set(a.map(x=>x.c))]);return any(a.filter(x=>x.c===c)).p}
/*E2*/
function fresh(R){const l=R.difficulty,q=AI[l],seen=[...R.used,...R.players.flatMap(p=>p.seen||[])];let p;
 while(q.length&&!p){const x=q.shift();if(!seen.some(y=>similar(x,y)))p=x}
 p=p||curated(R,seen)||pick(l,[...R.used],seen);R.used.add(p);record(p,R.code,R.players.map(x=>x.name));refill(l);return p}
function passTurn(R,i){
 while(i<R.order.length&&!R.players.find(p=>p.id===R.order[i]).ws)i++;
 R.turn=i;if(i>=R.order.length){clearTimeout(R.timer);R.phase='chain';R.ends=0;return state(R)}
 const last=R.chain[R.chain.length-1],d=!last||last.type==='text';
 R.phase=d?'draw':'write';R.strokes=[];R.draft='';R.started=Date.now();
 R.rule=d&&R.difficulty==='hard'?['line','brush'][crypto.randomInt(2)]:null;
 all(R,{t:'canvas',strokes:[]});later(R,d?20:15,()=>endStep(R));state(R)}
function endStep(R){const p=R.players.find(x=>x.id===R.order[R.turn]),who={by:p.id,name:p.name,color:p.color,av:p.av};
 if(R.phase==='draw'&&R.strokes.length)R.chain.push({...who,type:'draw',strokes:R.strokes});
 if(R.phase==='write'&&R.draft)R.chain.push({...who,type:'text',text:R.draft});
 passTurn(R,R.turn+1)}
function changed(R){const t=R.chain.filter(c=>c.type==='text').pop();if(!t)return null;const a=words(R.phrase),b=words(t.text),n=[...a].filter(w=>b.has(w)).length;return{final:t.text,percent:Math.round(100*(1-n/(new Set([...a,...b]).size||1)))}}
const rooms=new Map(),page=__dirname+'/index.html';
const server=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});fs.createReadStream(page).pipe(r)});
const send=(ws,m)=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const all=(R,m,not)=>R.players.forEach(p=>p.ws!==not&&send(p.ws,m));
function state(R,only){(only?[only]:R.players).forEach(p=>send(p.ws,{t:'state',code:R.code,you:p.id,token:p.token,host:R.host,phase:R.phase,theme:R.theme,award:R.award,results:['results','final'].includes(R.phase)?R.results:null,difficulty:R.difficulty,prompt:R.prompt,chain:R.phase==='chain'?R.chain:null,phrase:R.phase==='chain'?R.phrase:null,changed:R.phase==='chain'?changed(R):null,ackd:!!R.ackd,mode:R.mode,secret:secretFor(R,p),reveal:['reveal','final'].includes(R.phase)?R.reveal:R.phase==='guess'?{id:R.reveal.id,votes:R.reveal.votes}:null,okd:R.ok?[...R.ok]:[],hostGone:R.players.some(x=>x.id===R.host&&!x.ws&&Date.now()-x.left>=180000*SCALE),options:R.phase==='guess'&&p.id===R.imp.id?R.options:null,order:R.order,turn:R.turn,left:Math.max(0,R.ends-Date.now()),
players:R.players.map(x=>({id:x.id,name:x.name,color:x.color,ready:x.ready,online:!!x.ws,av:x.av,score:x.score||0,voted:!!(R.votes&&R.votes[x.id])}))}))}
const later=(R,s,fn)=>{clearTimeout(R.timer);R.ends=Date.now()+s*1000*SCALE;R.timer=setTimeout(fn,s*1000*SCALE)};
function turn(R,i){
 if(R.mode==='pass')return passTurn(R,i);
 while(i<R.order.length&&!R.players.find(p=>p.id===R.order[i]).ws)i++;
 R.turn=i;
 if(i>=R.order.length){if(R.mode==='imposter')return accuse(R);R.phase='done';R.ends=0;return state(R)}
 R.phase='draw';R.started=Date.now();later(R,(R.mode==='imposter'?ITIME:TIME)[R.difficulty],()=>turn(R,i+1));state(R);
}
function ballot(R,i){
 clearTimeout(R.timer);R.votes={};R.award=i;
 if(i>2){R.phase='results';R.ends=0;R.results.forEach(r=>r.winners.forEach(id=>{const p=R.players.find(x=>x.id===id);if(p)p.score=(p.score||0)+r.points}));return state(R)}
 R.phase='vote';later(R,30,()=>count(R));state(R)}
function count(R){
 const n={};Object.values(R.votes).forEach(id=>n[id]=(n[id]||0)+1);
 const top=Math.max(0,...Object.values(n)),lead=Object.keys(n).filter(id=>n[id]===top),tie=lead.length>1,winners=lead.length===1?lead:[];
 R.results.push({winners,tie,votes:top,points:winners.length?AWARD[R.award]:0});ballot(R,R.award+1)}
const check=R=>{if(R.phase==='accuse'){const v=R.players.filter(p=>p.ws&&R.order.includes(p.id));if(v.length&&v.every(p=>R.votes[p.id]))return judge(R)}const v=R.players.filter(p=>p.ws&&R.order.includes(p.id));if(R.phase==='vote'&&v.length&&v.every(p=>R.votes[p.id]))count(R);else state(R)};
function gate(R){
 if(R.phase!=='intro')return;
 const need=R.players.filter(p=>R.order.includes(p.id)&&(p.ws||Date.now()-p.left<20000*SCALE));
 if(need.length>=2&&need.every(p=>R.ok.has(p.id)))turn(R,0);else state(R)}
function start(R){
 R.order=R.players.filter(p=>p.ws).map(p=>p.id);
 for(let i=R.order.length-1;i>0;i--){const j=crypto.randomInt(i+1);[R.order[i],R.order[j]]=[R.order[j],R.order[i]]}
 if(R.mode==='imposter')setup(R);else if(R.mode==='pass'){R.phrase=fresh(R);R.chain=[];R.prompt=''}else R.prompt=fresh(R);
 R.strokes=[];R.turn=0;R.phase='intro';all(R,{t:'canvas',strokes:[]});clearTimeout(R.timer);R.ok=new Set();R.ends=0;state(R);
}
new WebSocketServer({server,maxPayload:65536}).on('connection',ws=>{
 let R,P;ws.alive=true;ws.on('pong',()=>ws.alive=true);
 const err=text=>send(ws,{t:'error',text});
 const attach=()=>{P.ws=ws;state(R);send(ws,{t:'canvas',strokes:R.mode==='pass'&&R.order[R.turn]!==P.id?[]:R.strokes});send(ws,{t:'log',chat:R.chat})};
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
    r={code,players:[],host:null,phase:'lobby',difficulty:TIME[m.difficulty]?m.difficulty:'normal',order:[],turn:0,strokes:[],used:new Set(),usedWords:new Set(),mode:'classic',theme:0,rid:crypto.randomUUID(),chat:[],mid:0,ends:0,seen:Date.now()};rooms.set(code,r)}
   if(!r)return err('No room with that code. Check it and try again.');
   if(r.phase!=='lobby')return err('That game already started. Join when it returns to the lobby.');
   if(r.players.length>=7)return err('That room is full (7/7).');
   if(r.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))return err('That nickname is taken.');
   if(r.players.some(p=>p.color===m.color))return err('That color is taken. Pick another.');
   refill(r.difficulty);R=r;P={id:crypto.randomUUID(),token:crypto.randomUUID(),name,color:m.color,ready:false,av:/^[0-9]{1,16}$/.test(m.av)?m.av:'000',said:[],seen:(Array.isArray(m.seen)?m.seen:[]).filter(x=>typeof x==='string').slice(-400).map(x=>x.slice(0,100))};
   R.players.push(P);R.host=R.host||P.id;return attach();
  }
  if(m.t==='rejoin'){const r=rooms.get(m.code),p=r&&r.players.find(x=>x.token===m.token);if(!p)return send(ws,{t:'gone'});R=r;P=p;if(p.ws&&p.ws!==ws)p.ws.close();return attach()}
  if(!P)return;
  if(m.t==='voice'){
   const{LIVEKIT_URL:url,LIVEKIT_API_KEY:key,LIVEKIT_API_SECRET:secret}=process.env;
   if(!url||!key||!secret)return send(ws,{t:'voice',off:true});
   const b=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),now=Math.floor(Date.now()/1000);
   const body=b({alg:'HS256',typ:'JWT'})+'.'+b({iss:key.trim(),sub:P.id,name:P.name,nbf:now-30,exp:now+600,video:{room:'ptd-'+R.rid,roomJoin:true,canPublish:true,canSubscribe:true,canPublishData:false,canPublishSources:['microphone']}});
   return send(ws,{t:'voice',url:url.trim(),token:body+'.'+crypto.createHmac('sha256',secret.trim()).update(body).digest('base64url')})}
  if(m.t==='say'){
   if(quiet(R))return err('Chat is closed until this round’s secrets are out.');const now=Date.now();P.said=P.said.filter(t=>now-t<5000);if(P.said.length>=5)return err('Slow down a little.');
   const k=Number.isInteger(m.sticker)&&m.sticker>=0&&m.sticker<12?m.sticker:null,text=k===null?String(m.text||'').trim().slice(0,200):'';
   if(k===null&&!text)return;P.said.push(now);const c={id:++R.mid,by:P.id,name:P.name,color:P.color,av:P.av,text,sticker:k,at:now};
   R.chat.push(c);R.chat=R.chat.slice(-60);return all(R,{t:'msg',c})}
  if(m.t==='avatar'){if(/^[0-9]{1,16}$/.test(m.v)){P.av=m.v;state(R)}return}
  const host=P.id===R.host,mine=R.phase==='draw'&&R.order[R.turn]===P.id;
  if(m.t==='ready'&&R.phase==='lobby'){P.ready=!P.ready;state(R)}
  else if(m.t==='theme'&&host&&R.phase==='lobby'&&Number.isInteger(m.v)&&m.v>=0&&m.v<6){R.theme=m.v;state(R)}
  else if(m.t==='mode'&&host&&R.phase==='lobby'&&['classic','imposter','pass'].includes(m.v)&&m.v!==R.mode){R.mode=m.v;R.players.forEach(p=>p.score=0);state(R)}
  else if(m.t==='sus'&&R.phase==='accuse'&&R.order.includes(P.id)&&R.order.includes(m.id)&&m.id!==P.id&&!R.votes[P.id]){R.votes[P.id]=m.id;check(R)}
  else if(m.t==='guess'&&R.phase==='guess'&&P.id===R.imp.id&&R.options.includes(m.v)){R.reveal.right=m.v===R.imp.word;if(R.reveal.right)add(R,P.id,PTS.guess);finish(R)}
  else if(m.t==='final'&&host&&R.phase==='reveal'){R.phase='final';state(R)}
  else if(m.t==='again'&&host&&R.phase==='reveal'){R.phase='lobby';R.players=R.players.filter(p=>p.ws||p.score||p.id===R.host);R.players.forEach(p=>p.ready=false);state(R)}
  else if(m.t==='ok'&&R.phase==='intro'&&R.order.includes(P.id)){R.ok.add(P.id);gate(R)}
  else if(m.t==='give'&&host&&R.players.some(p=>p.id===m.id&&p.ws)){R.host=m.id;state(R)}
  else if(m.t==='claim'&&R.players.some(x=>x.id===R.host&&!x.ws&&Date.now()-x.left>=180000*SCALE)){R.host=P.id;state(R)}
  else if(m.t==='sync')state(R,P);
  else if(m.t==='done'&&mine&&R.mode!=='classic'&&m.turn===R.turn){if(R.mode==='pass')endStep(R);else turn(R,R.turn+1)}
  else if((m.t==='draft'||m.t==='submit')&&R.phase==='write'&&R.order[R.turn]===P.id&&m.turn===R.turn){R.draft=String(m.text||'').trim().slice(0,100);if(m.t==='submit'&&R.draft)endStep(R)}
  else if(m.t==='again'&&host&&R.phase==='chain'){R.phase='lobby';R.chain=[];R.players.forEach(p=>p.ready=false);state(R)}
  else if(m.t==='seen'&&R.phase==='guess'&&P.id===R.imp.id&&!R.ackd){R.ackd=true;later(R,20,()=>finish(R));state(R)}
  else if(m.t==='difficulty'&&host&&R.phase==='lobby'&&TIME[m.value]){R.difficulty=m.value;state(R)}
  else if(m.t==='start'&&host&&R.phase==='lobby'){
   const on=R.players.filter(p=>p.ws);
   if(on.length<(R.mode==='classic'?2:3))return err('You need at least '+(R.mode==='classic'?2:3)+' players.');
   if(on.some(p=>p.id!==R.host&&!p.ready))return err('Waiting for everyone to be ready.');
   start(R)}
  else if(m.t==='poll'&&host&&R.phase==='done'){R.results=[];ballot(R,0)}
  else if(m.t==='pick'&&R.phase==='vote'&&m.award===R.award&&R.order.includes(P.id)&&R.order.includes(m.id)&&m.id!==P.id&&!R.votes[P.id]){R.votes[P.id]=m.id;check(R)}
  else if(m.t==='final'&&host&&R.phase==='results'){R.phase='final';state(R)}
  else if((m.t==='again'&&R.phase==='results'||m.t==='reset'&&R.phase==='final')&&host){R.phase='lobby';if(m.t==='reset')R.players.forEach(p=>p.score=0);R.players=R.players.filter(p=>p.ws||p.score||p.id===R.host);R.players.forEach(p=>p.ready=false);state(R)}
  else if(m.t==='draw'&&mine&&Date.now()<R.ends){
   const pts=(m.pts||[]).slice(0,100).filter(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1000));
   if(!pts.length||typeof m.id!=='string')return;
   let s=R.strokes.find(x=>x.id===m.id);
   if(s&&s.by!==P.id)return;
   if(!s){if(R.strokes.length>=1500||(R.mode==='pass'&&R.rule==='line'&&R.strokes.length))return;s={id:m.id.slice(0,40),by:P.id,turn:R.turn,color:R.mode==='pass'&&PAL.includes(m.color)?m.color:P.color,size:Math.min(40,Math.max(3,+m.size||8)),pts:[]};R.strokes.push(s)}
   const t=Date.now()-R.started,add=pts.map(p=>[p[0],p[1],t]);
   if(s.pts.length+add.length>3000)return;
   s.pts.push(...add);R.mode!=='pass'&&all(R,{t:'draw',s:{...s,pts:add}},ws)}
  else if(m.t==='erase'&&mine){const i=R.strokes.findIndex(s=>s.id===m.id&&s.by===P.id&&s.turn===R.turn);if(i>=0){R.strokes.splice(i,1);R.mode!=='pass'&&all(R,{t:'erase',id:m.id})}}
 }
 ws.on('close',()=>{if(!P||P.ws!==ws)return;P.ws=null;P.left=Date.now();
  const r=R;setTimeout(()=>gate(r),20100*SCALE);setTimeout(()=>state(r),180100*SCALE);
  check(R)});
});
setInterval(()=>rooms.forEach((R,c)=>{if(R.players.some(p=>p.ws)){R.seen=Date.now();R.players.forEach(p=>{const w=p.ws;if(!w)return;if(!w.alive)return w.terminate();w.alive=false;w.ping()})}else if(Date.now()-R.seen>6e5){clearTimeout(R.timer);rooms.delete(c)}}),10000);
server.listen(process.env.PORT||3000,()=>console.log('PASS THE DRAW on http://localhost:'+(process.env.PORT||3000)));
