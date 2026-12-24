(()=>{
const $=s=>document.querySelector(s);
const el=(tag,attrs={},...kids)=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(v!==false&&v!=null)n.setAttribute(k,v)}n.append(...kids.flat().filter(x=>x!=null&&x!==false));return n};
let day=(new Date().getDay()+6)%7, tab='menu';
// stato: un record per giorno della settimana, più le ricette salvate
let S={days:{},saved:[]};
try{const l=JSON.parse(localStorage.getItem('menu-v1'));if(l)S=l}catch(e){}
const D=()=>{const d=S.days[day]||(S.days[day]={});d.pick||={};d.move||={};d.vari||={};d.legPasta||=false;return d};
const results={},busy={},errs={};

/* salvataggio condiviso tra telefono e PC */
let ref=null,timer=null,dirty=false;
function save(){try{localStorage.setItem('menu-v1',JSON.stringify(S))}catch(e){}dirty=true;clearTimeout(timer);timer=setTimeout(push,700)}
async function push(){if(!ref)return;try{dirty=false;await ref.set({json:JSON.stringify(S)});$('#sync').textContent='Salvato'}catch(e){dirty=true;$('#sync').textContent='Salvato solo su questo dispositivo'}}
async function connect(){
 if(!window.claude?.use)return;
 const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
 if(!db||!user){$('#sync').textContent='Salvato solo su questo dispositivo';return}
 try{const r=db.doc('data/users/'+await user.id()+'/menu/state');
  r.onSnapshot(s=>{ref=r;if(s.exists&&!dirty){try{S=JSON.parse(s.data().json);render()}catch(e){}}else if(dirty)push()},()=>{$('#sync').textContent='Sincronizzazione non riuscita'});
 }catch(e){$('#sync').textContent='Salvato solo su questo dispositivo'}
}

/* composizione */
const key=(m,it)=>m.id+'.'+it.id;
const picked=(m,it)=>{const p=D().pick[key(m,it)];return p&&p.length&&p.every(x=>it.opts.includes(x))?p:[it.opts[0]]};
const num=n=>(Math.round(n*100)/100).toString().replace('.',',');
function label(id,share){const[n,q,u]=F[id];const v=q*share;return{q:num(v)+' '+(v===1?u.replace(/uova/,'uovo').replace(/scatolette/,'scatoletta').replace(/biscotti/,'biscotto').replace(/cucchiai$/,'cucchiaio'):u),n}}
const legDay=m=>m.id==='cena'&&m.items.some(i=>i.opts.includes('legSecchi'));
// righe del giorno dopo scelte e spostamenti
function lines(){
 const meals=DAYS[day][1],out=[];
 for(const m of meals){
  const swap=legDay(m)&&D().legPasta;
  for(const it of m.items){
   if(swap&&(it.id==='primo'||it.id==='sec')){if(it.id==='primo')out.push({m,it:{id:'legp',cat:'Piatto unico',opts:['pastaLeg']},k:m.id+'.legp',ids:['pastaLeg']});continue}
   out.push({m,it,k:key(m,it),ids:picked(m,it)});
  }
 }
 for(const l of out){const to=D().move[l.k];l.at=meals.some(m=>m.id===to)?to:l.m.id}
 return out;
}
function totals(ls){const t=[0,0,0,0];for(const l of ls)for(const id of l.ids)for(let i=0;i<4;i++)t[i]+=F[id][3+i]/l.ids.length;return t.map(Math.round)}
const variKind=(l)=>l.ids.some(i=>i.startsWith('leg'))?'leg':VARIETA[l.it.id]?l.it.id:null;
function text(l){const v=D().vari[l.k];return l.ids.map(id=>{const x=label(id,1/l.ids.length);return x.q+' di '+x.n}).join(' + ')+(v?' ('+v+')':'')}

function toggle(l,id){
 let p=l.ids.slice();
 if(p.includes(id)){if(p.length>1)p=p.filter(x=>x!==id)}else if(D().mix?.[l.k])p=[...p,id].slice(-4);else p=[id];
 D().pick[l.k]=p;save();render();
}
function itemView(l){
 const d=D(),mix=!!d.mix?.[l.k],kind=variKind(l),kid='v-'+l.k;
 const meals=DAYS[day][1];
 return el('div',{class:'item'},
  el('div',{class:'cat'},l.it.cat+(l.at!==l.m.id?' (spostato da: '+l.m.name.toLowerCase()+')':'')),
  l.it.opts.length>1?el('div',{class:'chips',role:'group','aria-label':l.it.cat},l.it.opts.map(id=>el('button',{id:'c-'+l.k+'-'+id,class:l.ids.includes(id)?'on':'','aria-pressed':String(l.ids.includes(id)),onclick:()=>toggle(l,id)},F[id][0]))):null,
  el('div',{class:'qty'},text(l)),
  el('div',{class:'tools'},
   l.it.opts.length>1?el('label',{},el('input',{type:'checkbox',id:'mx-'+l.k,checked:mix&&'',onchange:e=>{d.mix||={};d.mix[l.k]=e.target.checked;if(!e.target.checked)d.pick[l.k]=[l.ids[0]];save();render()}}),' Dividi in parti uguali'):null,
   kind?[el('input',{id:kid,list:'dl-'+kind,placeholder:'quale? (facoltativo)',value:d.vari[l.k]||'','aria-label':'Varietà per '+l.it.cat,onchange:e=>{d.vari[l.k]=e.target.value.trim();save();render()}})]:null,
   el('label',{},'Sposta a ',el('select',{id:'mv-'+l.k,onchange:e=>{d.move[l.k]=e.target.value;save();render()}},meals.map(m=>el('option',{value:m.id,selected:m.id===l.at&&''},m.name))))
  ));
}

/* ricette */
const rkey=m=>day+'.'+m.id;
let sample=null,canSearch=false;
async function initSample(){if(!window.claude?.use)return;sample=await claude.use('sample');if(sample){try{canSearch=!!(await sample.limits()).webSearch}catch(e){}}render()}
function dishList(m,ls){return ls.filter(l=>l.at===m.id).map(text)}
async function find(m){
 const k=rkey(m),list=dishList(m,lines());
 if(busy[k]||!list.length)return;
 busy[k]=true;errs[k]='';render();
 const wish=($('#w-'+m.id)?.value||'').trim();
 const prompt=`Cerca sul web ricette italiane per un pasto (${m.name.toLowerCase()}) composto ESATTAMENTE da questi ingredienti, pesati a crudo:
- ${list.join('\n- ')}
Regole tassative: non cambiare le quantità; non aggiungere ingredienti che apportano calorie (niente altro olio, burro, formaggio, panna, vino, zucchero, farina, pane); liberi solo salsa di pomodoro, aglio, cipolla, spezie, erbe, sale, acqua; vietati fritture, prefritti, insaccati, merendine, succhi di frutta e bevande zuccherate. Se gli ingredienti non stanno bene in un piatto solo, proponi più portate.
${wish?'Desiderio di chi cucina (rispettalo solo se non viola le regole): '+wish:''}
Rispondi SOLO con un array JSON di 3 elementi: [{"titolo":"","minuti":0,"ingredienti":["quantità e nome"],"passaggi":["..."],"url":"pagina web consultata a cui ti sei ispirato, oppure stringa vuota"}]`;
 try{
  const r=await sample(prompt,canSearch?{webSearch:true,cache:false}:{cache:false});
  const t=r.text,a=JSON.parse(t.slice(t.indexOf('['),t.lastIndexOf(']')+1));
  results[k]={list,recipes:a.slice(0,3),sources:(r.sources||[]).slice(0,8),web:canSearch};
 }catch(e){errs[k]=e?.code==='rate_limited'?'Troppe richieste ravvicinate. Riprova tra qualche minuto.':e?.code==='not_granted'?'Per cercare serve il tuo consenso quando la pagina lo chiede.':'La ricerca non è riuscita. Premi di nuovo «Cerca ricette» o usa il link qui sopra.'}
 busy[k]=false;render();
}
const link=(u,t)=>/^https:\/\//.test(u||'')?el('a',{href:u,target:'_blank',rel:'noopener'},t):null;
function recipeView(r,list,onSave,saveLabel){
 return el('article',{class:'rec'},
  el('h3',{},String(r.titolo||'Ricetta')),
  el('div',{class:'small mut'},r.minuti?r.minuti+' minuti':''),
  el('div',{class:'small'},el('b',{},'Dosi del piano: '),list.join('; ')),
  el('details',{},el('summary',{},'Ingredienti e preparazione'),
   el('ul',{},[].concat(r.ingredienti||[]).map(x=>el('li',{},String(x)))),
   el('ol',{},[].concat(r.passaggi||[]).map(x=>el('li',{},String(x))))),
  el('div',{class:'row small',style:'margin-top:6px'},link(r.url,'Apri la fonte'),el('button',{onclick:onSave},saveLabel)));
}
function searchBlock(m,ls){
 const k=rkey(m),list=dishList(m,ls),res=results[k];
 const q=ls.filter(l=>l.at===m.id&&!['cond','grana','miele'].includes(l.it.id)).map(l=>D().vari[l.k]||F[l.ids[0]][0].split(' (')[0]).join(' ');
 const stale=res&&res.list.join()!==list.join();
 return el('div',{class:'item'},
  el('div',{class:'row'},
   sample?el('input',{id:'w-'+m.id,placeholder:'voglia di… (facoltativo)','aria-label':'Preferenza per la ricetta'}):null,
   sample?el('button',{class:'on',disabled:busy[k]&&'',onclick:()=>find(m)},busy[k]?'Sto cercando, può volerci un minuto…':'Cerca ricette'):null,
   link('https://www.google.com/search?q='+encodeURIComponent('ricetta '+q),'Cerca su Google')),
  errs[k]?el('div',{class:'note'},errs[k]):null,
  stale?el('div',{class:'note'},'Hai cambiato la composizione: cerca di nuovo per avere ricette con le dosi attuali.'):null,
  res?[el('div',{class:'small mut'},(res.web?'Proposte di Claude dopo una ricerca online.':'La ricerca online non è disponibile qui: proposte di Claude senza fonti.')+' Controlla che non siano stati aggiunti ingredienti fuori piano.'),
   res.recipes.map(r=>recipeView(r,res.list,e=>{S.saved.unshift({r,list:res.list,meal:m.name});S.saved=S.saved.slice(0,60);save();e.target.textContent='Salvata';e.target.disabled=true},'Salva')),
   res.sources.length?el('details',{class:'small'},el('summary',{},'Pagine trovate'),el('ul',{},res.sources.map(s=>el('li',{},link(s.url,s.title||s.url))))):null]:null);
}

/* viste */
function summary(ls){
 const t=totals(ls),d=D(),meals=DAYS[day][1];
 const oil=ls.filter(l=>l.it.id==='cond').reduce((a,l)=>a+2,0);
 return el('aside',{class:'side stack'},el('div',{class:'card'},
  el('h2',{},FULL[day]),
  el('div',{class:'big'},'≈ '+t[0]+' kcal'),
  el('div',{class:'macro'},['Proteine','Carboidrati','Grassi'].map((n,i)=>el('div',{},el('b',{},t[i+1]+' g'),el('span',{class:'small mut'},n)))),
  el('p',{class:'small mut'},'Stima indicativa: il piano non riporta questi valori.'),
  el('div',{class:'small'},'Condimenti del giorno: '+oil+' cucchiai di olio (o sostituzioni).'),
  el('div',{class:'small'},'Acqua tra i pasti: 2,5–3 litri.'),
  el('div',{class:'row',style:'margin-top:10px'},
   el('button',{onclick:e=>{const s=FULL[day]+'\n'+meals.map(m=>m.time+' '+m.name+'\n'+dishList(m,ls).map(x=>'- '+x).join('\n')).join('\n');navigator.clipboard.writeText(s).then(()=>e.target.textContent='Copiato',()=>e.target.textContent='Copia non riuscita')}},'Copia il menu'),
   el('button',{onclick:()=>{delete S.days[day];save();render()}},'Ripristina il giorno'))));
}
function menuView(){
 const ls=lines();
 return el('div',{class:'grid'},summary(ls),el('div',{class:'stack'},
  DAYS[day][1].map(m=>el('section',{class:'card'},
   el('h2',{},el('span',{class:'time'},m.time),m.name),
   legDay(m)?el('label',{class:'tools',style:'margin-top:8px'},el('input',{type:'checkbox',id:'leg',checked:D().legPasta&&'',onchange:e=>{D().legPasta=e.target.checked;save();render()}}),' Pasta di legumi (125 g) al posto di primo e secondo'):null,
   ls.filter(l=>l.at===m.id).map(itemView),
   m.note?el('div',{class:'note'},m.note):null,
   searchBlock(m,ls)))));
}
function savedView(){
 return el('div',{class:'stack',style:'margin-top:16px'},S.saved.length?S.saved.map((x,i)=>el('div',{},el('div',{class:'small mut'},x.meal),recipeView(x.r,x.list,()=>{S.saved.splice(i,1);save();render()},'Elimina'))):el('div',{class:'card'},'Non hai ancora salvato ricette. Nel menu premi «Cerca ricette» e poi «Salva».'));
}
function balanceView(){
 const keep=day,rows=[];
 for(let i=0;i<7;i++){day=i;rows.push([FULL[i],totals(lines())])}
 day=keep;
 const avg=[0,1,2,3].map(i=>Math.round(rows.reduce((a,r)=>a+r[1][i],0)/7));
 const tr=(n,t)=>el('tr',{},el('td',{},n),t.map(v=>el('td',{},String(v))));
 const vit=[['Vitamina C, folati, potassio','frutta fresca (3 porzioni al giorno nei giorni feriali e nel fine settimana), verdure ad almeno 200 g a pranzo e a cena'],['Vitamine A e K','spinaci, broccoli, cavoletti e altre verdure verdi'],['Vitamine del gruppo B','cereali integrali, legumi, carne, uova'],['Vitamina B12','carne, pesce, uova, latticini'],['Vitamina E e grassi insaturi','olio extravergine, frutta secca'],['Calcio','yogurt, grana, formaggi della domenica'],['Ferro e zinco','carne, legumi, frutta secca'],['Omega 3 e iodio','pesce, due cene a settimana (martedì e giovedì)']];
 return el('div',{class:'stack',style:'margin-top:16px'},
  el('section',{class:'card'},el('h2',{},'Settimana con le tue scelte'),el('p',{class:'small mut'},'Stime da valori medi degli alimenti. Frutta, verdura e marche diverse cambiano i numeri. Il nutrizionista non ha indicato obiettivi numerici.'),
   el('div',{class:'tbl'},el('table',{},el('tr',{},['Giorno','kcal','Prot. g','Carb. g','Grassi g'].map(h=>el('th',{},h))),rows.map(r=>tr(...r)),tr('Media',avg)))),
  el('section',{class:'card'},el('h2',{},'Vitamine e minerali: da dove arrivano'),el('div',{class:'tbl'},el('table',{},vit.map(v=>el('tr',{},el('td',{class:'wrapc'},el('b',{},v[0])),el('td',{class:'wrapc'},v[1])))))),
  el('section',{class:'card'},el('h2',{},'Regole del nutrizionista'),el('ul',{},['Quello che c\'è nella giornata si può spostare a piacere, purché venga consumato tutto.','Le fonti dello stesso pasto si possono dividere (es. 75 g di pasta e 300 g di patate), senza cambiare il totale.','4 cucchiai di olio al giorno o sostituzioni.','Liberi salsa di pomodoro, aglio, cipolla e spezie.','Pesi sempre a crudo.','Spuntini facili da trasportare, anche negli eventi sportivi.','Pesce due volte a settimana invece di tre, con una carne bianca in più.','Da evitare: insaccati, prefritti, frittura, merendine, fast food, succhi di frutta, bevande zuccherate.','Acqua tra i pasti: 2,5–3 litri.'].map(x=>el('li',{},x)))));
}
function render(){
 const focus=document.activeElement?.id,y=scrollY;
 $('#days').replaceChildren(...DAYS.map((d,i)=>el('button',{id:'d'+i,class:i===day?'on':'','aria-pressed':String(i===day),onclick:()=>{day=i;tab='menu';render()}},d[0])));
 $('#tabs').replaceChildren(...[['menu','Menu'],['saved','Ricette salvate'],['bal','Equilibrio']].map(([k,n])=>el('button',{id:'t'+k,class:tab===k?'on':'','aria-pressed':String(tab===k),onclick:()=>{tab=k;render()}},n)));
 const wishes=[...document.querySelectorAll('[id^="w-"]')].map(e=>[e.id,e.value]);
 $('#main').replaceChildren(tab==='menu'?menuView():tab==='saved'?savedView():balanceView(),
  ...Object.entries(VARIETA).map(([k,v])=>el('datalist',{id:'dl-'+k},v.map(x=>el('option',{value:x})))));
 for(const[id,v]of wishes){const e=document.getElementById(id);if(e)e.value=v}
 if(focus)document.getElementById(focus)?.focus({preventScroll:true});
 scrollTo(0,y);
}
render();connect();initSample();
})();
