import './mrjack_board.mjs';
import './mrjack_engine.mjs';
const E=globalThis.MrJackEngine;
export const TURN_MS=60000,GRACE_MS=10000,DETECT_MS=6000,AI_MIN_MS=1000,AI_MAX_MS=5000;
const copy=x=>JSON.parse(JSON.stringify(x)),rand=n=>Math.floor(Math.random()*n),pick=a=>a.length?a[rand(a.length)]:null;
function sideSeat(st,side){return st.srv.roles[side];}
function actorSeat(st){return sideSeat(st,E.actor(st.game));}
function key(g){return g.phase==='witness'?'w:'+g.round:g.round+':'+g.step;}
function begin(ctx,now){
 const names=['بازیکن اول','بازیکن دوم'],av=[-1,-1];for(const x of ctx.seats){names[x.seat]=x.name;av[x.seat]=x.av;}
 const jackSeat=rand(2),roles={jack:jackSeat,detective:1-jackSeat};
 const g=E.newGame({mode:'online',role:'jack'});g.mode='online';g.humanSide=null;g.gameId='mrjack-'+ctx.code+'-'+now.toString(36);g.startedAt=now;g.playerName='';g.seatNames=names;g.seatAv=av;
 const st={game:g,srv:{roles,ai:[false,false],sub:{},disconnectAt:{},privateAlibi:[null,null],deadline:now+TURN_MS,turnKey:key(g),nextAt:now+AI_MIN_MS+rand(AI_MAX_MS-AI_MIN_MS+1),done:false,startedAt:now}};
 return st;
}
function validMove(g,id,to){const p=E.character(g,id);if(!p)return false;let list=E.legalMoves(g,id);const target=E.character(g,g.jackId);if(E.actor(g)==='detective'&&target&&target.pos===to){const old=target.pos;target.pos=null;list=list.concat(E.legalMoves(g,id));target.pos=old;}return list.includes(to);}
function playAbility(g){const id=g.activeCard;try{
 if(id==='watson')return E.ability(g,{direction:rand(6)});
 if(id==='smith'&&g.lamps.length&&g.darkLamps.length)return E.ability(g,{from:pick(g.lamps),to:pick(g.darkLamps)});
 if(id==='lestrade'){const from=pick(g.blockedExits),to=pick(globalThis.MrJackBoard.cells.filter(c=>c.exit&&!g.blockedExits.includes(c.id)));if(from&&to)return E.ability(g,{from,to:to.id});}
 if(id==='bert'){const from=pick(g.holes),to=pick(globalThis.MrJackBoard.cells.filter(c=>c.terrain==='street'&&!g.holes.includes(c.id)&&!g.characters.some(p=>p.pos===c.id)));if(from&&to)return E.ability(g,{from,to:to.id});}
 if(id==='gull'){E.skipAbility(g);return {ok:true};}
 if(id==='holmes')return E.ability(g,{});
 }catch(_){} return E.skipAbility(g)?{ok:true}:{ok:false};}
function botStep(st){const g=st.game,side=E.actor(g);
 if(g.phase==='activation'){E.cpuAction(g);return true;}
 if(g.phase==='witness'){E.startNextRound(g);return true;}
 if(g.phase==='gull-choice'){E.skipAbility(g);return true;}
 if(g.phase==='move'||g.phase==='gull-move'){
  const id=g.activeCard;let moves=E.legalMoves(g,id);const jack=E.character(g,g.jackId);
  if(side==='detective'&&jack){const old=jack.pos;jack.pos=null;moves=moves.concat(E.legalMoves(g,id));jack.pos=old;}
  let to=null;
  if(side==='jack'&&id===g.jackId&&g.lastWitness===false){to=pick(moves.filter(x=>{const c=globalThis.MrJackBoard.byId(x);return c&&c.exit&&!g.blockedExits.includes(x)}));}
  if(!to&&side==='detective'&&jack&&moves.includes(jack.pos))to=jack.pos;
  if(!to)to=pick(moves);if(!to){g.phase==='gull-move'?E.skipAbility(g):E.finish(g);return true;}
  E.move(g,id,to);return true;
 }
 if(g.phase==='ability'){playAbility(g);return true;}
 return false;
}
function action(g,m){if(!m||typeof m!=='object')return false;const a=m.a;
 if(a==='choose'&&typeof m.id==='string')return E.choose(g,m.id);
 if(a==='move'&&typeof m.id==='string'&&typeof m.to==='string')return E.move(g,m.id,m.to).ok;
 if(a==='ability'&&m.data&&typeof m.data==='object')return E.ability(g,m.data).ok;
 if(a==='skip')return E.skipAbility(g);
 if(a==='next-round'){if(g.phase!=='witness')return false;E.startNextRound(g);return true;}
 if(a==='escape')return E.escape(g,g.jackId).ok;
 if(a==='accuse'&&typeof m.id==='string')return E.accuse(g,m.id).ok;
 return false;
}
function publicGame(st,seat){const g=copy(st.game),role=seat===st.srv.roles.jack?'jack':'detective';g.humanSide=role;g.mode='online';g.playerName=st.game.seatNames[seat];g.players=[];g.seatNames=st.game.seatNames;g.seatAv=st.game.seatAv;
 if(st.game.phase==='ended'){g.jackId=st.game.jackId;}else if(role!=='jack')g.jackId=null;
 g.alibi=st.srv.privateAlibi[seat]||null;
 return {t:'st',g:'mrjack',you:seat,n:2,names:st.game.seatNames,av:st.game.seatAv,role,host:seat===0,x:g,rp:st.game.phase==='ended'?report(st):undefined,result:st.game.phase==='ended'?(seat===st.srv.roles[st.game.winner]?'w':'l'):undefined,now:Date.now(),ver:st.srv.ver||0,sv:{dl:st.srv.deadline,off:Object.keys(st.srv.disconnectAt).map(Number),sub:Object.keys(st.srv.sub).map(Number),now:Date.now()}};
}
function report(st){const g=st.game,roles=[0,1].map(i=>i===st.srv.roles.jack?'jack':'detective'),winnerSeat=st.srv.roles[g.winner],wins=[0,1].map(i=>i===winnerSeat?1:0);return {id:'mrjack',gid:g.gameId,g:'مستر جک لندن',t:Date.now(),dur:Date.now()-(g.startedAt||Date.now()),n:2,names:g.seatNames,ai:[!!st.srv.ai[0],!!st.srv.ai[1]],res:winnerSeat,rows:[{l:'نقش',v:roles.map(s=>s==='jack'?'مستر جک':'کارآگاه')},{l:'نتیجه',v:wins.map(x=>x?'برنده':'بازنده')},{l:'امتیاز برد',v:wins,h:true},{l:'دور پایان',v:[g.round,g.round]},{l:'جابه‌جایی مهره‌ها',v:[0,1].map(i=>(g.history||[]).filter(e=>e.type==='move'&&st.srv.roles[e.side]===i).length)},{l:'توانایی‌های اجراشده',v:[0,1].map(i=>(g.history||[]).filter(e=>e.type==='ability'&&st.srv.roles[e.side]===i).length)}],sum:['دور پایان: '+g.round+' از ۸','مستر جک: '+(globalThis.MrJackBoard.characters.find(c=>c.id===g.jackId)||{}).name,'تعداد رویدادها: '+(g.history||[]).length],events:g.history||[],winner:g.winner};}
function resultRows(st,ctx){const rp=report(st);return ctx.seats.map(s=>({seat:s.seat,r:(s.seat===st.srv.roles[st.game.winner]?'w':'l'),pts:s.seat===st.srv.roles[st.game.winner]?3:0,reward:true,rp}));}
function isOnline(ctx,seat){const q=ctx.seats.find(s=>s.seat===seat);return !!q&&!q.gone&&q.age<DETECT_MS;}
function updatePresence(st,ctx,now){let changed=false;for(let seat=0;seat<2;seat++){if(st.srv.ai[seat])continue;if(isOnline(ctx,seat)){if(st.srv.disconnectAt[seat]){delete st.srv.disconnectAt[seat];changed=true;}if(st.srv.sub[seat]){delete st.srv.sub[seat];st.srv.ai[seat]=false;changed=true;}}else if(!st.srv.disconnectAt[seat]){st.srv.disconnectAt[seat]=now;changed=true;}else if(now-st.srv.disconnectAt[seat]>=GRACE_MS&&!st.srv.sub[seat]){st.srv.sub[seat]='disconnect';st.srv.ai[seat]=true;changed=true;}}
 return changed;}
function resolve(st,now){let changed=false,g=st.game;for(let i=0;i<8;i++){
 const seat=actorSeat(st),side=E.actor(g),timedOut=st.srv.deadline&&now>=st.srv.deadline&&!st.srv.ai[seat];
 if(timedOut){st.srv.ai[seat]=true;st.srv.sub[seat]='timeout';changed=true;}
 if(st.srv.ai[seat]){if(now<st.srv.nextAt&&!timedOut)break;if(!botStep(st))break;st.srv.nextAt=now+AI_MIN_MS+rand(AI_MAX_MS-AI_MIN_MS+1);changed=true;}
 else break;
 const k=key(g);if(k!==st.srv.turnKey){st.srv.turnKey=k;st.srv.deadline=now+TURN_MS;}
 if(g.phase==='ended')break;
 }
 return changed;}
function buildViews(st,ctx,now){const views={};for(const seat of ctx.seats)views[seat.seat]=publicGame(st,seat.seat);return views;}
export function validateAction(m){return !!m&&typeof m==='object'&&['choose','move','ability','skip','next-round','escape','accuse'].includes(m.a)&&JSON.stringify(m).length<4000;}
export function run(op,m,ctx,now){let st=ctx.st,changed=false;
 if(op==='start'){if(ctx.status!=='wait'||!ctx.host||ctx.seats.filter(s=>!s.gone&&s.age<DETECT_MS).length<2)return {ok:false,why:'برای شروع دو بازیکن لازم است'};st=begin(ctx,now);changed=true;}
 else if(ctx.status!=='play'||!st)return {ok:false,why:'اتاق فعال نیست'};
 if(op==='act'){
  const seat=ctx.seat,side=seat===st.srv.roles.jack?'jack':'detective';
  if(st.srv.ai[seat]&&isOnline(ctx,seat)){st.srv.ai[seat]=false;delete st.srv.sub[seat];delete st.srv.disconnectAt[seat];changed=true;}
  if(seat!==actorSeat(st)||side!==E.actor(st.game))return {ok:false,why:'نوبت بازیکن دیگری است'};
  if(!action(st.game,m))return {ok:false,why:'حرکت معتبر نیست'};
  if(m.a==='ability'&&st.game.history&&st.game.history[st.game.history.length-1]?.character==='holmes')st.srv.privateAlibi[seat]=st.game.alibi;
  changed=true;
  const k=key(st.game);if(k!==st.srv.turnKey){st.srv.turnKey=k;st.srv.deadline=now+TURN_MS;st.srv.nextAt=now+AI_MIN_MS+rand(AI_MAX_MS-AI_MIN_MS+1);}
 }
 changed=updatePresence(st,ctx,now)||changed;
 changed=resolve(st,now)||changed;
 if(st.game.phase==='ended'&&!st.srv.done){st.srv.done=true;changed=true;}
 const status=st.game.phase==='ended'?'done':'play',views=buildViews(st,ctx,now),mine=views[ctx.seat];
 return {ok:true,changed,st,views,status,mine,res:st.game.phase==='ended'?resultRows(st,ctx):null};
}
