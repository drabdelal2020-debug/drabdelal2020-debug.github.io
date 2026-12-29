{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KEY='rss-activities-v2';let stars={};try{stars=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(stars))}catch{}};
const mix=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const starRow=n=>`<span class="st" role="img" aria-label="${n} of 3 stars"><i>${'★'.repeat(n)}</i>${'★'.repeat(3-n)}</span>`;

/* ---- sound ---- */
let ac,turn=0;const beep=(f,d=.09,at=0)=>{try{ac??=new(window.AudioContext||webkitAudioContext)();ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.07;o.connect(g).connect(ac.destination);o.start(ac.currentTime+at);o.stop(ac.currentTime+at+d)}catch{}};
const yes=()=>{beep(660);beep(880,.14,.1)},nope=()=>beep(190,.2);
/* One player for every recorded sentence: phones that allow it once keep allowing it */
const player=new Audio();player.preload='auto';let endPlay=null;
const hush=()=>{turn++;player.pause();endPlay?.(true);};
function recorded(f){return new Promise(r=>{endPlay=v=>{endPlay=null;player.onended=player.onerror=null;r(v)};player.onended=()=>endPlay?.(true);player.onerror=()=>endPlay?.(false);player.src=`audio/${f}.mp3`;player.play().catch(e=>{if(e.name==='NotAllowedError')endPlay?.('blocked');else if(e.name!=='AbortError')endPlay?.(false)})})}
/* Plays the real VOA recording of a sentence. Resolves false when it can't load, 'blocked' when the browser wants a tap first */
async function speak(t){hush();const me=turn,f=AUDIO[t];if(!f)return false;const ok=await recorded(f);return me===turn?ok:true}
/* Inside a claude.ai preview the microphone and YouTube frames are blocked; the hosted site has both */
const INNER=/claude/.test(location.hostname),SR=INNER?null:window.SpeechRecognition||window.webkitSpeechRecognition;let rec;
const stopRec=()=>{const r=rec;rec=null;try{r?.abort()}catch{}};
/* Listens once. done(text) or done(null, message) */
function hear(btn,done){if(rec){try{rec.stop()}catch{}return}hush();
 if(!SR)return done(null,'This browser can’t check your voice. Open the page in Chrome or Safari, or use the other button.');
 const r=rec=new SR(),old=btn.innerHTML;let got='',err='';r.lang='en-US';r.interimResults=false;r.maxAlternatives=1;
 btn.classList.add('live');btn.textContent='Listening. Speak now';
 r.onresult=e=>got=[...e.results].map(x=>x[0].transcript).join(' ');r.onerror=e=>err=e.error;
 r.onend=()=>{const live=rec===r;if(live)rec=null;if(!btn.isConnected)return;btn.classList.remove('live');btn.innerHTML=old;if(!live)return;got?done(got):done(null,/not-allowed|service/.test(err)?'The microphone is off for this page. Allow it in the browser settings, or use the other button.':'I didn’t hear you. Come closer and try again.')};
 try{r.start()}catch{r.onend()}}
const NUM={'5':'five','10':'ten'},norm=s=>s.toLowerCase().replace(/[’‘]/g,"'").replace(/can not|cannot/g,"can't").replace(/[^a-z0-9' ]/g,' ').split(/\s+/).filter(Boolean).map(w=>NUM[w]||(w==='mr'?'mister':w));
const overlap=(want,got)=>{const g=norm(got).map(x=>x);return norm(want).map(w=>{const i=g.indexOf(w);if(i<0)return 0;g.splice(i,1);return 1})};
const NOVOICE=t=>`<p class="say bad">The recording did not load. Read it here: ${t}</p>`;

/* ---- pages ---- */
let L=LEVELS[0],S=null;
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h};
const NAV=[['home','Home','الرئيسية'],['listening','Listening','الاستماع'],['reading','Reading','القراءة'],['speaking','Speaking','التحدث'],['writing','Writing','الكتابة'],['videos','Videos','الفيديوهات']];
const AL=LEVELS.map(l=>`المستوى <bdi>${l.cefr}</bdi>`),yt=i=>`https://www.youtube.com/watch?v=${i}`,KS=Object.keys(SKILLS);
let lastView='';
function route(){hush();stopRec();const h=location.hash.slice(1),m=/^level-(\d)(?:-(\w+))?$/.exec(h);if(m)L=LEVELS[m[1]-1]||L;S=m&&L.games[m[2]]?m[2]:null;const page=NAV.some(n=>n[0]===h)?h:'home',view=S?h:page;
 document.body.dataset.l=L.n;document.body.dataset.page=S?'play':page;$('#site').hidden=!!S;$('#play').hidden=!S;if(view!==lastView)scrollTo(0,0);const first=view!==lastView;lastView=view;if(S)return play();
 $('.nav').innerHTML=NAV.map(([k,t,ar])=>`<a href="#${k}"${k===page?' aria-current="page"':''}>${t}<span lang="ar">${ar}</span></a>`).join('');const cur=$('.nav [aria-current]');cur.parentNode.scrollLeft=cur.offsetLeft-60;
 $('#page').innerHTML=page==='home'?home():page==='videos'?videos():skill(page);
 if(m&&page==='home')$('#mat').scrollIntoView({behavior:first?'auto':'smooth',block:'start'});
 $$('.ytb').forEach(b=>b.onclick=()=>{hush();$$('video').forEach(o=>o.pause());b.outerHTML=`<iframe class="yf" src="https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1&rel=0" title="${b.getAttribute('aria-label')}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`});
 $$('video').forEach(v=>v.onplay=()=>{hush();$$('video').forEach(o=>o!==v&&o.pause())})}
const hd=(eye,t,ar)=>`<div class="hd"><p class="eye">${eye}</p><h2>${t}</h2><p class="har" lang="ar">${ar}</p></div>`;
const IMG={listening:'l',reading:'r',speaking:'s',writing:'w'};
const card=(l,s,lab)=>{const g=l.games[s];return`<a class="card" href="#level-${l.n}-${s}"><img src="img/${l.n}${IMG[s]}.jpg" alt="" loading="lazy" width="800" height="450"><div><span class="tagr"><span class="chip">${lab}</span>${starRow(stars[l.n+s]||0)}</span><h3>${g.name}</h3><p>${g.line}</p><span class="more">Start <i aria-hidden="true">⟶</i></span></div></a>`};
const film=c=>`<video controls playsinline preload="metadata" poster="${c.poster}" src="${c.src}" aria-label="${c.t}"></video>`;
const fcard=(l,c)=>`<div class="fc">${film(c)}<h3>${c.t}</h3><p>Level ${l.cefr}. ${c.d}</p><p>${c.task}</p><p class="src">Source: <a href="${c.page}" target="_blank" rel="noopener">${c.by}</a></p></div>`;
const ycard=(l,v)=>`<div class="fc"><button class="ytb" data-id="${v.id}" aria-label="Play: ${v.t}"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy"><i aria-hidden="true"></i></button><h3>${v.t}</h3><p>Level ${l.cefr}. ${v.by}</p><p class="src"><a href="${yt(v.id)}" target="_blank" rel="noopener">Open on YouTube</a></p></div>`;
const site=(s,[t,d,u],lab)=>`<a href="${u}" target="_blank" rel="noopener"><span class="ic">${ico(s)}</span><span><b>${lab}: ${t}</b><span>${d}</span></span></a>`;
function home(){return`<section class="hero"><img src="img/hero.jpg" alt="An island in the Red Sea"><div class="w"><h1 lang="ar">المواد التفاعلية<br>بناءً على المستوى</h1><p>Real English for security work, with real videos and voices from VOA, BBC and YouTube.</p><a class="pill" href="#level-${L.n}">Choose your level</a><div class="rail">${KS.map(s=>`<a href="#${s}">${SKILLS[s]}</a>`).join('')}</div></div></section>
<section class="lead"><div class="w"><h2>Learn from real people</h2><p>Watch a real video, hear the real voices, then listen, read, speak and write about it.</p><p lang="ar">شاهد فيديو حقيقي، واسمع الأصوات الأصلية، ثم تدرّب على المهارات الأربع.</p></div></section>
<section class="lv">${LEVELS.map(l=>`<a href="#level-${l.n}" aria-current="${l===L}"><img src="img/p${l.n}.jpg" alt="" loading="lazy"><span><small>Level ${l.cefr}</small><b>${l.theme}</b><em lang="ar">${AL[l.n-1]}</em></span></a>`).join('')}</section>
<section class="w" id="mat">${hd(`Level ${L.cefr}`,L.theme,AL[L.n-1]+': '+L.themeAr)}<div class="cards">${KS.map(s=>card(L,s,SKILLS[s])).join('')}</div></section>
<section class="deep"><div class="w">${hd('Watch','Real videos','شاهد')}<div class="films">${[L.clip,L.clip2].filter(Boolean).map(c=>fcard(L,c)).join('')}${L.yt.map(v=>ycard(L,v)).join('')}</div></div></section>
<section class="cream"><div class="w two"><div>${hd('Keep going','Practise on other sites','مواقع للتدريب')}<div class="links">${KS.map(s=>site(s,L.links[s],SKILLS[s])).join('')}</div></div><img src="img/sign.jpg" alt="Red Sea Security sign at the entrance" loading="lazy"></div></section>`}
const skill=s=>{const n=NAV.find(x=>x[0]===s);return`<section class="w">${hd('Four levels',SKILLS[s],n[2])}<div class="cards">${LEVELS.map(l=>card(l,s,`Level ${l.cefr}`)).join('')}</div></section><section class="cream"><div class="w">${hd('Keep going',`More ${SKILLS[s].toLowerCase()} practice`,'مواقع للتدريب')}<div class="links l2">${LEVELS.map(l=>site(s,l.links[s],'Level '+l.cefr)).join('')}</div></div></section>`};
const videos=()=>`<section class="deep"><div class="w">${hd('VOA Learning English','Watch and learn','الفيديوهات')}<div class="films">${LEVELS.flatMap(l=>[l.clip,l.clip2].filter(Boolean).map(c=>fcard(l,c))).join('')}</div></div></section><section class="w">${hd('BBC Learning English and others','More on YouTube','المزيد على يوتيوب')}<div class="films lt">${LEVELS.flatMap(l=>l.yt.map(v=>ycard(l,v))).join('')}</div></section>`;
const tap=(el,f)=>{el.onclick=f;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f()}}};
function play(){const g=L.games[S];$('#gt').textContent=g.name;$('#gs').textContent='';ENG[g.kind](g)}
const step=(i,n)=>$('#gs').textContent=`${i+1} of ${n}`;
const how=g=>`<p class="hint">${g.line}</p>${g.ar?`<p class="hint" lang="ar">${g.ar}</p>`:''}`;
const show=h=>{hush();stopRec();$('#gw').innerHTML=h};
const add=(h,f)=>{const d=document.createElement('div');d.className='panel';d.innerHTML=h;$('#gw').append(d);const b=$('.big',d);if(f){b.onclick=f;b.focus({preventScroll:true})}d.scrollIntoView({block:'nearest',behavior:'smooth'});return d};
function finish(p,extra=''){const n=p>=.85?3:p>=.55?2:1,k=L.n+S,ks=KS,nx=ks[ks.indexOf(S)+1];stars[k]=Math.max(stars[k]||0,n);keep();yes();$('#gs').textContent='';
 show(`<div class="panel end">${starRow(n)}<h2>${n===3?'Excellent work':n===2?'Good work':'Good start'}</h2><p>${n===3?'You are ready for the next one.':'Play again to win more stars.'}</p>${extra}<button class="big" id="nx">${nx?`Next: ${L.games[nx].name}`:'Back to the level'}</button><button class="quiet" id="ag">Play again</button></div>`);
 $('#nx').onclick=()=>go(`level-${L.n}`+(nx?'-'+nx:''));$('#ag').onclick=play}

/* ---- games ---- */
const ENG={
plan(g){let i=0,pts=0;const R=g.rounds,RM={roof:'Rooftop',gym:'Gym',lounge:'Lounge',mail:'Mailroom',lobby:'Lobby',garage:'Parking garage'};const round=()=>{step(i,R.length);const[t,want,q]=R[i];let miss=0,over=0;
 show(`<div class="panel">${how(g)}<button class="big alt" id="ls">${ico('sound')}Play</button><h3>${q}</h3><div id="fb" aria-live="polite"></div><div class="plan">${Object.entries(RM).map(([k,n])=>`<button class="r-${k}" data-p="${k}">${n}</button>`).join('')}<span class="r-hall">Hall</span></div></div>`);
 $('#ls').onclick=async()=>{if(!await speak(t)&&$('#fb'))$('#fb').innerHTML=NOVOICE(t)};
 $$('.plan button').forEach(b=>b.onclick=()=>{if(over)return;$$('.plan .miss').forEach(x=>x.classList.remove('miss'));if(b.dataset.p===want){over=1;yes();b.classList.add('hit');if(!miss)pts++;$('#fb').innerHTML='';add(`<p class="say good">${miss?'Found it.':'Correct first time.'}</p><p><b>${t}</b></p><button class="big">${i+1<R.length?'Next':'Finish'}</button>`,()=>++i<R.length?round():finish(pts/R.length))}
  else{nope();miss++;b.classList.add('miss');$('#fb').innerHTML='<p class="say bad">Not that place. Play it again.</p>'}})};round()},

quiz(g){let i=0,pts=0;const R=g.rounds;const round=()=>{step(i,R.length);const[t,q,o]=R[i];
 show(`<div class="panel">${how(g)}<button class="big alt" id="ls">${ico('sound')}Play</button><div id="nv"></div><h3>${q}</h3><div class="opts">${mix(o.map((x,k)=>`<button data-k="${k}">${x}</button>`)).join('')}</div></div>`);let miss=0,over=0;
 $('#ls').onclick=async()=>{if(!await speak(t)&&$('#nv'))$('#nv').innerHTML=NOVOICE(t)};
 $$('.opts button').forEach(b=>b.onclick=()=>{if(over||b.className)return;if(b.dataset.k==='0'){over=1;yes();b.className='good';if(!miss)pts++;add(`<p class="say good">${miss?'That is it.':'Correct.'} The witness report says:</p><p>“${t}”</p><button class="big">${i+1<R.length?'Next question':'Finish'}</button>`,()=>++i<R.length?round():finish(pts/R.length))}else{nope();miss++;b.className='bad'}})};round()},

order(g){let at=0,miss=0;const R=g.rounds,N=R.length;step(0,N);show(`<div class="panel">${how(g)}<div class="opts ord">${mix(R.map((x,k)=>`<button data-k="${k}">${x}</button>`)).join('')}</div></div>`);
 $$('.ord button').forEach(b=>b.onclick=()=>{if(b.dataset.n)return;if(+b.dataset.k===at){yes();b.className='good';b.dataset.n=++at;if(at<N)return step(at,N);add(`<p class="say good">You have the full story.</p><ol>${R.map(x=>`<li>${x}</li>`).join('')}</ol><button class="big">Finish</button>`,()=>finish(Math.max(.3,1-miss*.12)))}else{nope();miss++;b.className='bad';setTimeout(()=>b.dataset.n||(b.className=''),900)}})},

echo(g){let i=0,sum=0;const R=g.rounds;const round=()=>{step(i,R.length);const t=R[i];let best=0,over=0;
 show(`<div class="panel">${how(g)}<p class="phrase" id="ph">${t}</p><button class="big alt" id="ls">${ico('sound')}Listen</button><button class="big mic" id="mc">${ico('speaking')}Say it</button><div id="fb" aria-live="polite"></div><button class="quiet" id="ok" hidden>I said it out loud. Next</button></div>`);
 const next=()=>{sum+=best;++i<R.length?round():finish(sum/R.length)};
 $('#ls').onclick=()=>speak(t);$('#ok').onclick=()=>{best=Math.max(best,.6);next()};
 $('#mc').onclick=e=>hear(e.currentTarget,(got,msg)=>{if(!got){$('#fb').innerHTML=`<p class="say bad">${msg}</p>`;$('#ok').hidden=false;return}
  const ws=t.split(' '),hit=overlap(t,got);let k=0;$('#ph').innerHTML=ws.map(w=>{const n=norm(w).length,ok=hit.slice(k,k+=n).every(Boolean);return`<i class="${ok?'y':'n'}">${w}</i>`}).join(' ');
  const p=hit.reduce((a,b)=>a+b,0)/hit.length;best=Math.max(best,p);p>=.8?yes():nope();$('#fb').innerHTML=`<p class="say ${p>=.8?'good':'bad'}">I heard: “${esc(got)}”. ${p>=.8?'Very clear.':'Listen again and say the red words.'}</p>`;$('#ok').hidden=false;$('#ok').textContent=i+1<R.length?'Next sentence':'Finish';$('#ok').onclick=next})};round()},

build(g){let i=0,pts=0;const R=g.rounds;const round=()=>{step(i,R.length);const[t,ar]=R[i],ws=t.split(' ');let pool;do pool=mix(ws.map((w,k)=>[w,k]));while(pool.map(x=>x[0]).join(' ')===t);let put=[],miss=0;
 show(`<div class="panel">${how(g)}<p lang="ar" style="font-size:22px;font-weight:600">${ar}</p><div class="tiles slot" id="sl" aria-label="Your sentence"></div><div class="tiles" id="po"></div><div id="fb" aria-live="polite"></div><button class="big" id="ck">Check</button></div>`);
 const draw=()=>{$('#sl').innerHTML=put.map(k=>`<button data-k="${k}">${pool[k][0]}</button>`).join('');$('#po').innerHTML=pool.map((x,k)=>put.includes(k)?'':`<button data-k="${k}">${x[0]}</button>`).join('');$$('#po button').forEach(b=>b.onclick=()=>{put.push(+b.dataset.k);draw()});$$('#sl button').forEach(b=>b.onclick=()=>{put=put.filter(k=>k!=b.dataset.k);draw()});$('#ck').disabled=put.length<pool.length};draw();
 $('#ck').onclick=()=>{if(put.map(k=>pool[k][0]).join(' ')===t){yes();if(!miss)pts++;$('#ck').remove();$('#fb').innerHTML='';$$('.tiles button').forEach(b=>b.disabled=true);speak(t);add(`<p class="say good">Correct.</p><button class="big">${i+1<R.length?'Next sentence':'Finish'}</button>`,()=>++i<R.length?round():finish(pts/R.length))}
  else{nope();miss++;const n=put.findIndex((k,j)=>pool[k][0]!==ws[j]);$('#fb').innerHTML=`<p class="say bad">${n?`Good up to “${ws[n-1]}”. Move the words after it.`:`Start with “${ws[0]}”.`}</p>`;put=put.slice(0,n);draw()}}};round()},

truth(g){let i=0,pts=0;const R=g.rounds;const round=()=>{step(i,R.length);const[t,rep,fix]=R[i],n=rep.match(/\*/g).length/2;let found=0,miss=0;
 show(`<div class="panel"><p class="hint">${g.line}</p><button class="big alt" id="ls">${ico('sound')}Play</button><div id="nv"></div><h3>Summary</h3><p class="toks">${rep.split(' ').map(w=>{const m=/^\*(.+?)\*(.*)$/.exec(w);return`<button data-x="${m?1:''}">${m?m[1]+m[2]:w}</button>`}).join(' ')}</p><div id="fb" aria-live="polite"></div></div>`);
 $('#ls').onclick=async()=>{if(!await speak(t)&&$('#nv'))$('#nv').innerHTML=NOVOICE(t)};
 $$('.toks button').forEach(b=>b.onclick=()=>{if(found===n||b.className)return;if(b.dataset.x){yes();b.className='good';if(++found<n)return $('#fb').innerHTML='<p class="say good">Yes, that is wrong. Find one more.</p>';hush();pts+=miss?miss<3?.6:.2:1;$('#fb').innerHTML='';add(`<p class="say good">Correct. The recording says: ${fix}.</p><p>“${t}”</p><button class="big">${i+1<R.length?'Next one':'Finish'}</button>`,()=>++i<R.length?round():finish(pts/R.length))}
  else{nope();miss++;b.className='bad';setTimeout(()=>b.className='',900);$('#fb').innerHTML='<p class="say bad">That part is correct. Listen again.</p>'}})};round()},

case(g){let i=0,miss=0;const N=g.steps.length;show(`<div class="panel"><h2>${g.name}</h2><p>${g.intro}</p><p class="say" id="q" aria-live="polite"></p></div>${g.docs.map(([t,l],d)=>`<div class="doc"><h3>${t}</h3>${l.map((x,k)=>`<button data-k="${d}-${k}">${x}</button>`).join('')}</div>`).join('')}`);
 $('#q').parentNode.style.cssText='position:sticky;top:64px;z-index:3;box-shadow:0 6px 14px #0002';const ask=()=>{step(i,N+1);$('#q').innerHTML=`<b>${g.steps[i][0]}</b>`};ask();
 $$('.doc button').forEach(b=>b.onclick=()=>{if(i>=N)return;if(b.dataset.k===g.steps[i][1]){yes();b.className='good';if(++i<N)return ask();step(N,N+1);$('#q').innerHTML='<b>One last question.</b>';const[q,o,a,w]=g.end;const d=add(`<h3>${q}</h3><div class="opts">${mix(o.map((x,k)=>`<button data-k="${k}">${x}</button>`)).join('')}</div>`);$$('.opts button',d).forEach(z=>z.onclick=()=>{if($('.opts .good',d))return;if(+z.dataset.k===a){yes();z.className='good';add(`<p class="say good">${w}</p><button class="big">Finish</button>`,()=>finish(Math.max(.3,1-miss*.12)))}else{nope();miss++;z.className='bad'}})}
  else{nope();miss++;if(b.className!=='good'){b.className='bad';setTimeout(()=>b.className==='bad'&&(b.className=''),900)}}})},

free(g){let i=0,got=0,all=0;show(`<div class="scene"><img src="${g.img}" alt=""><p class="sub" id="sb" aria-live="polite"></p></div><div class="panel"><p class="hint">${g.line}</p><button class="big alt" id="rp">${ico('sound')}Hear the question</button></div><div class="panel" id="tp"></div>`);const round=()=>{step(i,g.turns.length);const[v,goals,model]=g.turns[i];$('#sb').textContent=v;$('#rp').hidden=false;$('#rp').onclick=()=>speak(v);if(i)speak(v);
 $('#tp').innerHTML=`<p class="hint">Answer in your own words. Your answer needs to do two things:</p><div class="chk">${goals.map(([t],k)=>`<button data-k="${k}">${t}</button>`).join('')}</div><button class="big mic" id="mc">${ico('speaking')}Speak</button><div id="fb" aria-live="polite"></div><button class="quiet" id="ok">I have answered. Continue</button>`;
 const manual=!SR;let said='';if(manual)$('#fb').innerHTML='<p class="say">This browser can’t check your voice. Say your answer out loud, then tap each thing that you did.</p>';
 $$('.chk button').forEach(b=>b.onclick=()=>b.classList.toggle('on'));
 $('#mc').hidden=manual;$('#mc').onclick=e=>hear(e.currentTarget,(t,msg)=>{if(!t)return $('#fb').innerHTML=`<p class="say bad">${msg} You can also tap each thing that you did.</p>`;said+=' '+t;goals.forEach(([,r],k)=>r.test(said.replace(/’/g,"'"))&&$(`.chk [data-k="${k}"]`).classList.add('on'));const n=$$('.chk .on').length;n===goals.length?yes():0;$('#fb').innerHTML=`<p class="say ${n===goals.length?'good':''}">I heard: “${esc(said.trim())}”. ${n===goals.length?'You did both.':'Speak again to add the missing part.'}</p>`});
 $('#ok').onclick=()=>{const n=$$('.chk .on').length,real=AUDIO[model];got+=n;all+=goals.length;hush();stopRec();$('#rp').hidden=true;$('#tp').innerHTML=`<p class="say ${n==2?'good':n?'':'bad'}">${n==2?'A complete answer.':n?'Good. Add the second part next time.':'Try to do both things next time.'}</p><p>${real?'The real answer in the recording':'One good answer'}: <b>“${model}”</b></p>${real?`<button class="quiet" id="ls">Listen to it</button>`:''}<button class="big">Continue</button>`;if(real)$('#ls').onclick=()=>speak(model);$('#tp .big').onclick=()=>++i<g.turns.length?round():finish(got/all)}};round()},

report(g){const dk='rss-draft2-'+L.n;let d='';try{d=localStorage.getItem(dk)||''}catch{}
 show(`${g.img?`<div class="scene"><img src="${g.img}" alt=""></div>`:''}<div class="panel"><p>${g.intro}</p><textarea id="tx" aria-label="Your text" placeholder="${g.ph}">${esc(d)}</textarea><div class="chk" id="ck">${g.checks.map(c=>`<div>${c[0]}</div>`).join('')}</div><button class="big" id="ok">I have finished</button></div>`);
 const chk=()=>{const t=$('#tx').value.replace(/’/g,"'"),r=g.checks.map(([,c])=>typeof c==='function'?c(t):c.test(t));$$('#ck div').forEach((e,k)=>e.className=r[k]?'on':'');const n=r.filter(Boolean).length;$('#gs').textContent=`${n} of ${r.length}`;$('#ok').disabled=words(t)<10;return n/r.length};chk();
 $('#tx').oninput=()=>{chk();try{localStorage.setItem(dk,$('#tx').value)}catch{}};
 $('#ok').onclick=()=>{const p=chk(),mine=$('#tx').value;show(`<div class="panel"><h2>Compare</h2><h3>Your text</h3><p class="say" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(mine)}</p><h3>One good answer</h3><p class="say good" style="white-space:pre-wrap">${g.model}</p><p class="hint">The checklist looks for key words only. Ask your trainer to check the grammar.</p><button class="big" id="fn">Finish</button><button class="quiet" id="bk">Change my text</button></div>`);$('#fn').onclick=()=>finish(p);$('#bk').onclick=play}}
};
$('#bk0').onclick=()=>go('level-'+L.n);
$$('.emb').forEach(e=>e.innerHTML=EMB);
addEventListener('hashchange',route);addEventListener('pagehide',()=>{hush();stopRec()});route();
}
