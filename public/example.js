// 🎬 Tusaale → Video: example clip + plain-words instruction -> chosen skill acts out the voice.
const $=id=>document.getElementById(id);
const st=(m,bad)=>{$('exSt').textContent=m;$('exSt').className='st'+(bad?' err':'');};
const MAP=[[/blue\s*glow|blue\s*fig|buluug|\bblue\b/i,'blue'],[/human|nin dhab|muscle/i,'human'],[/white|cadaan/i,'white'],[/pink|casaan|haween|women/i,'pink'],[/spartan|violet|i win/i,'spartan'],[/kinetic.*(orange|oranji)|orange/i,'kineticO'],[/kinetic|collage/i,'kinetic'],[/dance|qoob|dancer|fedora/i,'dancer'],[/sky|cirka/i,'sky'],[/glass|tech/i,'glass'],[/doc|case\s*file|documentar/i,'doc'],[/azim|kids|caruur|carruur/i,'kids'],[/mix|isku dar.*style/i,'mix'],[/signal|glitch|rgb/i,'signal']];
const ALL=['signal','dancer','blue','white','pink','human','spartan','kinetic','kineticO','sky','glass','doc','kids'];
const CH=['skill Blue Glow, codkan + lyrics, kamarado badan, sheekada sadar sadar ha u jilo','Human Glow, codka 7 ku akhri erayada, cinematic','Spartan, motivational, kamarad xooggan','Dancer, qoob-ka-ciyaar codka la socda','Mix: muuqaal kasta oo kala duwan'];
$('exChips').innerHTML=CH.map((c,i)=>`<button class="chip" type="button" data-i="${i}">${c}</button>`).join('');
$('exChips').onclick=e=>{const b=e.target.closest('.chip');if(b)$('exInst').value=CH[+b.dataset.i];};
function styleOf(t){if($('exChar').value!=='auto')return $('exChar').value;for(const[r,c]of MAP)if(r.test(t))return c;return 'signal';}
function wantsV7(t){return /codka\s*7|voice\s*7|cod(ka)?\s*7/i.test(t);}
async function transcribe(file){
  const wav=await window.__toWav(file);let pw='';try{pw=localStorage.getItem('sig_pw')||'';}catch{}
  const r=await fetch('/api/transcribe',{method:'POST',headers:{'content-type':'audio/wav','x-owner-pass':pw},body:wav});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('Qalad '+r.status));return (j.text||'').trim();}
async function tts(text,voice){const r=await fetch('/api/tts',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,voice_id:voice,model_id:'eleven_v3'})});
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||('Qalad '+r.status));}return await r.blob();}
$('exGo').addEventListener('click',async()=>{
  const f=$('exFile').files[0],t=$('exInst').value;if(!f)return st('Marka hore dooro video-ga tusaalaha (tallaabada 1).',true);
  let ch=styleOf(t);if(ch==='mix'){let n=0;try{n=+localStorage.getItem('um_mix')||0;localStorage.setItem('um_mix',n+1);}catch{}ch=ALL[n%ALL.length];}
  const v7=$('exVoice').value!=='orig'||wantsV7(t);$('exGo').disabled=true;
  try{let file=f;
    if(v7){st('Erayada video-ga ayaa la qorayaa…');const text=await transcribe(f);if(!text)throw new Error('Eray lama helin video-ga.');
      st('Codka 7 ayaa akhrinaya erayada… (10–60 s)');const b=await tts(text,$('exVoice').value!=='orig'?$('exVoice').value:'RRSNelq46lVrKVqMgLql');file=new File([b],'codka7.mp3',{type:'audio/mpeg'});}
    st('✓ '+ch.toUpperCase()+' — jilaha ayaa hadda jilaya…');
    document.querySelector(`#char button[data-c="${ch}"]`)?.click();location.hash='studio';window.studioRun(file);
  }catch(e){st(e.message||String(e),true);}finally{$('exGo').disabled=false;}});
$('exAyi').addEventListener('click',()=>{const t=$('exInst').value.trim(),l=$('exLink').value.trim();
  if(!t&&!l)return st('Qor sida aad rabto ama geli link.',true);
  location.hash='ayi';$('ayiIn').value=`Tusaale video ayaan helay${l?': '+l:''}.\nSidan ayaan rabaa: ${t}\nIi qor qorshe: skill-ka, script/lyrics sadar sadar, iyo ficilka jilaha + kamaradda sadar kasta.`;$('ayiSend').click();});
// 🔗 Link -> clip: paste a TikTok link, the site fetches the video (or just its sound) and drops it into step 1.
async function grab(kind){
  const l=$('exLink').value.trim();if(!l)return st('Link-ga TikTok ku dheji marka hore.',true);
  st(kind==='audio'?'Codka ayaa la soo qaadayaa…':'Video-ga ayaa la soo qaadayaa…');$('exGrabV').disabled=$('exGrabA').disabled=true;
  try{let pw='';try{pw=localStorage.getItem('sig_pw')||'';}catch{}
    const r=await fetch('/api/grab?kind='+kind+'&url='+encodeURIComponent(l),{headers:{'x-owner-pass':pw}});
    if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.error||('Qalad '+r.status));}
    const b=await r.blob();const title=decodeURIComponent(r.headers.get('x-title')||'tiktok');
    const name=(title.replace(/[^\w\s-]/g,'').trim().slice(0,40)||'tiktok')+(kind==='audio'?'.mp3':'.mp4');
    const f=new File([b],name,{type:kind==='audio'?'audio/mpeg':'video/mp4'});
    const dt=new DataTransfer();dt.items.add(f);$('exFile').files=dt.files;
    const u=URL.createObjectURL(b);
    $('exGot').innerHTML=`✓ <b>${title.replace(/</g,'&lt;').slice(0,80)}</b> (${(b.size/1e6).toFixed(1)} MB) — tallaabada 1 waa la buuxiyay. <a href="${u}" download="${name}" style="color:#c9a2ff">⬇ Kaydi</a>`;
    if(kind==='audio'){$('exGot').insertAdjacentHTML('beforeend',`<audio controls src="${u}" style="width:100%;margin-top:6px"></audio>`);}
    st('Hadda qor sida aad rabto (tallaabada 2) kadibna riix 🎬 SAMEE VIDEO.');
  }catch(e){st(e.message||String(e),true);}finally{$('exGrabV').disabled=$('exGrabA').disabled=false;}}
$('exGrabV').addEventListener('click',()=>grab('video'));$('exGrabA').addEventListener('click',()=>grab('audio'));
$('exLink').addEventListener('paste',()=>setTimeout(()=>{if(/tiktok\.com/i.test($('exLink').value))grab('video');},50));
