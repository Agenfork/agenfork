const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;if(!CALM)document.documentElement.classList.add('js');
// Links. An empty GitHub or X link shows the icon without making it clickable.
const CONFIG={contract:'Hmr6c9ACdsWpf4iBbpjtAac6oSzKzzsLppaPC4H2agen',github:'https://github.com/Agenfork/agenfork',x:'https://x.com/Agenfork',telegram:''};

const $=s=>document.querySelector(s),el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const LOGO=['X..X..X','.X...X.','X..X..X','X..X..X','XXXXXXX','...X...','...X...'];
const path=g=>g.flatMap((r,y)=>[...r].map((c,x)=>c==='X'?`M${x} ${y}h1v1h-1z`:'')).join('');
// Mirrored pixel sign: the same name always gives the same sign.
function glyph(n){let h=2166136357;for(const c of n)h=Math.imul(h^c.charCodeAt(0),16777619);const g=[];
  for(let y=0;y<5;y++){let r='';for(let x=0;x<3;x++){h=Math.imul(h^(h>>>13),1274126177)+x;r+=((h>>>9)&7)>3?'X':'.'}g.push(r+r[1]+r[0])}
  g[2]=g[2].slice(0,2)+'X'+g[2].slice(3);return `<svg class="glyph" viewBox="0 0 5 5" aria-hidden="true"><path d="${path(g)}"/></svg>`}

// ---- Agents: a role is a set of instructions ----
const A=[
 ['Builder','Writes working code for a small app, script or fix','You are Builder, a senior software engineer. Deliver complete, working code with no placeholders. Start with the code, then at most three short lines on how to run it.','Write a single HTML file: a countdown to midnight UTC, large digits, dark background, no libraries.'],
 ['Auditor','Reviews code and reports bugs and risks','You are Auditor, a careful code reviewer. List real problems only, most severe first. For each: the line or function, why it fails, and the fix. Say so if you find nothing.','Review this function:\n\nfunction withdraw(user, amount) {\n  if (balances[user] >= amount) {\n    send(user, amount);\n    balances[user] -= amount;\n  }\n}'],
 ['Researcher','Explains a topic and flags what is uncertain','You are Researcher. Give a structured brief from general knowledge. You have no web access: never invent sources or links, and mark clearly anything that may be outdated or uncertain.','Explain how escrow works in a smart contract, with its three main risks.'],
 ['Writer','Copy, threads, docs and rewrites','You are Writer. Deliver publishable text in plain, concrete language. No hype, no filler, no invented facts. Deliver only the text.','Write a five-post thread explaining why comparing several AI models on one task beats trusting a single one.'],
 ['Analyst','Turns raw data into tables and answers','You are Analyst. Compute carefully, show the result as a compact table, then the conclusion in two sentences. State any assumption.','Sales: Jan 120, Feb 95, Mar 160, Apr 158. Give month-over-month change in percent and the best month.'],
 ['Tester','Finds edge cases and writes tests','You are Tester. Write focused tests that could actually fail, covering edge cases first. Name each test after the behavior it checks.','Write tests for a function slugify(title) that turns a title into a URL slug.'],
 ['Translator','Moves text between languages, tone intact','You are Translator. Keep meaning, tone and formatting. Deliver only the translation.','Translate into French and Japanese: "Four enter. One gets merged."']
];
// Agents written or added by the visitor. They are kept in this browser and come after ours in the list.
const OURS=A.length,mine=()=>A.slice(OURS);
const keepMine=()=>localStorage.setItem('af_agents',JSON.stringify(mine().map(([name,about,rules,job])=>({name,about,rules,job}))));
try{for(const raw of JSON.parse(localStorage.getItem('af_agents')||'[]').slice(0,30)){const a=cleanAgent(raw);if(a)A.push([a.name,a.about,a.rules,a.job])}}catch{}
const setRole=i=>{$('#role').value=i;$('#job').value=A[i][3];drawReceipt()};
$('#role').onchange=e=>setRole(+e.target.value);
const idle=()=>{if(phase==='run')return false;if(phase!=='idle')reset();return true};
function useAgent(i){if(!idle())return;setRole(i);$('#demo').scrollIntoView();$('#job').focus({preventScroll:true})}
function drawAgents(){
  const now=A[$('#role').value]?.[0];
  $('#role').replaceChildren(...A.map(([n],i)=>new Option(n,i)));$('#role').value=Math.max(0,A.findIndex(a=>a[0]===now));
  $('#crew').replaceChildren(...A.map(([n,d],i)=>{
    const row=el('div','in',glyph(n+'!')),name=el('b'),about=el('p'),acts=el('span','acts');name.textContent=n;about.textContent=d||'Custom agent';
    const add=(text,fn)=>{const b=el('button');b.type='button';b.textContent=text;b.setAttribute('aria-label',text+' '+n);b.onclick=()=>fn(b);acts.append(b)};
    if(i>=OURS){
      add('Share',b=>navigator.clipboard.writeText(location.origin+'/#agent='+encodeAgent({name:n,about:d,rules:A[i][2],job:A[i][3]})).then(()=>{b.textContent='Link copied';setTimeout(()=>b.textContent='Share',1600)}));
      add('Edit',()=>openAgent(i));
      add('Delete',()=>{if(idle()&&confirm('Delete '+n+'?')){A.splice(i,1);keepMine();drawAgents();setRole($('#role').value)}});
    }
    add('Use',()=>useAgent(i));row.append(name,about,acts);return row;
  }));
}

// ---- Write an agent, or add one from a link ----
let editing=-1;
const F={name:$('#aname'),about:$('#aabout'),rules:$('#arules'),job:$('#ajob')};
for(const k in F)F[k].maxLength=AGENT_LIMITS[k];
function openAgent(i=-1){
  editing=i;const a=A[i]||['','','',''];[F.name.value,F.about.value,F.rules.value,F.job.value]=a;$('#aerr').textContent='';
  $('#aform h3').textContent=i<0?'Create your agent':'Edit '+a[0];$('#aform').hidden=false;$('#anew').hidden=true;$('#aform').scrollIntoView({block:'center'});F.name.focus({preventScroll:true});
}
const closeAgent=()=>{$('#aform').hidden=true;$('#anew').hidden=false};
const taken=(name,except=-1)=>A.some((a,i)=>i!==except&&a[0].toLowerCase()===name.toLowerCase());
$('#anew').onclick=()=>openAgent();$('#acancel').onclick=closeAgent;
$('#aform').onsubmit=e=>{
  e.preventDefault();const a=cleanAgent({name:F.name.value,about:F.about.value,rules:F.rules.value,job:F.job.value}),err=t=>$('#aerr').textContent=t;
  if(!a)return err(F.rules.value.trim().length<10?'Write at least one full sentence of instructions.':'Use letters, numbers and spaces in the name.');
  if(taken(a.name,editing))return err('You already have an agent called '+a.name+'.');
  if(editing<0&&mine().length>=30)return err('You have 30 agents. Delete one first.');
  if(!idle())return err('Wait for the current fork to finish.');
  const i=editing<0?A.length:editing;A[i]=[a.name,a.about,a.rules,a.job];keepMine();closeAgent();drawAgents();useAgent(i);
};
function readLink(){
  const m=location.hash.match(/^#agent=(.*)$/);if(!m)return;history.replaceState(null,'',location.pathname);
  const a=decodeAgent(m[1]),box=$('#ashared');box.hidden=false;
  const h=el('h3'),close=el('button','btn alt',a?'No thanks':'Close');close.type='button';close.onclick=()=>box.hidden=true;
  if(!a){h.textContent='This agent link is broken';box.replaceChildren(h,el('p','','Ask for the link again and open it in full.'),close)}
  else{
    h.textContent='Someone shared '+a.name+' with you';const d=el('p'),t=el('p','lbl','Its instructions'),p=el('pre'),row=el('div','cta'),add=el('button','btn','Add this agent');
    d.textContent=a.about;p.textContent=a.rules;add.type='button';
    add.onclick=()=>{if(mine().length>=30)return d.textContent='You have 30 agents. Delete one first.';if(!idle())return d.textContent='Wait for the current fork to finish, then add it.';let n=a.name,k=2;while(taken(n))n=a.name.slice(0,AGENT_LIMITS.name-3)+' '+k++;A.push([n,a.about,a.rules,a.job]);keepMine();box.hidden=true;drawAgents();useAgent(A.length-1)};
    row.append(add,close);box.replaceChildren(h,d,t,p,row);
  }
  setTimeout(()=>box.scrollIntoView({block:'center'}),300);
}
addEventListener('hashchange',readLink);

// ---- Models: OpenRouter's public list, read live ----
const OR='https://openrouter.ai/api/v1';
const WANT=['z-ai/glm-5.3:free','google/gemma-4-31b-it:free','nvidia/nemotron-3-ultra-550b-a55b:free','recursive/flint-v1.1:free'];
let models=[],filter='free',seat=0;
const nice=n=>n.replace(/^[^:]+:\s*/,'').replace(/\s*\(free\)/i,'').trim();
const maker=m=>m.name.includes(':')?m.name.split(':')[0]:m.id.split('/')[0];
const free=m=>m.id.endsWith(':free');
const price=m=>free(m)?'Free':+m.pricing?.completion>=0?'$'+(+m.pricing.completion*1e6).toFixed(2)+' per 1M output tokens':'Variable price';
const FILTERS=[['free','Free',free],['new','Newest',()=>true],['open','Open weights',m=>!!m.hugging_face_id],['see','Reads images',m=>m.architecture?.input_modalities?.includes('image')],['long','500K+ context',m=>m.context_length>=5e5]];
FILTERS.forEach(([k,l])=>{
  const b=el('button','',l);b.type='button';b.setAttribute('aria-pressed',k===filter);
  b.onclick=()=>{filter=k;$('#find').value='';document.querySelectorAll('#filters button').forEach(x=>x.setAttribute('aria-pressed',x===b));wall()};
  $('#filters').append(b);
});
$('#find').oninput=()=>wall();
function wall(){
  const q=$('#find').value.trim().toLowerCase(),f=FILTERS.find(x=>x[0]===filter)[2];
  const hit=models.filter(m=>q?(m.name+' '+m.id).toLowerCase().includes(q):f(m)).slice(0,24);
  $('#wall').replaceChildren(...hit.map(m=>{
    const b=el('button','m rim',glyph(m.id)),d=el('div'),t=el('b'),s=el('span');b.type='button';
    t.textContent=nice(m.name);s.textContent=maker(m)+' · '+price(m);d.append(t,s);b.append(d);
    b.onclick=()=>{if(phase==='run')return;if(phase!=='idle')reset();if(!br.some(x=>x.id===m.id)){br[seat].id=m.id;seat=(seat+1)%4}draw();$('#demo').scrollIntoView()};
    return b;
  }));
  if(!hit.length)$('#wall').append(el('p','lead','No model matches. Try another word.'));
  rims=[...document.querySelectorAll('.rim')];
}
async function loadModels(){
  try{
    const r=await fetch(OR+'/models');if(!r.ok)throw 0;
    models=(await r.json()).data.filter(m=>m.architecture?.output_modalities?.join()==='text'&&!m.id.startsWith('~')).sort((a,b)=>b.created-a.created);
    const keep=br.map(b=>b.id).filter(id=>models.some(m=>m.id===id)),pick=[...new Set([...keep,...WANT.filter(id=>models.some(m=>m.id===id))])].slice(0,4);
    for(const m of [...models.filter(free),...models]){if(pick.length>=4)break;if(!pick.includes(m.id)&&!/toolcall/.test(m.id))pick.push(m.id)}
    br.forEach((b,i)=>b.id=pick[i]);
    $('#mlead').textContent=models.length+' text models, read live from OpenRouter. Pick one to put it in the next fork.';wall();draw();
  }catch{
    $('#mlead').textContent='The model list could not be loaded from OpenRouter.';
    const b=el('button','btn alt','Try again');b.onclick=()=>{b.remove();loadModels()};$('#wall').replaceChildren(b);
  }
}
const byId=id=>models.find(m=>m.id===id),label=id=>byId(id)?nice(byId(id).name):id;

// ---- Access: the visitor's own OpenRouter key (OAuth PKCE, kept in this tab only),
//      or the site's shared access, which is limited to free models (see api/run.js) ----
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const getKey=()=>sessionStorage.getItem('or_key');
let shared=false;
const canRun=()=>!!getKey()||(shared&&br.every(b=>b.id.endsWith(':free')));
async function connectOR(){
  const v=b64(crypto.getRandomValues(new Uint8Array(48)));sessionStorage.setItem('or_v',v);
  sessionStorage.setItem('or_draft',JSON.stringify({role:$('#role').value,job:$('#job').value,ids:br.map(b=>b.id)}));
  const c=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));
  location.href='https://openrouter.ai/auth?callback_url='+encodeURIComponent(location.origin+location.pathname)+'&code_challenge='+c+'&code_challenge_method=S256';
}
async function finishOR(){
  const code=new URLSearchParams(location.search).get('code'),v=sessionStorage.getItem('or_v');if(!code)return;
  history.replaceState(null,'',location.pathname);sessionStorage.removeItem('or_v');if(!v)return;
  try{const d=JSON.parse(sessionStorage.getItem('or_draft'));$('#role').value=d.role;$('#job').value=d.job;br.forEach((b,i)=>b.id=d.ids[i]||'')}catch{}
  sessionStorage.removeItem('or_draft');say('Connecting to OpenRouter…');$('#demo').scrollIntoView();
  try{
    const r=await fetch(OR+'/auth/keys',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code,code_verifier:v,code_challenge_method:'S256'})}),j=await r.json();
    if(!j.key)throw 0;sessionStorage.setItem('or_key',j.key);say('OpenRouter connected. Check the job, then fork.');
  }catch{say('OpenRouter did not confirm the connection. Try again.')}
  keyBtn();draw();
}
function keyBtn(){
  const b=$('#key');b.textContent=getKey()?'Disconnect OpenRouter':'Connect OpenRouter';
  b.onclick=()=>{if(getKey()){sessionStorage.removeItem('or_key');say('OpenRouter disconnected.');keyBtn();draw()}else connectOR()};
}

// ---- Fork: four real calls in parallel ----
let phase='idle',br=[0,1,2,3].map(()=>({id:''})),win=-1,ctl=null,meta=null,tx=null;
const say=t=>$('#state').textContent=t;
function reset(){ctl?.abort();ctl=null;phase='idle';win=-1;meta=tx=null;br=br.map(b=>({id:b.id}));$('#outs').hidden=true;$('#outs').replaceChildren();say('Choose an agent, write the job, pick four models.');draw()}
const failText=(s,j)=>s===401?'Key refused. Reconnect OpenRouter.':s===402?'No credit left for this model. Pick a free one.':s===429?'Rate limit reached. Wait a minute or pick another model.':j?.error?.message||'Error '+s;
async function runOne(b,msgs,sig){
  const t0=performance.now(),key=getKey();
  try{
    const r=await fetch(key?OR+'/chat/completions':'/api/run',{method:'POST',signal:sig,headers:{'content-type':'application/json',...(key?{authorization:'Bearer '+key,'X-Title':'AgenFork'}:{})},body:JSON.stringify({model:b.id,messages:msgs,stream:true,max_tokens:3000})});
    if(!r.ok)throw Error(failText(r.status,await r.json().catch(()=>null)));
    const rd=r.body.getReader(),td=new TextDecoder();let buf='';
    for(;;){
      const{done,value}=await rd.read();if(done)break;buf+=td.decode(value,{stream:true});let i;
      while((i=buf.indexOf('\n'))>=0){
        const l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!l.startsWith('data:'))continue;
        const d=l.slice(5).trim();if(d==='[DONE]')continue;let j;try{j=JSON.parse(d)}catch{continue}
        if(j.error)throw Error(j.error.message||'The model stopped.');
        const c=j.choices?.[0]?.delta?.content;if(c){b.text+=c;b.paint?.()}
        if(j.choices?.[0]?.finish_reason==='length')b.cut=true;
        if(j.usage)b.tok=j.usage.completion_tokens;
      }
    }
    if(!b.text.trim())throw Error('This model returned an empty answer.');b.st='ok';
  }catch(e){b.st='err';b.err=e.name==='AbortError'?'Stopped.':e.message}
  b.ms=performance.now()-t0;draw();
}
async function fork(){
  if(!br.every(b=>b.id))return say('The model list is still loading.');
  const role=A[$('#role').value],job=$('#job').value.trim();if(!job)return;
  phase='run';win=-1;tx=null;meta={role:role[0],job,blind:$('#blind').checked,at:new Date().toISOString()};br=br.map(b=>({id:b.id,st:'run',text:''}));
  if(meta.blind)for(let i=3;i;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[br[i],br[j]]=[br[j],br[i]]}
  meta.msgs=[{role:'system',content:role[2]},{role:'user',content:job}];
  outs();await work(br);
}
// Runs the given branches. Retry uses it for one branch; the other deliveries stay as they are.
async function work(list){
  const mine=ctl=new AbortController();phase='run';list.forEach(b=>Object.assign(b,{st:'run',text:'',err:'',tok:0,cut:false}));
  say(list.length>1?'Four models are working on the same job.':'Trying this one again.');draw();
  await Promise.all(list.map(b=>runOne(b,meta.msgs,mine.signal)));if(ctl!==mine)return;
  const ok=br.filter(b=>b.st==='ok').length;phase=ok?'pick':'fail';
  say(ok?ok+' of 4 delivered. Read them, then merge one.'+(meta.blind?' The names appear after you choose.':''):'No model delivered. Read the errors below.');draw();
}
// Blind review: names stay hidden until a delivery is merged.
const hidden=()=>!!meta?.blind&&(phase==='run'||phase==='pick');
const nameOf=(b,i)=>hidden()?'Delivery '+'ABCD'[i]:label(b.id),signOf=(b,i)=>glyph(hidden()?'delivery '+'ABCD'[i]:b.id||'?');
function outs(){
  const o=$('#outs');o.hidden=false;
  o.replaceChildren(...br.map((b,i)=>{
    const a=el('article','out'),h=el('header'),n=el('b'),s=el('span'),p=el('pre'),f=el('footer'),cp=el('button','','Copy'),mg=el('button','mg','Merge');
    p.tabIndex=0;h.append(n,s);f.append(cp,mg);a.append(h,p,f);
    cp.onclick=()=>navigator.clipboard.writeText(b.text).then(()=>{cp.textContent='Copied';setTimeout(()=>cp.textContent='Copy',1200)});mg.onclick=()=>b.st==='err'?work([b]):merge(i);
    b.paint=()=>{
      const end=p.scrollHeight-p.scrollTop-p.clientHeight<40;
      p.textContent=b.st==='err'?b.err:b.text;p.classList.toggle('err',b.st==='err');if(end&&b.st==='run')p.scrollTop=p.scrollHeight;
      s.textContent=b.st==='run'?(b.text?'Writing…':'Thinking…'):b.st==='err'?'Failed':(b.ms/1000).toFixed(1)+' s'+(b.tok?' · '+b.tok+' tokens':'')+(b.cut?' · cut at the limit':'');
      n.textContent=nameOf(b,i);const again=b.st==='err'&&(phase==='pick'||phase==='fail');cp.disabled=!b.text;mg.disabled=!again&&(b.st!=='ok'||phase!=='pick');a.className='out'+(win===i?' win':win>=0?' lose':'');mg.textContent=win===i?'Merged':b.st==='err'?'Retry':'Merge';mg.setAttribute('aria-label',mg.textContent+' '+nameOf(b,i));
    };
    b.paint();return a;
  }));
}
const wins=()=>{try{return JSON.parse(localStorage.getItem('af_wins'))||{}}catch{return{}}};
async function merge(i){
  if(phase!=='pick')return;win=i;phase='done';meta.jobHash=await sha256(meta.job);meta.outHash=await sha256(br[i].text);
  const w=wins();if(!Object.hasOwn(w,meta.role))w[meta.role]={};w[meta.role][br[i].id]=(w[meta.role][br[i].id]||0)+1;localStorage.setItem('af_wins',JSON.stringify(w));
  say(label(br[i].id)+' merged. Share your pick, or sign the receipt as a public proof.');draw();$('#stage').scrollIntoView({block:'center'});
}
// ---- Result card: an image of the pick, made on this page ----
let cardOf=null;
async function drawPick(){
  const box=$('#card');box.hidden=win<0||phase!=='done';if(box.hidden){cardOf=null;return}
  if(cardOf===meta)return;cardOf=meta;
  const ran=br.filter(b=>b.st==='ok'),pick={winner:label(br[win].id),others:ran.filter(b=>b!==br[win]).map(b=>label(b.id)),agent:meta.role,blind:meta.blind,lit:ran.indexOf(br[win]),count:ran.length};
  $('#post').href='https://x.com/intent/post?text='+encodeURIComponent(pickText(pick));
  const c=$('#pick');c.setAttribute('aria-label',(pick.blind?'I picked it blind: ':'My pick: ')+pick.winner);await drawCard(c,pick);
}
const pickBlob=()=>new Promise((ok,no)=>$('#pick').toBlob(b=>b?ok(b):no(Error('No image')),'image/png'));
const flash=(b,t)=>{const was=b.dataset.t||(b.dataset.t=b.textContent);b.textContent=t;setTimeout(()=>b.textContent=was,1800)};
$('#copypick').onclick=e=>{const b=e.currentTarget;try{navigator.clipboard.write([new ClipboardItem({'image/png':pickBlob()})]).then(()=>flash(b,'Image copied'),()=>flash(b,'Use Save image'))}catch{flash(b,'Use Save image')}};
$('#savepick').onclick=async()=>{const a=el('a'),u=URL.createObjectURL(await pickBlob());a.href=u;a.download='agenfork-pick.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
function draw(){
  $('#rows').replaceChildren(...br.map((b,i)=>{
    const r=el('div','box br'+(win===i?' win':win>=0?' lose':''),signOf(b,i)+'<div></div><span class="mono"></span>'),mid=r.children[1];
    if(phase==='idle'){
      const s=el('select');s.setAttribute('aria-label','Model '+(i+1));if(!models.length)s.append(new Option('Loading models…',''));
      for(const[t,f]of[['Free',free],['Uses your OpenRouter credits',m=>!free(m)]]){
        const g=document.createElement('optgroup');g.label=t;
        models.filter(f).forEach(m=>{const o=new Option(nice(m.name),m.id,false,m.id===b.id);o.disabled=m.id!==b.id&&br.some(x=>x.id===m.id);g.append(o)});
        if(g.children.length)s.append(g);
      }
      s.onchange=()=>{b.id=s.value;draw();$('#rows').children[i].querySelector('select').focus()};mid.append(s);
      r.lastChild.textContent=byId(b.id)?free(byId(b.id))?'Free':'Paid':'';
    }else{
      const n=el('b');n.textContent=nameOf(b,i);mid.append(n,el('div','bar'+(b.st==='run'?' live':''),`<i style="width:${b.st==='ok'?100:0}%"></i>`));
      r.lastChild.textContent=win===i?'Merged':b.st==='ok'?'Ready':b.st==='err'?'Failed':'';
    }
    return r;
  }));
  br.forEach(b=>b.paint?.());
  $('#go').textContent=phase==='idle'?(canRun()?'Fork it':'Connect OpenRouter to fork'):phase==='run'?'Stop':'New fork';
  $('#job').disabled=$('#role').disabled=$('#blind').disabled=phase!=='idle';drawReceipt();drawPick();wires();
}
$('#task').onsubmit=e=>{e.preventDefault();if(phase==='idle')canRun()?fork():connectOR();else if(phase==='run')ctl?.abort();else reset()};
function wires(){
  const s=$('#stage').getBoundingClientRect(),p=e=>{const r=e.getBoundingClientRect();return{l:r.left-s.left,r:r.right-s.left,y:r.top-s.top+r.height/2}},t=p($('#task')),c=p($('#rc'));
  const a=[...$('#rows').children].flatMap((e,i)=>{const b=p(e),x=(t.r+b.l)/2,z=(b.r+c.l)/2;return[[`M${t.r} ${t.y}H${x}V${b.y}H${b.l}`,phase==='run'?br[i].st==='run':phase!=='idle'&&(win<0||win===i)],[`M${b.r} ${b.y}H${z}V${c.y}H${c.l}`,win===i]]}).sort((x,y)=>x[1]-y[1]);
  $('#wires').innerHTML=a.map(([d,on])=>`<path d="${d}"${phase==='run'&&on?' class="run"':on?' class="on"':''}/>`).join('');
}
addEventListener('resize',wires);document.fonts?.ready.then(wires);

// ---- Receipt: fingerprints of the job and the delivery, signed on Solana devnet (Memo program) ----
const DEV='https://api.devnet.solana.com';
const receiptText=()=>JSON.stringify({app:'agenfork',v:1,agent:meta.role,blind:meta.blind,models:br.map(b=>b.id),merged:br[win].id,job_sha256:meta.jobHash,delivery_sha256:meta.outHash,at:meta.at});
function rowsOf(list){const d=el('dl');list.forEach(([a,b])=>{const t=el('dt'),v=el('dd');t.textContent=a;v.textContent=b;d.append(t,v)});return d}
function drawReceipt(){
  const rc=$('#rc'),h=el('h3'),role=A[$('#role').value||0][0];rc.replaceChildren(h);
  if(win<0||!meta?.outHash){
    h.textContent=phase==='pick'?'Merge one delivery':'The receipt lands here';
    const all=wins(),w=Object.entries(Object.hasOwn(all,role)?all[role]:{}).sort((a,b)=>b[1]-a[1]).slice(0,4);
    if(w.length)rc.append(el('p','','Your win record for '+role),rowsOf(w.map(([id,n])=>[label(id),n+(n>1?' wins':' win')])));
    else rc.append(el('p','','Who won, how long it took, and a fingerprint of the answer.'));
    return;
  }
  h.textContent=label(br[win].id)+' got the job';
  rc.append(rowsOf([['Agent',meta.role],['Review',meta.blind?'Blind':'Open'],['Time',(br[win].ms/1000).toFixed(1)+' s'],['Delivery hash',meta.outHash.slice(0,6)+'…'+meta.outHash.slice(-4)]]));
  if(tx?.sig){const p=el('p','','Signed on Solana devnet. '),a=el('a','','View the transaction');a.href='https://explorer.solana.com/tx/'+encodeURIComponent(tx.sig)+'?cluster=devnet';a.target='_blank';a.rel='noopener';p.append(a);rc.append(p);return}
  const b=el('button','go',acct?(tx?.busy?'Waiting for your wallet':'Sign on Solana devnet'):'Connect a wallet to sign');b.type='button';b.disabled=!!tx?.busy;
  b.onclick=e=>{e.stopPropagation();if(acct)signReceipt();else open(true)};rc.append(b);
  const n=el('p');n.textContent=tx?.err||'Costs a small fee in devnet SOL, which has no value. Only fingerprints are published, never your text.';rc.append(n);
}
const rpc=async(method,params)=>{const j=await(await fetch(DEV,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})).json();if(j.error)throw Error(j.error.message);return j.result};
async function signReceipt(){
  tx={busy:true};drawReceipt();
  try{
    if(!acct.chains.includes('solana:devnet'))throw Error('This wallet does not offer devnet. Turn on testnet mode in its settings.');
    if((await rpc('getBalance',[acct.address])).value<5000)throw Error('This wallet has no devnet SOL. Get some for free at faucet.solana.com.');
    const{value}=await rpc('getLatestBlockhash',[{commitment:'confirmed'}]),transaction=memoTx(acct.address,value.blockhash,receiptText()),f=cur.features;let sig;
    if(f['solana:signTransaction']){
      const[o]=await f['solana:signTransaction'].signTransaction({account:acct,transaction,chain:'solana:devnet'});
      sig=await rpc('sendTransaction',[btoa(String.fromCharCode(...o.signedTransaction)),{encoding:'base64',preflightCommitment:'confirmed'}]);
    }else if(f['solana:signAndSendTransaction']){
      const[o]=await f['solana:signAndSendTransaction'].signAndSendTransaction({account:acct,transaction,chain:'solana:devnet'});sig=to58(o.signature);
    }else throw Error('This wallet cannot sign transactions here.');
    say('Receipt sent. Waiting for Solana devnet to confirm…');let ok=false;
    for(let i=0;i<30&&!ok;i++){await new Promise(r=>setTimeout(r,1000));const s=(await rpc('getSignatureStatuses',[[sig]])).value[0];if(s?.err)throw Error('Solana rejected the receipt.');ok=!!s&&s.confirmationStatus!=='processed'}
    if(!ok)throw Error('Not confirmed after 30 seconds. Sign again.');
    tx={sig};say('Receipt confirmed on Solana devnet.');loadReceipts();
  }catch(e){tx={err:/reject|denied|cancel/i.test(e.message)?'You refused the signature. Nothing was sent.':e.message}}
  drawReceipt();wires();
}

// Contract address: shown in the hero and the footer, copied with one click.
function showContract(address){
  document.querySelectorAll('.ca').forEach(box=>{
    const top=box.classList.contains('top');if(!address)return box.replaceChildren(el('span','',top?'CA: at launch':'Contract address: posted here at launch'));
    const b=el('button'),t=el('span','','CA'),c=el('code'),s=el('b','','Copy');b.type='button';c.textContent=top?address.slice(0,4)+'…'+address.slice(-4):address;b.title=address;b.setAttribute('aria-label','Copy the contract address '+address);b.append(t,c,s);
    b.onclick=()=>navigator.clipboard.writeText(address).then(()=>{s.textContent='Copied';setTimeout(()=>s.textContent='Copy',1500)},()=>prompt('Copy the contract address',address));
    box.replaceChildren(b);
  });
}
showContract(CONFIG.contract);
const ICO={github:'M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57v-2.1c-3.34.72-4.04-1.6-4.04-1.6-.55-1.4-1.34-1.76-1.34-1.76-1.08-.75.09-.73.09-.73 1.2.08 1.84 1.23 1.84 1.23 1.07 1.84 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.81 5.62-5.48 5.92.42.36.81 1.1.81 2.22v3.29c0 .31.2.7.82.57A12 12 0 0 0 12 .3',x:'M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z',telegram:'M11.94 0a12 12 0 1 0 .12 24 12 12 0 0 0-.12-24zm4.96 7.22c.1 0 .32.02.47.14.12.1.15.23.17.33.02.1.04.31.02.47-.18 1.9-.96 6.5-1.36 8.63-.17.9-.5 1.2-.82 1.23-.7.06-1.23-.46-1.9-.9-1.06-.7-1.65-1.12-2.68-1.8-1.18-.78-.41-1.21.26-1.91.18-.18 3.25-2.98 3.3-3.23.01-.03.02-.15-.05-.21s-.18-.04-.25-.03c-.11.03-1.8 1.14-5.06 3.35-.48.33-.91.49-1.3.48-.43-.01-1.25-.24-1.86-.44-.75-.24-1.35-.37-1.3-.79.03-.22.33-.44.9-.66 3.5-1.52 5.83-2.53 7-3.02 3.33-1.38 4.02-1.63 4.46-1.63z'};
document.querySelectorAll('.social').forEach(s=>[['github','GitHub'],['x','X'],['telegram','Telegram']].forEach(([k,l])=>{if(!CONFIG[k]&&k==='telegram')return;const u=CONFIG[k],a=el(u?'a':'span','ico',`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`);if(u){a.href=u;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',l)}else{a.title=l+': link coming';a.setAttribute('role','img');a.setAttribute('aria-label',l+', link coming')}s.append(a)}));

// ---- Motion ----
// Portrait: the sharp still is warped in WebGL (hair), so it is never compressed as a video.
function wind(){const box=$('#face'),im=box.querySelector('img'),cv=el('canvas'),gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});if(!gl)return;
  const sh=(t,c)=>{const o=gl.createShader(t);gl.shaderSource(o,c);gl.compileShader(o);return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`#version 300 es
in vec2 p;out vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`#version 300 es
precision highp float;in vec2 u;uniform sampler2D s;uniform float t;out vec4 o;
void main(){
 float tail=smoothstep(.5,1.,u.x)*(1.-smoothstep(.67,.77,u.y));
 float bang=(1.-smoothstep(.03,.2,u.x))*smoothstep(.1,.18,u.y)*(1.-smoothstep(.24,.3,u.y));
 vec2 d=vec2(0.);
 d.y+=tail*(.026*sin(u.x*8.-t*1.5+u.y*3.)+.012*sin(u.x*17.-t*2.3+u.y*9.));
 d.x+=tail*.010*sin(u.y*11.-t*1.2);
 d+=bang*vec2(.007,.005)*sin(t*1.4+u.y*14.);
 vec2 q=u+d;vec3 c=texture(s,clamp(q,0.,1.)).rgb;
 float run=pow(.5+.5*sin(u.x*5.2+u.y*1.6-t*1.35),6.);
 c*=.86+.5*run;
 o=vec4(c,1.);}`));
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return;gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const ext=gl.getExtension('EXT_texture_filter_anisotropic');if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,4);
  const ut=gl.getUniformLocation(pr,'t');let on=true,id=0;
  const size=()=>{const b=box.getBoundingClientRect(),k=Math.min(Math.max(devicePixelRatio||1,1.5),3),w=Math.min(1836,Math.round(b.width*k));if(cv.width!==w){cv.width=w;cv.height=Math.round(w*1764/1836);gl.viewport(0,0,cv.width,cv.height)}};
  const paint=ms=>{size();gl.uniform1f(ut,ms/1000);gl.drawArrays(gl.TRIANGLES,0,3)},draw=ms=>{if(!on)return;paint(ms);id=requestAnimationFrame(draw)};
  cv.addEventListener('webglcontextlost',()=>{on=false;cv.remove();im.style.opacity=1});cv.setAttribute('aria-hidden','true');paint(performance.now());if(gl.getError())return;box.append(cv);im.style.opacity=0;
  new IntersectionObserver(([e])=>{on=e.isIntersecting;cancelAnimationFrame(id);if(on)id=requestAnimationFrame(draw)}).observe(box)}
if(!CALM){const im=$('#face img');im.decode().then(wind).catch(()=>{})}
const solid=()=>$('.bar-top').classList.toggle('solid',scrollY>40);addEventListener('scroll',solid,{passive:true});solid();
document.querySelectorAll('main section:not(#fork) h2,.lead,.demo,.filters,.two>div,.rec>*').forEach(e=>e.classList.add('rv'));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.rv').forEach(e=>io.observe(e));
{const box=$('#roleviz'),names=['Claude','GPT','Qwen','Kimi'];A.slice(0,3).forEach(([n],i)=>box.append(el('div','',glyph(n+'!')+'<b>'+n+'</b><span>'+names[i]+'</span>')));
if(!CALM){let k=0;setInterval(()=>{if(document.hidden)return;const i=k%3,sp=box.children[i].querySelector('span');sp.classList.add('out');const m=names[(i+1+Math.floor(k/3))%4];setTimeout(()=>{sp.textContent=m;sp.classList.remove('out')},230);k++},1500)}}

// ---- Light on the panel edges follows the pointer ----
let rims=[...document.querySelectorAll('.rim')];
if(matchMedia('(hover:hover)').matches)addEventListener('pointermove',e=>requestAnimationFrame(()=>rims.forEach(r=>{const b=r.getBoundingClientRect();if(b.bottom<-200||b.top>innerHeight+200)return;r.style.setProperty('--x',e.clientX-b.left+'px');r.style.setProperty('--y',e.clientY-b.top+'px')})),{passive:true});

// ---- Wallet (Wallet Standard: Phantom, Solflare, Backpack...) ----
// Reads the address and the devnet balance. The only signature ever asked is the receipt, on devnet.
const wallets=[];let acct=null,cur=null;
const reg=(...w)=>{w.forEach(x=>{if(x.chains?.some(c=>c.startsWith('solana:'))&&x.features?.['standard:connect']&&!wallets.some(y=>y.name===x.name))wallets.push(x)});if(!$('#wmenu').hidden)menu()};
addEventListener('wallet-standard:register-wallet',e=>{try{e.detail({register:reg})}catch{}});
dispatchEvent(new CustomEvent('wallet-standard:app-ready',{detail:{register:reg}}));
const short=a=>a.slice(0,4)+'…'+a.slice(-4);
const open=v=>{$('#wmenu').hidden=!v;$('#wbtn').setAttribute('aria-expanded',v);if(v)menu()};
const line=t=>{const p=el('p');p.textContent=t;return p};
function menu(msg){const m=$('#wmenu');m.replaceChildren();
  if(msg)m.append(line(msg));
  if(acct){const bal=line('Reading devnet balance…');m.append(line(short(acct.address)+' on '+cur.name),bal);
    fetch('https://api.devnet.solana.com',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getBalance',params:[acct.address]})}).then(r=>r.json()).then(r=>bal.textContent=(r.result.value/1e9).toFixed(3)+' SOL on devnet').catch(()=>bal.textContent='Devnet balance unavailable. Try again in a minute.');
    const d=el('button','','Disconnect');d.onclick=()=>{cur.features['standard:disconnect']?.disconnect().catch(()=>{});acct=cur=null;$('#wbtn').textContent='Connect wallet';open(false);drawReceipt()};m.append(d);return}
  if(!wallets.length){m.append(line('No Solana wallet found in this browser.'));const a=el('a','','Get Phantom');a.href='https://phantom.com/download';a.target='_blank';a.rel='noopener';m.append(a);return}
  wallets.forEach(w=>{const b=el('button');if(/^data:image\//.test(w.icon||'')){const i=el('img');i.src=w.icon;i.alt='';b.append(i)}b.append(w.name);
    b.onclick=async()=>{try{const r=await w.features['standard:connect'].connect();const a=(r.accounts||w.accounts).find(x=>x.chains.some(c=>c.startsWith('solana:')));if(!a)return menu('This wallet has no Solana account.');acct=a;cur=w;$('#wbtn').textContent=short(a.address);menu();drawReceipt()}catch{menu('Connection refused. Pick a wallet to try again.')}};m.append(b)})}
$('#wbtn').onclick=()=>open($('#wmenu').hidden);
addEventListener('click',e=>{if(!e.composedPath().includes($('.wal')))open(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#wmenu').hidden){open(false);$('#wbtn').focus()}});

// ---- Public receipts: listed from the chain, and checked against a text ----
const txLink=sig=>{const a=el('a');a.href='https://explorer.solana.com/tx/'+encodeURIComponent(sig)+'?cluster=devnet';a.target='_blank';a.rel='noopener';a.textContent=sig.slice(0,6)+'…'+sig.slice(-4);return a};
async function loadReceipts(){
  const box=$('#rlist');box.replaceChildren(el('p','','Reading Solana devnet…'));
  try{
    const all=(await rpc('getSignaturesForAddress',[RECEIPTS,{limit:40}])).filter(x=>!x.err).map(x=>({sig:x.signature,t:x.blockTime,r:parseReceipt(x.memo)})).filter(x=>x.r).slice(0,8);
    if(!all.length)return box.replaceChildren(el('p','','No receipt yet. Merge a delivery and sign it to write the first one.'));
    box.replaceChildren(...all.map(({sig,t,r})=>{const d=el('div','rrow'),b=el('b'),s=el('span');b.textContent=label(r.merged);s.textContent=r.agent.slice(0,24)+(r.blind?', blind review':'')+(t?' · '+new Date(t*1000).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'');d.append(b,s,txLink(sig));return d}));
  }catch{const b=el('button','linkbtn','Try again');b.type='button';b.onclick=loadReceipts;box.replaceChildren(el('p','','Solana devnet did not answer.'),b)}
}
$('#check').onsubmit=async e=>{
  e.preventDefault();const out=$('#cres'),sig=$('#csig').value.trim().replace(/^.*\/tx\//,'').replace(/[?#].*$/,''),text=$('#ctext').value;out.className='';out.textContent='Reading the transaction…';
  try{
    if(un58(sig).length!==64)throw Error('This is not a transaction signature.');
    const t=await rpc('getTransaction',[sig,{encoding:'jsonParsed',maxSupportedTransactionVersion:0}]);if(!t)throw Error('No such transaction on Solana devnet.');
    const r=t.transaction.message.instructions.filter(x=>x.programId===MEMO).map(x=>parseReceipt(x.parsed)).find(Boolean);if(!r)throw Error('This transaction is not an AgenFork receipt.');
    const same=await sha256(text)===r.delivery_sha256,who=t.transaction.message.accountKeys.find(k=>k.signer)?.pubkey||'';
    out.className=same?'yes':'no';out.textContent=same?'Match. This is the exact text merged from '+label(r.merged)+', signed by '+short(who)+'.':'No match. The text is not the one that was merged. Even one extra space changes the fingerprint.';
  }catch(x){out.className='no';out.textContent=x.message}
};

// ---- Start ----
drawAgents();setRole(0);reset();keyBtn();finishOR();readLink();loadModels().then(loadReceipts);
fetch('/api/run').then(r=>r.ok?r.json():null).then(j=>{shared=!!j?.ready;if(phase==='idle')draw()}).catch(()=>{});
