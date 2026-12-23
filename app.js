(() => {
  'use strict';
  const c = window.GIFT_CONFIG, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  let reduced = c.motion==='calm' || (c.motion==='system' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  try { const preference=localStorage.getItem('arina-motion');if(preference==='calm'||preference==='full') reduced=preference==='calm'; } catch {}
  function updateMotion(){document.documentElement.dataset.motion=reduced?'calm':'full';$('#motion').setAttribute('aria-pressed',String(!reduced));$('#motion').setAttribute('aria-label',reduced?'Включить плавные эффекты':'Уменьшить движение');$('#motion').title=reduced?'Включить плавные эффекты':'Уменьшить движение';$('#motion span').textContent=reduced?'Спокойно':'Эффекты';}
  updateMotion();
  $('#motion').onclick=()=>{reduced=!reduced;updateMotion();try{localStorage.setItem('arina-motion',reduced?'calm':'full');}catch{}if(reduced){pickups=[];particles=[];}};
  const key = 'arina-gift-v1';
  const defaults = () => ({ opened:false, page:'moments', flipped:[], hearts:[], lilies:[], cat:'peach', letterRead:false, gameVersion:2 });
  let state = defaults();
  try { const saved = JSON.parse(localStorage.getItem(key)); if (saved && typeof saved === 'object') { state.opened = saved.opened === true; state.page = ['moments','game','reasons','finale'].includes(saved.page) ? saved.page : 'moments'; for (const [k,max] of [['flipped',c.compliments.length],['hearts',6],['lilies',6]]) state[k] = Array.isArray(saved[k]) && (k==='flipped' || saved.gameVersion===2) ? [...new Set(saved[k].filter(n => Number.isInteger(n) && n >= 0 && n < max))] : []; state.cat = saved.cat === 'grey' ? 'grey' : 'peach'; state.letterRead = saved.letterRead === true; } } catch {}
  function save() { try { localStorage.setItem(key,JSON.stringify(state)); } catch {} }
  $('#recipient').textContent = c.recipient;
  const pause = ms => new Promise(resolve => setTimeout(resolve, reduced ? 0 : ms));
  let page = 'intro', navigating = false, memoryToken = 0, activeMemory = null;
  async function navigate(next, instant = false) {
    if(navigating || (page===next && !instant)) return;
    navigating=true; held.clear(); clearTimeout(letterTimer); memoryToken++;
    if(activeMemory) { activeMemory.classList.remove('is-opening'); activeMemory.setAttribute('aria-expanded','false'); activeMemory=null; }
    const previous=$('.screen.active');
    if(previous && !instant) { previous.classList.add('is-leaving'); await pause(280); }
    previous?.classList.remove('is-leaving');
    page = next; state.page = next; save(); $('#intro').classList.remove('active'); $('#journey').hidden = false;
    $$('#journey .screen').forEach(el => el.classList.toggle('active',el.id === next));
    $$('.steps button').forEach(b => { if(b.dataset.page === next) b.setAttribute('aria-current','step'); else b.removeAttribute('aria-current'); });
    held.clear(); window.scrollTo({top:0,behavior:'instant'});
    const heading = $(`#${next} h2`); heading.tabIndex = -1; heading.focus({preventScroll:true});
    if(next === 'finale') prepareLetter();
    navigating=false;
  }
  $$('[data-page]').forEach(b => b.onclick = () => navigate(b.dataset.page));
  $$('[data-next]').forEach(b => b.onclick = () => navigate(b.dataset.next));
  $('.brand').onclick = e => { e.preventDefault(); if(state.opened) navigate('moments'); };
  $('#open').onclick = async () => { $('#open').disabled = true; $('#envelope').classList.add('opened'); setMusic(true); state.opened = true; save(); await pause(1350); navigate('moments'); };

  // Music is created only after a gesture; no autoplay, requests or external audio needed.
  let audioContext, musicOn = false, musicTimer, audio, noteIndex = 0;
  const melody = [72,76,79,76,74,77,81,77,71,74,79,74,69,72,76,72,72,76,83,79,74,77,81,77,71,74,79,76,69,72,76,67];
  function playNote() {
    if(!musicOn || !audioContext || document.hidden) return;
    const now = audioContext.currentTime;
    [melody[noteIndex % melody.length], [48,53,55,48][Math.floor(noteIndex/8)%4]].forEach((m,i) => {
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = 'sine'; osc.frequency.value = 440 * 2 ** ((m-69)/12);
      gain.gain.setValueAtTime(0,now); gain.gain.linearRampToValueAtTime((i ? .025 : .07) * Math.max(0,Math.min(1,c.music.volume)),now+.04); gain.gain.exponentialRampToValueAtTime(.0001,now+2.6);
      osc.connect(gain); gain.connect(audioContext.destination); osc.start(now); osc.stop(now+2.7);
    }); noteIndex++;
  }
  function updateMusic() { $('#music').setAttribute('aria-pressed',String(musicOn)); $('#music span').textContent = musicOn ? 'Музыка играет' : 'Включить музыку'; }
  async function setMusic(on) {
    musicOn = on; clearInterval(musicTimer); updateMusic();
    try {
      if(c.music.src) { if(!audio) { audio = new Audio(c.music.src); audio.loop=true; audio.volume=Math.max(0,Math.min(1,c.music.volume)); audio.addEventListener('error',() => { musicOn=false; updateMusic(); $('#music span').textContent='Музыка недоступна'; }); } if(on) await audio.play(); else audio.pause(); }
      else { if(on) { audioContext ||= new (window.AudioContext || window.webkitAudioContext)(); await audioContext.resume(); if(!musicOn) return; playNote(); musicTimer=setInterval(playNote,650); } else if(audioContext) await audioContext.suspend(); }
    } catch { musicOn=false; updateMusic(); $('#music span').textContent='Нажми для музыки'; }
  }
  $('#music').onclick = () => setMusic(!musicOn);
  document.addEventListener('visibilitychange',() => { held.clear(); if(audio) { if(document.hidden) audio.pause(); else if(musicOn) audio.play().catch(()=>setMusic(false)); } if(audioContext) { if(document.hidden) audioContext.suspend(); else if(musicOn) audioContext.resume(); } });

  c.moments.forEach((m,i) => {
    const b=document.createElement('button'); b.className='memory-envelope'; b.setAttribute('aria-label',`Открыть воспоминание ${i+1}: ${m.title}`); b.setAttribute('aria-expanded','false'); b.setAttribute('aria-haspopup','dialog');
    b.innerHTML='<span class="memory-stage"><span class="memory-back"></span><span class="memory-photo"></span><span class="memory-pocket"></span><span class="memory-flap"></span><span class="memory-seal" aria-hidden="true">♡</span><span class="memory-title handwritten"></span></span><span class="memory-date"></span><span class="memory-hint">ОТКРЫТЬ ВОСПОМИНАНИЕ ↗</span>';
    const img = document.createElement('img'); img.src=m.photo; img.alt=m.alt || m.title; img.loading='lazy'; img.onerror=()=>{img.onerror=null;img.src=`assets/moment-${i%3+1}.svg`;};
    b.querySelector('.memory-photo').append(img); b.querySelector('.memory-date').textContent=m.date; b.querySelector('.memory-title').textContent=m.title; $('#gallery').append(b);
    b.onclick=async()=>{
      if(activeMemory || navigating) return;
      const token=++memoryToken; activeMemory=b; b.classList.add('is-opening'); b.setAttribute('aria-expanded','true');
      $('#detail-image').src=img.src;$('#detail-image').alt=m.alt||m.title;$('#detail-date').textContent=m.date;$('#detail-title').textContent=m.title;$('#detail-story').textContent=m.story;
      await pause(1250);
      if(token!==memoryToken || page!=='moments') return;
      showDialog($('#photo-dialog'));
    };
  });
  function showDialog(d){ d.classList.remove('is-closing'); d.showModal(); }
  async function closeDialog(d){
    if(!d.open || d.classList.contains('is-closing')) return;
    d.classList.add('is-closing'); await pause(300); d.close(); d.classList.remove('is-closing');
    if(d.id==='photo-dialog' && activeMemory){ const button=activeMemory; activeMemory=null; button.classList.remove('is-opening');button.setAttribute('aria-expanded','false');button.focus({preventScroll:true}); }
  }
  $('#close-photo').onclick=()=>closeDialog($('#photo-dialog'));
  $$('dialog').forEach(d => {
    d.addEventListener('cancel',e=>{e.preventDefault();closeDialog(d);});
    d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog(d);}});
  });
  c.compliments.forEach((text,i)=>{
    const b=document.createElement('button');b.className='reason';b.innerHTML=`<span class="card-inner"><span class="card-front"><span class="number">${String(i+1).padStart(2,'0')}</span><span class="flower">${['✧','♡','❋','⚘'][i%4]}</span><small>ПРИКОСНИСЬ</small></span><span class="card-back"></span></span>`;b.querySelector('.card-back').textContent=text;b.setAttribute('aria-label',`Признание ${i+1}: открыть`);
    b.onclick=()=>{const flipped=b.classList.toggle('flipped');b.setAttribute('aria-pressed',String(flipped));b.setAttribute('aria-label',flipped?text:`Признание ${i+1}: открыть`);if(flipped&&!state.flipped.includes(i)){state.flipped.push(i);save();}updateCards();};$('#cards').append(b);
  });
  function updateCards(){ $('#cards-progress').textContent=`${state.flipped.length} из ${c.compliments.length} признаний`; }
  function restoreCards(){ $$('.reason').forEach((b,i)=>{const f=state.flipped.includes(i);b.classList.toggle('flipped',f);b.setAttribute('aria-pressed',String(f));b.setAttribute('aria-label',f?c.compliments[i]:`Признание ${i+1}: открыть`);});updateCards(); }

  const game=$('#gameCanvas'), ctx=game.getContext('2d'), held=new Set();
  let cat={x:400,y:220}, last=0, pickups=[], messageAnimation;
  const hearts=[{x:90,y:100},{x:280,y:70},{x:490,y:90},{x:700,y:70},{x:175,y:250},{x:580,y:300}];
  const lilies=[{x:110,y:350},{x:330,y:190},{x:530,y:370},{x:660,y:190},{x:445,y:260},{x:730,y:350}];
  function gameMessage(text){
    const el=$('#compliment'); el.textContent=text; messageAnimation?.cancel();
    if(!reduced) messageAnimation=el.animate([{opacity:0,transform:'translateY(7px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:480,easing:'cubic-bezier(.16,1,.3,1)'});
  }
  const sprite=['.oo...oo.','oooo.oooo','ooooooooo','oowooowoo','ooboooboo','.oooNooo.','..ooooo..','..ooooo.o','.ooooooo.','.oo...oo.'];
  function drawCat(){const colors=state.cat==='grey'?{o:'#9699a4',w:'#eee9df',b:'#454451',N:'#d69a9d'}:{o:'#d99757',w:'#f8dfb2',b:'#4d493d',N:'#b96c69'};sprite.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch!=='.'){ctx.fillStyle=colors[ch];ctx.fillRect(Math.round(cat.x-18+x*4),Math.round(cat.y-20+y*4),4,4);}}));}
  function drawGame(t){
    ctx.clearRect(0,0,800,420);ctx.fillStyle='#edf0e3';ctx.fillRect(0,0,800,420);
    ctx.fillStyle='#e2e8d5';for(let i=0;i<17;i++){ctx.beginPath();ctx.ellipse(i*57,405+(i%3)*7,55,30,0,0,7);ctx.fill();}
    ctx.fillStyle='#d3dcc7';for(let i=0;i<45;i++){let x=(i*173+25)%790,y=(i*97+30)%400;ctx.fillRect(x,y,2,5);ctx.fillRect(x+4,y-2,2,7);}
    ctx.fillStyle='#fffef4';for(let i=0;i<20;i++){let x=(i*139+12)%800,y=(i*79+(reduced?0:t*.008))%420;ctx.beginPath();ctx.arc(x,y,2,0,7);ctx.fill();}
    hearts.forEach((h,i)=>{if(state.hearts.includes(i))return;ctx.save();ctx.translate(h.x,h.y+(reduced?0:Math.sin(t/500+i)*3));ctx.fillStyle='#ba8da6';ctx.beginPath();ctx.moveTo(0,9);ctx.bezierCurveTo(-25,-6,-10,-22,0,-10);ctx.bezierCurveTo(10,-22,25,-6,0,9);ctx.fill();ctx.restore();});
    lilies.forEach((p,i)=>{if(state.lilies.includes(i))return;ctx.strokeStyle='#90a779';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x,p.y+18);ctx.lineTo(p.x,p.y-4);ctx.stroke();for(let j=0;j<5;j++){ctx.save();ctx.translate(p.x,p.y-3);ctx.rotate(j*Math.PI*2/5);ctx.fillStyle='#fffef6';ctx.beginPath();ctx.ellipse(0,-7,4,10,0,0,7);ctx.fill();ctx.restore();}ctx.fillStyle='#c9b57a';ctx.fillRect(p.x-2,p.y-5,4,4);});
    ctx.fillStyle='#a1ae8d30';ctx.beginPath();ctx.ellipse(cat.x,cat.y+22,21,6,0,0,7);ctx.fill();drawCat();
    pickups=pickups.filter(p=>t-p.at<750);pickups.forEach(p=>{const progress=(t-p.at)/750;ctx.save();ctx.globalAlpha=1-progress;ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,12+progress*28,0,Math.PI*2);ctx.stroke();ctx.fillStyle=p.color;for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.fillRect(p.x+Math.cos(a)*(12+progress*34),p.y+Math.sin(a)*(12+progress*34),3,3);}ctx.restore();});
  }
  function updateScore(){ $('#score').textContent=`♡ ${state.hearts.length} / ${hearts.length} · ⚘ ${state.lilies.length} / ${lilies.length}`; $('#game').classList.toggle('all-collected',state.hearts.length===6&&state.lilies.length===6); }
  function setCat(name){state.cat=name;$$('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cat===name)));save();drawGame(0);}
  $$('[data-cat]').forEach(b=>b.onclick=()=>setCat(b.dataset.cat));
  const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
  window.addEventListener('keydown',e=>{if(page==='game'&&!navigating&&keys[e.code]&&!$('dialog[open]')){e.preventDefault();held.add(keys[e.code]);}});
  window.addEventListener('keyup',e=>{if(keys[e.code])held.delete(keys[e.code]);});window.addEventListener('blur',()=>held.clear());
  $$('[data-dir]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(b.dataset.dir);});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>held.delete(b.dataset.dir)));});
  $('#replay-game').onclick=()=>{state.hearts=[];state.lilies=[];pickups=[];cat={x:400,y:220};save();updateScore();gameMessage('Новая прогулка, новые мур-мур. Соберём ещё один букет?');};
  function tick(t){const dt=Math.min((t-last)/1000,.04);last=t;if(page==='game'&&!navigating&&!document.hidden){let dx=Number(held.has('right'))-Number(held.has('left')),dy=Number(held.has('down'))-Number(held.has('up'));const length=Math.hypot(dx,dy)||1;cat.x=Math.max(22,Math.min(778,cat.x+dx/length*190*dt));cat.y=Math.max(25,Math.min(390,cat.y+dy/length*190*dt));for(const [list,kind] of [[hearts,'hearts'],[lilies,'lilies']])list.forEach((p,i)=>{if(!state[kind].includes(i)&&Math.hypot(cat.x-p.x,cat.y-p.y)<29){state[kind].push(i);gameMessage(c.game[kind][i]);if(!reduced)pickups.push({...p,at:t,color:kind==='hearts'?'#b783a6':'#91a777'});save();updateScore();}});drawGame(t);}requestAnimationFrame(tick);}requestAnimationFrame(tick);

  let letterTimer, letterIndex=0;
  $('#letter-greeting').textContent=c.letter.greeting;$('#signature').textContent=c.letter.signature;$('#secret').textContent=c.secret;
  function prepareLetter(){
    $('#letter-invitation').hidden=false;$('#open-final-letter').disabled=false;$('#open-final-letter').classList.remove('is-opening');
    $('.final-letter').hidden=true;$('#surprise').hidden=true;$('#celebrate').hidden=true;
  }
  $('#open-final-letter').onclick=async()=>{
    const token=memoryToken;$('#open-final-letter').disabled=true;$('#open-final-letter').classList.add('is-opening');
    await pause(1200);if(page!=='finale'||token!==memoryToken)return;
    $('#letter-invitation').hidden=true;$('.final-letter').hidden=false;$('#celebrate').hidden=false;startLetter();
    $('#letter-greeting').tabIndex=-1;$('#letter-greeting').focus({preventScroll:true});
  };
  function appendParagraph(){const p=document.createElement('p');p.textContent=c.letter.paragraphs[letterIndex++];$('#letter-text').append(p);}
  function revealSecret(){state.letterRead=true;save();$('#signature').hidden=false;$('#surprise').hidden=false;$('#finish-letter').hidden=true;}
  function startLetter(){clearTimeout(letterTimer);$('#letter-text').replaceChildren();letterIndex=0;$('#surprise').hidden=true;$('#signature').hidden=true;$('#finish-letter').hidden=false;if(state.letterRead||reduced){finishLetter();return;}function next(){if(page!=='finale')return;if(letterIndex<c.letter.paragraphs.length){appendParagraph();letterTimer=setTimeout(next,2200);}else{revealSecret();firework();}}next();}
  function finishLetter(){clearTimeout(letterTimer);while(letterIndex<c.letter.paragraphs.length)appendParagraph();revealSecret();}
  $('#finish-letter').onclick=()=>{finishLetter();firework();};$('#celebrate').onclick=()=>{finishLetter();firework();};
  $('#restart').onclick=()=>showDialog($('#reset-dialog'));$('#cancel-reset').onclick=()=>closeDialog($('#reset-dialog'));
  $('#confirm-reset').onclick=async()=>{
    if($('#reset-dialog').classList.contains('is-closing'))return;
    await closeDialog($('#reset-dialog'));memoryToken++;state=defaults();save();clearTimeout(letterTimer);held.clear();pickups=[];cat={x:400,y:220};setCat('peach');restoreCards();updateScore();$('#compliment').textContent='Даже маленькие шаги приводят к большой любви.';$('#journey').hidden=true;$$('.screen').forEach(s=>s.classList.remove('active'));$('#intro').classList.add('active');$('#envelope').classList.remove('opened');$('#open').disabled=false;page='intro';setMusic(false);stopFirework();window.scrollTo(0,0);$('#open').focus({preventScroll:true});
  };

  const snow=$('#snow'), sctx=snow.getContext('2d'), fire=$('#fireworks'), fctx=fire.getContext('2d');let w=innerWidth,h=innerHeight,particles=[],fireUntil=0,burstAt=0,fireStart=0,ambientLast=0,celebrationTimer;
  const flakes=Array.from({length:42},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.7+.7,v:Math.random()*.018+.008}));
  function resize(){w=innerWidth;h=innerHeight;for(const canvas of [snow,fire]){const d=Math.min(devicePixelRatio||1,2);canvas.width=w*d;canvas.height=h*d;canvas.getContext('2d').setTransform(d,0,0,d,0,0);}}window.addEventListener('resize',resize);resize();
  function burst(x,y){
    const colors=['#dcb8ef','#f5d485','#a8d7af','#f3b3cb'];
    for(let i=0;i<64;i++){const a=i*Math.PI*2/64,v=65+Math.random()*95;particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,color:colors[i%4]});}
  }
  function stopFirework(){clearTimeout(celebrationTimer);fireUntil=0;particles=[];$('#celebration-message').hidden=true;fire.classList.remove('is-celebrating');fctx.clearRect(0,0,w,h);}
  function firework(){
    // Explicit celebrations also work with reduced motion: a quiet constellation instead of flying sparks.
    stopFirework();resize();fireStart=performance.now();fireUntil=fireStart+5500;burstAt=fireStart+700;
    fire.classList.add('is-celebrating');$('#celebration-message').hidden=false;
    if(!reduced){burst(w*.28,h*.28);burst(w*.73,h*.42);}
    celebrationTimer=setTimeout(stopFirework,6500);
  }
  function ambient(t){
    const dt=Math.min((t-ambientLast)/1000,.04);ambientLast=t;
    sctx.clearRect(0,0,w,h);fctx.clearRect(0,0,w,h);
    if(!document.hidden){
      if(!reduced){sctx.fillStyle='#ffffffb5';flakes.forEach(p=>{sctx.beginPath();sctx.arc((p.x*w+Math.sin(t/3000+p.r)*12+w)%w,(p.y*h+t*p.v)%(h+10)-5,p.r,0,7);sctx.fill();});}
      if(fireUntil){
        const opacity=Math.max(0,Math.min(1,(t-fireStart)/450,(fireUntil+800-t)/800));
        fctx.fillStyle=`rgba(38,30,51,${.22*opacity})`;fctx.fillRect(0,0,w,h);
        if(reduced){
          fctx.strokeStyle='#e7c886';fctx.lineWidth=1.5;fctx.globalAlpha=opacity;
          for(let j=0;j<5;j++){const x=w*(.18+(j%3)*.32),y=h*(.22+Math.floor(j/3)*.4);for(let i=0;i<12;i++){const a=i*Math.PI/6;fctx.beginPath();fctx.moveTo(x+Math.cos(a)*22,y+Math.sin(a)*22);fctx.lineTo(x+Math.cos(a)*48,y+Math.sin(a)*48);fctx.stroke();}}
        }else{
          if(t<fireUntil&&t>burstAt){burstAt=t+600;burst(w*(.18+Math.random()*.64),h*(.15+Math.random()*.5));}
          particles=particles.filter(p=>p.life>0);particles.forEach(p=>{const oldX=p.x,oldY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=24*dt;p.life-=dt*.65;fctx.globalAlpha=Math.max(0,p.life)*opacity;fctx.strokeStyle=p.color;fctx.fillStyle=p.color;fctx.lineWidth=2;fctx.beginPath();fctx.moveTo(oldX,oldY);fctx.lineTo(p.x,p.y);fctx.stroke();fctx.beginPath();fctx.arc(p.x,p.y,2.4,0,Math.PI*2);fctx.fill();});
        }
        fctx.globalAlpha=1;
      }
    }
    requestAnimationFrame(ambient);
  }
  requestAnimationFrame(ambient);
  restoreCards();setCat(state.cat);updateScore();drawGame(0);if(state.opened)navigate(state.page,true);
})();
