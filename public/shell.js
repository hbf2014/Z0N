// UNBROKEN MIND shell: router, AYI chat, Codka 7, Muusig, Maktabad, one-click pipeline
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const setSt=(id,m,bad)=>{$(id).textContent=m;$(id).className='st'+(bad?' err':'');};

import {SKILLS} from './skills.js';
// ---------- logo ----------
{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.strokeStyle='#e9d6ff';g.lineCap='round';g.shadowColor='#b36bff';g.shadowBlur=10;
 const br=(x,y,a,l,w,d)=>{if(!d)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();br(x2,y2,a-.48,l*.72,w*.68,d-1);br(x2,y2,a+.48,l*.72,w*.68,d-1);if(d>2)br(x2,y2,a,l*.6,w*.6,d-2);};
 br(64,118,-Math.PI/2,40,7,6);$('logo').src=c.toDataURL();}

// ---------- router ----------
const VIEWS=['home','ayi','voice','music','studio','skills','library'];
function route(){const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):'home';
  VIEWS.forEach(x=>$('v-'+x).classList.toggle('on',x===v));
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+v));
  if(v==='library')renderLib();window.scrollTo(0,0);}
addEventListener('hashchange',route);route();
const go=v=>{location.hash=v;};

// ---------- library (IndexedDB for audio, metadata list) ----------
let dbp=null;
function db(){return dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('um-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('blobs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}));}
async function putBlob(k,b){try{const d=await db();await new Promise((ok,no)=>{const t=d.transaction('blobs','readwrite');t.objectStore('blobs').put(b,k);t.oncomplete=ok;t.onerror=()=>no(t.error);});}catch{}}
async function getBlob(k){try{const d=await db();return await new Promise((ok,no)=>{const r=d.transaction('blobs').objectStore('blobs').get(k);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}catch{return null}}
async function delBlob(k){try{const d=await db();d.transaction('blobs','readwrite').objectStore('blobs').delete(k);}catch{}}
let LIB=load('um_lib',[]);
function addLib(item){LIB.unshift({id:Date.now()+''+Math.random().toString(36).slice(2,6),when:new Date().toLocaleString(),...item});LIB=LIB.slice(0,200);save('um_lib',LIB);return LIB[0];}
const ICON={script:'📝',voice:'🎙️',music:'🎵'};
function renderLib(){const el=$('lib');
  if(!LIB.length){el.innerHTML='<div class="empty">Wali waxba ma jiraan. Script, cod ama muusig samee — halkan ayay ku kaydsamayaan.</div>';return;}
  el.innerHTML=LIB.map((x,i)=>`<div class="item"><div class="ic">${ICON[x.kind]||'•'}</div><div><b>${esc(x.title||x.kind)}</b><p>${esc(x.when)} · ${esc((x.text||'').slice(0,160))}</p></div><div class="ia">
    ${x.kind==='script'?`<button data-a="voice" data-i="${i}">→ Codka 7</button>`:''}
    ${x.kind!=='script'?`<button data-a="play" data-i="${i}">▶</button>`:''}
    ${x.kind==='voice'?`<button data-a="studio" data-i="${i}">→ SIGNAL</button>`:''}
    <button data-a="copy" data-i="${i}">Koobi</button><button data-a="del" data-i="${i}">✕</button></div></div>`).join('');}
$('lib').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const x=LIB[+b.dataset.i];if(!x)return;
  if(b.dataset.a==='voice'){$('vTxt').value=x.text;go('voice');}
  if(b.dataset.a==='copy'){try{await navigator.clipboard.writeText(x.text||'');b.textContent='✓';}catch{}}
  if(b.dataset.a==='del'){delBlob(x.id);LIB.splice(+b.dataset.i,1);save('um_lib',LIB);renderLib();}
  if(b.dataset.a==='play'||b.dataset.a==='studio'){const bl=await getBlob(x.id);if(!bl){b.textContent='lama helin';return;}
    if(b.dataset.a==='play'){const a=new Audio(URL.createObjectURL(bl));a.play();}else{go('studio');window.studioRun&&window.studioRun(new File([bl],'codka7.mp3',{type:'audio/mpeg'}));}}
});

// ---------- API helpers ----------
async function postAudio(url,body){const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||('Qalad '+r.status));}return await r.blob();}
async function ayiStream(messages,mode,onText){
  const r=await fetch('/api/ayi',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages,mode})});
  if(!r.ok||!r.body){const j=await r.json().catch(()=>({}));throw new Error(j.error||('AYI qalad '+r.status));}
  const rd=r.body.getReader(),dec=new TextDecoder();let full='';
  for(;;){const {value,done}=await rd.read();if(done)break;full+=dec.decode(value,{stream:true});onText(full);}
  return full;}
const scriptOf=t=>{const m=t.match(/```(?:script)?\s*\n([\s\S]*?)```/);return m?m[1].trim():null;};

// ---------- AYI chat ----------
let CHAT=load('um_chat',[]);
const CHIPS=['Ii qor script viral ah 60s (Ingiriis, codka 7)','10 fikradood oo video Unbroken Mind ah','Caption + hashtags TikTok','Sheeko hooyo ah oo dareen leh','Script Soomaali ah 30s','Maxaan maanta sameeyaa?'];
$('ayiChips').innerHTML=CHIPS.map((c,i)=>`<button class="chip" type="button" data-i="${i}">${esc(c)}</button>`).join('');
$('ayiChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;$('ayiIn').value=CHIPS[+b.dataset.i];sendAyi();});
function msgEl(m,i){const d=document.createElement('div');d.className='m '+(m.role==='user'?'u':'a');d.textContent=m.content;
  if(m.role==='assistant'){const sc=scriptOf(m.content);const acts=document.createElement('div');acts.className='acts';
    acts.innerHTML=(sc?'<button data-a="video">⚡ Video hadda</button><button data-a="voice">→ Codka</button><button data-a="savescript">💾 Kaydi</button>':'')+'<button data-a="copy">Koobi</button>';
    acts.addEventListener('click',async e=>{const a=e.target.dataset.a;if(!a)return;
      if(a==='voice'){$('vTxt').value=sc;go('voice');}
      if(a==='video'){e.target.disabled=true;e.target.textContent='Codka…';try{const v=await makeVoice(sc,$('vVoice').value||'RRSNelq46lVrKVqMgLql','eleven_v3');showVoice(v,sc);
        const ch=window.__briefChar||'signal';document.querySelector(`#char button[data-c="${ch}"]`)?.click();go('studio');window.studioRun(new File([v],'codka.mp3',{type:'audio/mpeg'}));}
        catch(er){e.target.textContent='⚠️ '+(er.message||er).slice(0,60);}}
      if(a==='savescript'){addLib({kind:'script',title:'Script — AYI',text:sc});e.target.textContent='✓ La kaydiyay';}
      if(a==='copy'){try{await navigator.clipboard.writeText(m.content);e.target.textContent='✓';}catch{}}});
    d.appendChild(acts);}
  return d;}
function renderChat(){const el=$('msgs');el.innerHTML='';
  if(!CHAT.length){const d=document.createElement('div');d.className='m a';d.textContent='Salaan! Waxaan ahay AYI 🤖 — kaaliyahaaga Unbroken Mind. Ii sheeg waxaad rabto: script, fikrad, caption, qorshe… wax kasta.';el.appendChild(d);}
  CHAT.forEach((m,i)=>el.appendChild(msgEl(m,i)));el.scrollTop=el.scrollHeight;}
renderChat();
async function sendAyi(){const t=$('ayiIn').value.trim();if(!t)return;$('ayiIn').value='';
  CHAT.push({role:'user',content:t});renderChat();
  const live=document.createElement('div');live.className='m a';live.textContent='…';$('msgs').appendChild(live);$('msgs').scrollTop=1e9;
  $('ayiSend').disabled=true;
  try{const full=await ayiStream(CHAT.slice(-20),'chat',txt=>{live.textContent=txt;$('msgs').scrollTop=1e9;});
    CHAT.push({role:'assistant',content:full});save('um_chat',CHAT.slice(-40));renderChat();}
  catch(e){live.textContent='⚠️ '+(e.message||e);CHAT.pop();}
  finally{$('ayiSend').disabled=false;}}
$('ayiSend').addEventListener('click',sendAyi);
$('ayiIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendAyi();}});
$('ayiNew').addEventListener('click',()=>{CHAT=[];save('um_chat',CHAT);renderChat();});

// ---------- Codka 7 ----------
const TAGS=['[determined]','[softly]','[tired, low voice]','[voice breaking]','[intense]','[proud]','[excited]','[warm, emotional]','[whispering]','[powerful, slow]','[pause]'];
$('vTags').innerHTML=TAGS.map((t,i)=>`<button class="chip" type="button" data-i="${i}">${t}</button>`).join('');
$('vTags').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const ta=$('vTxt'),t=TAGS[+b.dataset.i]+' ',s=ta.selectionStart??ta.value.length;ta.value=ta.value.slice(0,s)+t+ta.value.slice(s);ta.focus();});
$('vTxt').value=load('um_vdraft','');$('vTxt').addEventListener('input',()=>save('um_vdraft',$('vTxt').value));
let lastVoice=null;
// load every voice of his ElevenLabs account (7, Bill Adams, …) into the voice list
(async()=>{try{const r=await fetch('/api/voices');if(!r.ok)return;const {voices}=await r.json();if(!voices?.length)return;
  const sel=$('vVoice'),cur=sel.value;const own=voices.filter(v=>v.cat!=='premade'),rest=voices.filter(v=>v.cat==='premade');
  sel.innerHTML=[['Codadkaaga',own],['ElevenLabs',rest]].filter(g=>g[1].length).map(([g,l])=>`<optgroup label="${g}">${l.map(v=>`<option value="${esc(v.id)}">${esc(v.name)}${v.gender?' · '+esc(v.gender):''}</option>`).join('')}</optgroup>`).join('');
  if([...sel.options].some(o=>o.value===cur))sel.value=cur;
  const oc=$('ocVoice');if(oc){oc.innerHTML=sel.innerHTML;oc.value=sel.value;}}catch{}})();
async function makeVoice(text,voice,model){return await postAudio('/api/tts',{text,voice_id:voice,model_id:model});}
$('vGo').addEventListener('click',async()=>{const t=$('vTxt').value.trim();if(!t)return setSt('vSt','Marka hore qoraal geli.',true);
  $('vGo').disabled=true;setSt('vSt','Codka 7 wuu hadlayaa… (10–60 s)');
  try{const b=await makeVoice(t,$('vVoice').value,$('vModel').value);showVoice(b,t);setSt('vSt','Diyaar ✓');}
  catch(e){setSt('vSt',e.message||String(e),true);}finally{$('vGo').disabled=false;}});
function showVoice(b,t){lastVoice=b;const u=URL.createObjectURL(b);$('vAudio').src=u;$('vAudio').hidden=false;$('vActs').hidden=false;$('vDl').href=u;
  $('vInfo').textContent=t.slice(0,140)+(t.length>140?'…':'');const it=addLib({kind:'voice',title:'Codka 7',text:t});putBlob(it.id,b);}
$('vToStudio').addEventListener('click',()=>{if(!lastVoice)return;go('studio');window.studioRun(new File([lastVoice],'codka7.mp3',{type:'audio/mpeg'}));});

// ---------- Muusig ----------
const MU=['Soft stoic piano, deep bass, slow, emotional','Dark cinematic drums, epic rise, motivational','Night drive lo-fi bass, chill, 80 bpm','Sad violin and piano, hopeful ending','Gym trap beat, hard 808, energetic'];
$('muChips').innerHTML=MU.map((t,i)=>`<button class="chip" type="button" data-i="${i}">${esc(t)}</button>`).join('');
$('muChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b)$('muTxt').value=MU[+b.dataset.i];});
$('muGo').addEventListener('click',async()=>{const t=$('muTxt').value.trim();if(!t)return setSt('muSt','Sharax muusigga.',true);
  $('muGo').disabled=true;setSt('muSt','Muusigga ayaa la sameynayaa… (20–60 s)');
  try{const b=await postAudio('/api/music',{prompt:t,seconds:+$('muLen').value});const u=URL.createObjectURL(b);
    $('muAudio').src=u;$('muAudio').hidden=false;$('muActs').hidden=false;$('muDl').href=u;$('muInfo').textContent=t;
    const it=addLib({kind:'music',title:'Muusig',text:t});putBlob(it.id,b);setSt('muSt','Diyaar ✓');}
  catch(e){setSt('muSt',e.message||String(e),true);}finally{$('muGo').disabled=false;}});

// ---------- one click: idea -> script -> voice 7 -> SIGNAL ----------
const steps=[...$('ocSteps').children];
const mark=(n,state)=>{steps.forEach((li,i)=>{li.classList.toggle('on',i===n&&state==='on');if(i<n||(i===n&&state==='ok'))li.classList.add('ok');});};
$('ocGo').addEventListener('click',async()=>{const idea=$('ocIdea').value.trim();if(!idea)return setSt('ocSt','Qor fikradda marka hore.',true);
  steps.forEach(li=>li.className='');$('ocGo').disabled=true;
  try{
    mark(0,'on');setSt('ocSt','AYI wuxuu qorayaa script…');
    const raw=await ayiStream([{role:'user',content:`Idea: ${idea}\nLength: ${$('ocLen').value} seconds.`}],'script',()=>{});
    const script=(scriptOf(raw)||raw).trim();addLib({kind:'script',title:'Script — Hal riix',text:script});mark(0,'ok');
    mark(1,'on');setSt('ocSt','Codka 7 wuu akhrinayaa…');
    const v=await makeVoice(script,($('ocVoice')&&$('ocVoice').value)||'RRSNelq46lVrKVqMgLql','eleven_v3');showVoice(v,script);mark(1,'ok');
    mark(2,'on');setSt('ocSt','Erayada iyo wakhtiga… kadib SIGNAL');
    let ch=$('ocChar').value;if(ch==='mix'){const all=['signal','dancer','blue','white','pink','human','spartan','kinetic','kineticO','sky','glass','doc','kids'];const n=load('um_mix',0);ch=all[n%all.length];save('um_mix',n+1);}
    document.querySelector(`#char button[data-c="${ch}"]`)?.click();
    go('studio');window.studioRun(new File([v],'codka7.mp3',{type:'audio/mpeg'}));mark(2,'ok');mark(3,'on');
    setSt('ocSt','SIGNAL Studio ayaa furmay — marka uu "Diyaar" yidhaahdo riix DUUB MP4.');
  }catch(e){setSt('ocSt',e.message||String(e),true);}finally{$('ocGo').disabled=false;}});

// ---------- today's topics (several different videos a day) ----------
$('tpGo').addEventListener('click',async()=>{$('tpGo').disabled=true;$('topics').innerHTML='<div class="topic"><span>AYI wuxuu doorayaa mawduucyada maanta…</span></div>';
  try{const txt=await ayiStream([{role:'user',content:'Today: '+new Date().toDateString()}],'topics',()=>{});
    const list=txt.split('\n').map(x=>x.replace(/^[-*\d.)\s]+/,'').trim()).filter(x=>x.length>8).slice(0,5);save('um_topics',{day:new Date().toDateString(),list});showTopics(list);}
  catch(e){$('topics').innerHTML='';setSt('ocSt',e.message||String(e),true);}finally{$('tpGo').disabled=false;}});
function showTopics(list){$('topics').innerHTML=list.map((t,i)=>`<div class="topic" style="animation-delay:${i*.06}s"><span>${esc(t)}</span><button type="button" data-i="${i}">⚡</button></div>`).join('');
  $('topics').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('ocIdea').value=list[+b.dataset.i];$('ocChar').value='mix';$('ocGo').click();};}
{const t=load('um_topics',null);if(t&&t.day===new Date().toDateString())showTopics(t.list);}

// ---------- AYI: two ways to start a video ----------
const pickChar=ch=>{if(ch==='mix'){const all=['signal','dancer','blue','white','pink','human','spartan','kinetic','kineticO','sky','glass','doc','kids'];const n=load('um_mix',0);save('um_mix',n+1);return all[n%all.length];}return ch;};
function bubble(html){const d=document.createElement('div');d.className='m a';d.innerHTML=html;$('msgs').appendChild(d);$('msgs').scrollTop=1e9;return d;}
$('mMine').addEventListener('click',()=>{$('brief').hidden=!$('brief').hidden;$('mMine').classList.toggle('on',!$('brief').hidden);$('mIdeas').classList.remove('on');if(!$('brief').hidden)$('bTopic').focus();});
$('mIdeas').addEventListener('click',async()=>{$('brief').hidden=true;$('mMine').classList.remove('on');$('mIdeas').classList.add('on');
  const box=bubble('💡 AYI wuxuu kuu doorayaa 3 fikradood…');
  try{const txt=await ayiStream([{role:'user',content:'Give 3 ideas only, today: '+new Date().toDateString()}],'topics',()=>{});
    const list=txt.split('\n').map(x=>x.replace(/^[-*\d.)\s]+/,'').trim()).filter(x=>x.length>8).slice(0,3);
    box.innerHTML='<b>💡 Fikradaha AYI — dooro mid:</b>'+list.map((t,i)=>`<div class="idea"><p>${esc(t)}</p><div class="acts"><button data-v="${i}">⚡ Samee video</button><button data-s="${i}">✍️ Script keliya</button></div></div>`).join('');
    box.onclick=e=>{const v=e.target.dataset.v,sc=e.target.dataset.s;
      if(v!==undefined){$('ocIdea').value=list[+v];$('ocChar').value='mix';go('home');$('ocGo').click();}
      if(sc!==undefined){$('ayiIn').value='Ii qor script 60s oo codka 7 ah (English) oo ku saabsan: '+list[+sc];sendAyi();}};
  }catch(e){box.textContent='⚠️ '+(e.message||e);}
  $('mIdeas').classList.remove('on');});
$('bGo').addEventListener('click',()=>{const t=$('bTopic').value.trim();if(!t){$('bTopic').focus();return;}
  window.__briefChar=pickChar($('bChar').value);
  $('ayiIn').value=`Ii qor script ${$('bLen').value} ilbiriqsi ah, luqadda codka: ${$('bLang').value}, dareenka: ${$('bMood').value}.\nSheekada sidan ayaan rabaa: ${t}\nKa dhig viral, sadar walba ficil jilaha samayn karo.`;
  $('brief').hidden=true;$('mMine').classList.remove('on');sendAyi();});
// a script reply also gets "⚡ Video" (voice + SIGNAL in one go)
const _msgEl=msgEl;

// ---------- Skills page ----------
$('skgrid').innerHTML=SKILLS.map((k,i)=>`<div class="sk" style="animation-delay:${i*.03}s"><div class="h"><span>${k.e}</span><b>${esc(k.name)}</b></div><p>${esc(k.so)}</p>
  <div class="tg">${k.site?'<i class="site">SITE</i>':''}${k.tags.map(t=>`<i>${esc(t)}</i>`).join('')}</div>
  <div class="ia">${k.site?`<button class="go" data-go="${i}">▶ Halkan ku samee</button>`:''}<button data-ayi="${i}">🤖 AYI</button><button data-cp="${i}">📋 Prompt Claude</button></div></div>`).join('');
$('skgrid').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  const k=SKILLS[+(b.dataset.go??b.dataset.ayi??b.dataset.cp)];
  if(b.dataset.go!==undefined){$('bChar').value=k.site;go('ayi');$('brief').hidden=false;$('mMine').classList.add('on');$('bTopic').focus();}
  if(b.dataset.ayi!==undefined){go('ayi');$('ayiIn').value=`Skill-ka "${k.name}" (${k.id}) ii sharax, kadib ii qor script viral ah oo ku habboon.`;sendAyi();}
  if(b.dataset.cp!==undefined){const txt=`/${k.id} — ii samee video 9:16 ah oo Unbroken Mind ah. Mawduuca: `;try{await navigator.clipboard.writeText(txt);b.textContent='✓ La koobiyay';}catch{b.textContent=txt;}}
});
