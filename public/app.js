// SIGNAL Studio: voice in -> SIGNAL acts out every line -> 9:16 MP4 out
const $=id=>document.getElementById(id);
const st=(m,bad)=>{$('st').textContent=m;$('st').className='st'+(bad?' err':'');};
let mode='auto',ready=false,playing=false,n=0;
try{$('pw').value=localStorage.getItem('sig_pw')||'';}catch{}
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;mode=b.dataset.m;
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));['auto','srt','text'].forEach(m=>$('m-'+m).hidden=m!==mode);});

// ---- cues ----
function chunk(words){ // words: [{w,s,e}] -> cues of 2-4 words ending on punctuation
  const out=[];let cur=[];
  for(const x of words){cur.push(x);const end=x.w.slice(-1);if('.!?'.includes(end)||(end===','&&cur.length>=3)||cur.length>=4){out.push(cur);cur=[];}}
  if(cur.length)out.push(cur);
  return out.map(c=>({s:c[0].s,e:c[c.length-1].e,text:c.map(x=>x.w).join(' ')}));
}
function stripTags(list){let inTag=false;return list.filter(x=>{const w=x.w;if(w.startsWith('['))inTag=true;const keep=!inTag;if(w.endsWith(']'))inTag=false;return keep&&w.trim();});}
function parseSRT(t){const tm=x=>{const[h,m,s]=x.replace(',','.').split(':');return +h*3600+ +m*60+ +s;};
  return t.replace(/\r/g,'').trim().split(/\n\s*\n/).map(b=>{const L=b.split('\n');const i=L.findIndex(l=>l.includes('-->'));if(i<0)return null;const [a,z]=L[i].split('-->').map(s=>s.trim());return {s:tm(a),e:tm(z),text:L.slice(i+1).join(' ').trim()};}).filter(Boolean);}
function fromText(t,dur){const ws=t.trim().split(/\s+/).filter(Boolean);const tot=ws.reduce((a,w)=>a+w.length+2,0);let c=.15;const usable=dur-.4;
  return chunk(ws.map(w=>{const d=(w.length+2)/tot*usable;const o={w,s:c,e:c+d*.92};c+=d;return o;}));}
async function auto(file){
  const pw=$('pw').value.trim();if(!pw)throw new Error('Geli owner password-ka.');try{localStorage.setItem('sig_pw',pw)}catch{}
  if(file.size>4.4e6)throw new Error('Codku waa ka weyn yahay 4.4 MB. Isticmaal MP3 yar (≤3 daqiiqo).');
  st('ElevenLabs ayaa erayada qoraya… (10–40 s)');
  const r=await fetch('/api/transcribe',{method:'POST',headers:{'content-type':file.type||'audio/mpeg','x-owner-pass':pw},body:file});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||j.detail?.message||('Qalad '+r.status));
  const words=stripTags((j.words||[]).filter(w=>w.type==='word').map(w=>({w:w.text,s:w.start,e:w.end})));
  if(!words.length)throw new Error('Eray lama helin codka.');return chunk(words);
}
const dur=a=>new Promise(r=>{if(a.duration&&isFinite(a.duration))return r(a.duration);a.onloadedmetadata=()=>r(a.duration);});

// ---- build ----
$('go').addEventListener('click',async()=>{
  const f=$('aud').files[0];if(!f)return st('Marka hore codka dooro.',true);
  $('go').disabled=true;$('play').disabled=$('rec').disabled=true;$('dlrow').innerHTML='';
  try{
    const au=$('au');au.src=URL.createObjectURL(f);const D=await dur(au);
    let cues;
    if(mode==='auto')cues=await auto(f);
    else if(mode==='srt'){const s=$('srt').files[0];if(!s)throw new Error('SRT dooro.');cues=parseSRT(await s.text());}
    else{const t=$('txt').value;if(!t.trim())throw new Error('Qoraalka geli.');cues=fromText(t,D);}
    if(!cues.length)throw new Error('Sadarro lama helin.');
    window.__CUES=cues;
    const old=$('gl'),gl=old.cloneNode();old.replaceWith(gl); // fresh WebGL canvas per voice
    await import('./engine.js?v='+(++n));
    $('tbl').innerHTML=cues.map(c=>`<tr><td>${c.s.toFixed(1)}s</td><td></td><td><b></b></td></tr>`).join('');
    [...$('tbl').rows].forEach((r,i)=>{r.cells[1].textContent=cues[i].text;r.cells[2].firstChild.textContent=cues[i].act+' · '+cues[i].env+(cues[i].prop?' · '+cues[i].prop:'');});
    ready=true;$('play').disabled=$('rec').disabled=false;st(`Diyaar ✓ ${cues.length} sadar · ${D.toFixed(0)} s. Riix Daawo ama Duub MP4.`);
  }catch(e){st(e.message||String(e),true);}finally{$('go').disabled=false;}
});

// ---- composite (glow, scanlines, captions) ----
const out=$('out'),cx=out.getContext('2d');
const scan=(()=>{const c=document.createElement('canvas');c.width=4;c.height=5;const g=c.getContext('2d');g.fillStyle='rgba(255,255,255,.04)';g.fillRect(0,0,4,2);return cx.createPattern(c,'repeat');})();
function wrap(words,max){cx.font='100px Anton';const lines=[];let cur=[];for(let i=0;i<words.length;i++){const t=[...cur.map(x=>x.w),words[i]].join(' ').toUpperCase();if(cx.measureText(t).width>max&&cur.length){lines.push(cur);cur=[];}cur.push({w:words[i],i});}if(cur.length)lines.push(cur);return lines;}
function draw(){
  const gl=$('gl'),b=window.__burst||0,jx=b>.05?Math.sin(performance.now()/11)*10*b:0;
  cx.globalCompositeOperation='source-over';cx.fillStyle='#000';cx.fillRect(0,0,1080,1920);
  cx.save();cx.translate(jx,0);cx.globalCompositeOperation='lighter';cx.filter='blur(14px)';cx.globalAlpha=.55;cx.drawImage(gl,0,0);cx.filter='blur(4px)';cx.globalAlpha=.6;cx.drawImage(gl,0,0);cx.filter='none';cx.globalAlpha=1;cx.drawImage(gl,0,0);cx.restore();
  cx.globalCompositeOperation='source-over';cx.fillStyle=scan;cx.fillRect(0,0,1080,1920);
  const v=cx.createRadialGradient(540,960,600,540,960,1200);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.8)');cx.fillStyle=v;cx.fillRect(0,0,1080,1920);
  const c=window.__cap;
  if(c){const lines=wrap(c.words,980);const s=.88+.12*c.pop;cx.save();cx.translate(540,1500);cx.scale(s,s);cx.font='100px Anton';cx.textAlign='center';cx.textBaseline='middle';
    lines.forEach((L,li)=>{const y=(li-(lines.length-1)/2)*108;const txt=L.map(x=>x.w.toUpperCase()).join(' ');const W=cx.measureText(txt).width;let x=-W/2;
      L.forEach(o=>{const w=o.w.toUpperCase();const ww=cx.measureText(w).width;const on=o.i<=c.on;const kw=c.kw&&o.w.toLowerCase().includes(c.kw.split(' ')[0]);
        cx.globalAlpha=on?1:.35;cx.fillStyle='rgba(255,40,40,.8)';cx.fillText(w,x+ww/2-4,y);cx.fillStyle='rgba(40,120,255,.8)';cx.fillText(w,x+ww/2+4,y);
        cx.fillStyle=kw?'#ff4d5e':(o.i===c.on?'#7fffd0':'#fff');cx.fillText(w,x+ww/2,y);x+=ww+cx.measureText(' ').width;});});
    cx.restore();cx.globalAlpha=1;}
  cx.font='46px Anton';cx.textAlign='center';cx.globalAlpha=.75;cx.fillStyle='rgba(255,40,40,.7)';cx.fillText('UNBROKEN MIND',537,1830);cx.fillStyle='rgba(40,120,255,.7)';cx.fillText('UNBROKEN MIND',543,1830);cx.fillStyle='#fff';cx.fillText('UNBROKEN MIND',540,1830);cx.globalAlpha=1;
}
function loop(){if(ready&&window.setT){window.setT($('au').currentTime||0);draw();}requestAnimationFrame(loop);}
document.fonts.load('100px Anton').then(()=>requestAnimationFrame(loop));

// ---- play / record ----
let actx,src,dest;
function audioGraph(){if(actx)return;actx=new AudioContext();src=actx.createMediaElementSource($('au'));dest=actx.createMediaStreamDestination();src.connect(actx.destination);src.connect(dest);}
$('play').addEventListener('click',async()=>{audioGraph();await actx.resume();const a=$('au');if(a.paused){a.currentTime=0;a.play();$('play').textContent='⏸ Jooji';}else{a.pause();$('play').textContent='▶ Daawo';}});
$('au').addEventListener('ended',()=>{$('play').textContent='▶ Daawo';});
$('rec').addEventListener('click',async()=>{
  audioGraph();await actx.resume();const a=$('au');a.pause();a.currentTime=0;
  const types=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'];const type=types.find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
  if(!type)return st('Browser-kan ma duubi karo. Isticmaal Chrome ama Safari cusub.',true);
  const stream=new MediaStream([...out.captureStream(30).getVideoTracks(),...dest.stream.getAudioTracks()]);
  const rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:8e6});const parts=[];rec.ondataavailable=e=>e.data.size&&parts.push(e.data);
  rec.onstop=()=>{const ext=type.startsWith('video/mp4')?'mp4':'webm';const url=URL.createObjectURL(new Blob(parts,{type}));
    $('dlrow').innerHTML='';const l=document.createElement('a');l.className='dl';l.href=url;l.download='SIGNAL_reel.'+ext;l.textContent='⬇ Soo deji SIGNAL_reel.'+ext;$('dlrow').appendChild(l);
    st(ext==='mp4'?'MP4 diyaar ✓':'Video diyaar ✓ (WebM — CapCut wuu furaa)');$('rec').disabled=false;};
  $('rec').disabled=true;st('Duubid… ha xidhin bogga ilaa codku dhammaado.');
  rec.start(500);await a.play();a.onended=()=>{setTimeout(()=>rec.state!=='inactive'&&rec.stop(),400);a.onended=null;};
});
