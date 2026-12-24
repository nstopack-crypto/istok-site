const repo='nstopack-crypto/istok-site';
async function jsonAsset(url,ms,fresh=false){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms)
 try{
  const r=await fetch(url,{signal:controller.signal,credentials:'omit',cache:fresh?'no-store':'default',referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error('network')
  return await r.json()
 }finally{clearTimeout(timer)}
}
const reserved=u=>u.status==='RESERVED';
const badge=u=>reserved(u)?'<span class="hold">Бронь</span>':'';
const action=u=>reserved(u)?'Уточнить статус':'Забронировать';
const freePrice=group=>{
 const open=group.filter(u=>!reserved(u));
 return open.length?money(Math.min(...open.map(x=>x.price))):group.length?'Все в брони':'—'
}
const availableImages=new Map()
function preview(src){
 const id=manifest[src]?.[0]
 return availableImages.get(src)?.url||(id&&previews[id]?'data:image/webp;base64,'+previews[id]:'')
}
const low=navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||'');
const economical=!!low,packets=new Map();
async function loadPacket(path){
 if(!packets.has(path)){
  const request=new Promise((resolve,reject)=>{
   let done=false,errors=0
   function take(url){
    jsonAsset(url+path,5200).then(batch=>{
     if(!batch||typeof batch!=='object'||!Object.keys(batch).length)throw Error('image')
     done=true;resolve(batch)
    }).catch(()=>{if(++errors===2)reject(Error('image'))})
   }
   take('https://raw.githubusercontent.com/'+repo+'/flats-images/')
   setTimeout(()=>{if(!done)take('https://cdn.jsdelivr.net/gh/'+repo+'@flats-images/')},1000)
  })
   .catch(()=>{packets.delete(path);return {}})
  packets.set(path,request)
 }
 return packets.get(path)
}
function putImage(el,url){
 if(el.localName==='image')el.setAttribute('href',url)
 else el.src=url
}
function paint(el){
 const src=el.dataset.source,thumb='thumb' in el.dataset
 const entry=manifest[src]
 if(!entry){if(src.startsWith('https://rascvet.allio.agency/img/'))putImage(el,src);return}
 const [id,mini,hd]=entry
 let quality=0
 const put=(url,level)=>{
  if(el.isConnected&&level>quality&&src===el.dataset.source){quality=level;putImage(el,url)}
 }
 const fast=preview(src)
 if(fast)put(fast,availableImages.get(src)?.quality||1)
 const original=()=>{
  if(quality>1||!el.isConnected||!src.startsWith('https://rascvet.allio.agency/img/'))return
  if(el.dataset.originalRequested)return
  el.dataset.originalRequested="1"
  const image=new Image()
  image.onload=()=>put(src,1.5)
  image.src=src
 }
 const use=(path,level)=>loadPacket(path).then(batch=>{
  const code=batch[id]
  if(typeof code==='string'&&code.startsWith('UklGR')){
   const url='data:image/webp;base64,'+code
   if((availableImages.get(src)?.quality||0)<level){
    availableImages.set(src,{url,quality:level})
    if(bookingNumber&&current?.n===bookingNumber&&current.plan===src)postBooking('preview',{n:bookingNumber,url})
   }
   put(url,level)
  }else if((!thumb&&level===3)||(thumb&&level===2&&!quality))original()
 })
 if(id==='overview'){put(overview,1);if(!low)use(hd,3);return}
 if(mini)use(mini,2)
 if(!thumb)use(hd,3)
 if(!thumb&&src.startsWith('https://'))setTimeout(original,2200)
}
function warmUp(src){if(!economical&&manifest[src])loadPacket(manifest[src][2])}
const seenNode=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{
 for(const item of entries)if(item.isIntersecting){
  seenNode.unobserve(item.target);paint(item.target)
 }
},{rootMargin:'480px 0px'}):null
function showDrawings(scope){
 if(scope!==dlg)seenNode?.disconnect()
 const drawings=Array.from(scope.querySelectorAll('[data-source]'))
 drawings.forEach((el,i)=>{
  if(i>=6&&'thumb' in el.dataset&&seenNode)seenNode.observe(el)
  else paint(el)
 })
}
function getPreviews(kind){
 if(low||!units.length)return
 if(kind!=='f')return
 const here=units.filter(u=>u.p===section&&u.f===floor)
 if(!here.length)return
 const urls=[floorSource(here[0]),...here.map(u=>u.plan)]
 for(const url of urls)if(manifest[url]?.[1])loadPacket(manifest[url][1])
}


const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q)),root=$('#root'),dlg=$('#detail');
const fmt=x=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:2}),money=n=>fmt(n)+' ₽',sq=n=>fmt(n)+' м²',million=n=>fmt(n/1e6),icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const variants=['1к','2е','2к','3е','3к'],sections=[1,2,3,4,5,6,7],floors=[2,3,4,5,6,7,8],names={'1к':'1-комнатная','2е':'Евродвушка','2к':'2-комнатная','3е':'Евротрёшка','3к':'3-комнатная'};
const count=n=>n+' '+(n%100>=11&&n%100<=14?'квартир':n%10===1?'квартира':[2,3,4].includes(n%10)?'квартиры':'квартир');
let units=[],updatedAt=0,checkedAt=0,loading=false,expired=true;
let mode='map',section=0,floor=0,sort='price',filtersOpen=false,current=null,view='plan',saved=new Set();
try{saved=new Set(JSON.parse(localStorage.getItem('diez-selection')||'[]').filter(Number.isInteger))}catch{}
const reset=()=>({type:[],f:[],p:[],view:'',cost1:'',cost2:'',area1:'',area2:''});
let filter=reset();
const num=s=>Number(s.replace(',','.')),within=(v,start,end)=>(!start||v>=num(start))&&(!end||v<=num(end));
function filtered(){
 return units.filter(u=>['type','p','f'].every(k=>!filter[k].length||filter[k].includes(u[k]))&&(!filter.view||u.view===filter.view)&&within(u.price/1e6,filter.cost1,filter.cost2)&&within(u.area,filter.area1,filter.area2))
}
const hasFilter=()=>Object.values(filter).some(x=>x.length);
const sectionPins=[[204,127],[341,127],[474,127],[609,125],[610,278],[610,428],[610,577]];
const paths=['M136 72H272V182H136Z','M272 72H408V182H272Z','M408 72H544V182H408Z','M544 72H667V202H557V182H544Z','M557 202H667V352H557Z','M557 352H667V501H557Z','M557 501H667V647H557Z'];
const positions=[[[76,25],[68,70],[33,70],[24,25]],[[20,29],[64,21],[66,53],[66,71],[52,89]],[[26,17],[64,35],[64,65],[26,83]],[[29,14],[69,24],[69,56],[28,62]]];
const position=u=>positions[u.p<=3?0:u.p===4?1:u.p<7?2:3][u.n-[1,29,57,85,120,148,176][u.p-1]-(u.f-2)*(u.p===4?5:4)];
function house(all){
 const groups=sections.map(p=>all.filter(u=>u.p===p));
 const props=i=>`class="zone${groups[i].length?'':' empty'}" data-act="section" data-v="${i+1}" data-sync="s${i}"`;
 const locations=sectionPins.map(([x,y],i)=>`<button aria-label="Секция ${i+1}, ${count(groups[i].length)}" class="pin" data-act="section" data-v="${i+1}" data-sync="s${i}" ${groups[i].length?'':'disabled'} style="left:${100*x/760}%;top:${100*y/710}%">${i+1}</button>`).join('');
 root.innerHTML=`<div class="pair">
 <div class="visual house"><img data-source="house.webp" alt="Вид сверху на жилой комплекс ДИЕЗ"><svg viewBox="0 0 760 710" aria-hidden="true">${paths.map((d,i)=>`<path d="${d}" ${props(i)}/>`).join('')}</svg>
 <span class="street top">ул. Добролюбова</span><span class="street right">ул. Красносельская</span>${locations}</div>
 <div class="side"><div class="intro"><h1>Выберите секцию</h1><p class="sub line" style="flex-wrap:wrap"><span>${count(all.length)}${hasFilter()?' по фильтрам':''}</span>${hasFilter()?'<button class="clear" data-act="reset">Сбросить фильтры</button>':''}</p></div>
 <div class="rows"><div class="headrow"><span>Секция</span><span>Квартир</span><span>Цена от</span></div>${groups.map((group,i)=>`<button class="row sectionrow" data-act="section" data-v="${i+1}" data-sync="s${i}" ${group.length?'':'disabled'}><b>Секция ${i+1}</b><span>${group.length}</span><b>${freePrice(group)}</b></button>`).join('')}</div></div></div>`;
}
const floorSource=u=>u.floorPlan;
function drawFloor(p,f,list,only){
 return `<div class="floorbox"><div class="surface" style="--ratio:${[0,.927,.917,.917,.8904,1.1587,1.1496,.976][p]}"><img data-source="${list[0].floorPlan}" alt="Секция ${p}, этаж ${f}">${list.map(u=>{
 const [x,y]=position(u);return `<button class="place ${reserved(u)?'held':''} ${only?'picked':''}" ${only?'tabindex="-1" aria-hidden="true" style="pointer-events:none;left:'+x+'%;top:'+y+'%"':`style="left:${x}%;top:${y}%" data-act="detail" data-v="${u.n}" data-sync="u${u.n}" aria-label="Квартира № ${u.n}, ${sq(u.area)}${reserved(u)?', бронь':''}"`}>№${u.n}</button>`}).join('')}</div></div>`
}
function floorPage(all){
 let here=all.filter(u=>u.p===section);
 if(!here.length){section=0;house(all);return}
 if(!here.some(u=>u.f===floor))floor=Math.min(...here.map(u=>u.f));
 let list=here.filter(u=>u.f===floor);
 root.innerHTML=`<div class="pair"><div class="visual planview">${drawFloor(section,floor,list)}</div><div class="side">
 <div class="intro"><div class="crumb"><button class="button" data-act="back">${icon('map')} Все секции</button>${hasFilter()?'<button class="clear" data-act="reset">Сбросить фильтры</button>':''}</div>
 <h1>Секция ${section}</h1><p class="sub">Выберите этаж</p><div class="floors">${floors.map(f=>`<button data-act="floor" data-v="${f}" class="${f===floor?'active':''}" aria-pressed="${floor===f}" aria-label="Этаж ${f}" ${here.some(u=>u.f===f)?'':'disabled'}>${f}</button>`).join('')}</div></div>
 <div><div class="line" style="margin-bottom:18px"><h3>${floor} этаж</h3><span class="muted">${count(list.length)}</span></div>
 ${list.map(u=>`<button class="row flatrow" data-act="detail" data-v="${u.n}" data-sync="u${u.n}"><b>№ ${u.n} <span class="tag">${u.type}</span></b><span class="row-size">${sq(u.area)}${badge(u)}</span><b>${money(u.price)}</b></button>`).join('')}
 <p class="small" style="margin-top:20px"><span class="map-key">Свободна</span><span class="map-key held-key">Бронь</span></p></div>
 </div></div>`;
}
function chipBlock(key,label,values){
 return `<fieldset><legend>${label}</legend><div class="chips ${values.length>5?'many':''}">${values.map(v=>`<button data-act="toggle" data-key="${key}" data-v="${v}" class="${filter[key].includes(v)?'active':''}" aria-pressed="${filter[key].includes(v)}">${v}</button>`).join('')}</div></fieldset>`
}
function range(k,label,bounds){
 return `<fieldset><legend>${label}</legend><div class="range">${['от','до'].map((s,i)=>`<label>${s}<input inputmode="decimal" maxlength="7" aria-label="${label} ${s}" data-key="${k+(i+1)}" value="${filter[k+(i+1)]}" placeholder="${bounds[i]}"></label>`).join('')}</div></fieldset>`
}
function bounds(getter){
 if(!units.length)return ['','']
 const values=units.map(getter);
 return [Math.min(...values),Math.max(...values)].map(n=>n.toLocaleString('ru-RU',{maximumFractionDigits:6}))
}
function filters(){
 return `<aside class="filters ${filtersOpen?'open':''}"><div class="line"><h3>Фильтры</h3><button class="clear" data-act="reset">Сбросить</button></div>
 ${chipBlock('type','Тип квартиры',variants)}
 ${range('cost','Цена, млн ₽',bounds(u=>u.price/1e6))}
 ${range('area','Площадь, м²',bounds(u=>u.area))}
 ${chipBlock('f','Этаж',floors)}${chipBlock('p','Секция',sections)}
 <label>Вид из окон<select id="views">${['','Во двор','На улицу','Во двор и на улицу'].map(v=>`<option value="${v}" ${v===filter.view?'selected':''}>${v||'Любой'}</option>`).join('')}</select></label>
 <button class="button dark done" data-act="filters">Показать</button></aside>`;
}
const like=n=>`<button data-act="fav" data-v="${n}" class="round ${saved.has(n)?'liked':''}" aria-pressed="${saved.has(n)}" aria-label="${saved.has(n)?'Убрать из избранного':'В избранное'} № ${n}">${icon('heart')}</button>`;
function card(u){
 return `<article class="card"><button class="cover" data-act="detail" data-v="${u.n}">
 <h3>${u.type} · ${sq(u.area)}</h3><span class="small">№ ${u.n} · Секция ${u.p} · ${u.f} этаж</span>
 ${badge(u)}<img data-thumb data-source="${u.plan}" alt="Планировка № ${u.n}" loading="lazy"><strong>${money(u.price)}</strong>
 <span class="small">${money(Math.round(u.price/u.area))}/м²</span></button>${like(u.n)}</article>`
}
function results(){
 const fav=mode==='favs',list=fav?units.filter(u=>saved.has(u.n)):filtered();
 list.sort((a,b)=>({price:a.price-b.price,top:b.price-a.price,area:a.area-b.area,large:b.area-a.area,floor:a.f-b.f}[sort])||a.n-b.n);
 $('#results').innerHTML=`<div class="tools"><h3 aria-live="polite">${count(list.length)}</h3><select class="sort" aria-label="Сортировка" id="sort">${Object.entries({price:'Сначала дешевле',top:'Сначала дороже',area:'По возрастанию площади',large:'По убыванию площади',floor:'По этажу'}).map(([v,t])=>`<option value="${v}" ${v===sort?'selected':''}>${t}</option>`).join('')}</select></div>
 ${list.length?`<div class="grid">${list.map(card).join('')}</div>`:`<div class="emptybox"><h3>${fav?'В избранном пока пусто':'Нет квартир с такими параметрами'}</h3><button class="button dark" data-act="${fav?'mode':'reset'}" data-v="list">${fav?'Выбрать квартиру':'Сбросить фильтры'}</button></div>`}`;
 getPreviews('p');showDrawings($('#results'));
 if($('.done'))$('.done').textContent='Показать '+list.length+' из '+units.length;
}
function listPage(){
 const fav=mode==='favs';
 root.innerHTML=`<div class="heading"><h1>${fav?'Избранное':'Выбор квартиры'}</h1>${fav?'':`<button data-act="filters" class="button mobilefilters ${hasFilter()?'active':''}">${icon('filter')}${filtersOpen?'Закрыть':'Фильтры'}</button>`}</div><div class="${fav?'':'listlayout'}">${fav?'':filters()}<section id="results"></section></div>`;
 results();
}
function render(){
 if(expired){$('#selection').hidden=true;return}
 $('#selection').hidden=false;
 $$('#selection [data-act="mode"]').forEach(el=>{el.classList.toggle('active',mode===el.dataset.v);el.setAttribute('aria-pressed',mode===el.dataset.v)});
 $('#saved b').textContent=saved.size;
 if(mode==='map'){section?floorPage(filtered()):house(filtered());if(section)getPreviews('f');showDrawings(root)}else listPage();
}
function details(u){
 current=u;
 dlg.setAttribute("aria-label","Карточка квартиры № "+u.n);
 const pic=view==='plan'?`<img data-source="${u.plan}" alt="Планировка квартиры № ${u.n}">`:drawFloor(u.p,u.f,[u],true);
 dlg.innerHTML=`<button class="round close" aria-label="Закрыть" data-act="close">${icon('cross')}</button><div class="dialog"><div class="drawing"><nav><button data-act="drawing" data-v="plan" class="${view==='plan'?'active':''}">Планировка</button><button data-act="drawing" data-v="floor" class="${view==='floor'?'active':''}">На этаже</button></nav>${pic}</div>
 <div class="info"><div><p class="muted" style="margin-bottom:9px">${names[u.type]} · ${sq(u.area)} ${badge(u)}</p><div class="line"><h2>Квартира № ${u.n}</h2>${like(u.n)}</div></div>
 <div><p class="money">${money(u.price)}</p><span class="small">${money(Math.round(u.price/u.area))}/м²</span></div>
 <div>${[['Секция',u.p],['Этаж',u.f+' из 8'],['Жилая площадь',sq(u.living)],['Кухня',sq(u.kitchen)],['Вид из окон',u.view]].map(([k,v])=>`<div class="line"><span class="muted">${k}</span><span>${v}</span></div>`).join('')}</div>
 <button class="button dark" data-act="book">${action(u)}</button></div></div>`;
 if(!dlg.open){dlg.showModal();dlg.scrollTop=0}
 showDrawings(dlg);
 if(view==='plan')warmUp(floorSource(u));
}
const siteHeader=$('#site-header'),menu=$('#menu');
const landing='https://xn----htbdbiel.xn--p1ai';
if(window.self!==window.top && new URLSearchParams(location.search).get('embed')==='1'){
 siteHeader.hidden=true;
}
function toggleMenu(open){
 siteHeader.classList.toggle('open',open);
 menu.setAttribute('aria-expanded',String(open));
 menu.setAttribute('aria-label',open?'Закрыть меню':'Меню');
 menu.innerHTML=icon(open?'cross':'dz-menu');
}
menu.addEventListener('click',()=>toggleMenu(!siteHeader.classList.contains('open')));
document.addEventListener('click',event=>{if(siteHeader.classList.contains('open')&&!menu.contains(event.target)&&!event.composedPath().includes(menu))toggleMenu(false)});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&siteHeader.classList.contains('open')){toggleMenu(false);menu.focus()}});
siteHeader.addEventListener('focusout',event=>{if(event.relatedTarget&&!siteHeader.contains(event.relatedTarget)&&siteHeader.classList.contains('open'))toggleMenu(false)});
matchMedia('(max-width:1120px)').addEventListener?.('change',()=>toggleMenu(false));
// The native Tilda form owns all contact fields. The picker sends only public unit data.
const hostOrigin=window.parent.location.origin;
const inFrame=window.parent!==window;
let bookingNumber=0,bookingTimer=0;
function postBooking(type,fields={}){
 if(inFrame)window.parent.postMessage({type:'diez:'+type,...fields},hostOrigin)
}
function endBooking(){
 dlg.classList.remove('inquiry-open');
 if(!bookingNumber)return;
 clearTimeout(bookingTimer);
 postBooking('close',{n:bookingNumber});
 bookingNumber=0;
}
function book(u){
 const path=landing+'/flats#book-'+u.n;
 if(!inFrame){location.assign(path);return}
 clearTimeout(bookingTimer);
 bookingNumber=u.n;
 const {n,p,f,area,price,plan,type}=u;
 postBooking('book',{unit:{n,p,f,area,price,plan,type,status:u.status,preview:preview(plan)}});
 bookingTimer=setTimeout(()=>{
   if(!dlg.open||current?.n!==u.n||bookingNumber!==u.n)return;
   endBooking();
   const formLink=document.createElement('a');
   formLink.className='button dark';formLink.href=path;formLink.target='_top';
   formLink.textContent='Открыть форму заявки';
   dlg.querySelector('[data-act="book"]')?.replaceWith(formLink);
   formLink.focus()
 },3500);
}
window.addEventListener('message',async event=>{
 if(!inFrame||event.source!==window.parent||event.origin!==hostOrigin)return;
 const {type,n}=event.data||{};
 if(type==='diez:request'&&Number.isInteger(n)&&n>0&&n<=203&&!dlg.open){
   await sync();
   if(expired||dlg.open)return;
   const unit=units.find(u=>u.n===n);
   if(!unit){warn('Квартира № '+n+' больше не в продаже. Выберите другой вариант.');return}
   view='plan';details(unit);book(unit);return
 }
 if(!bookingNumber||bookingNumber!==n)return;
 if(type==='diez:opened'||type==='diez:closed'){
   clearTimeout(bookingTimer);
   dlg.classList.toggle('inquiry-open',type==='diez:opened')
 }
 if(type==='diez:closed'){
   bookingNumber=0;
   if(dlg.open)dlg.querySelector('[data-act="book"]')?.focus({preventScroll:true})
 }
});
dlg.addEventListener('close',()=>{if(!dlg.open){endBooking();dlg.replaceChildren();current=null}});
document.addEventListener('click',async e=>{
 if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();return}
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
 let {act,v,key}=el.dataset,n=Number(v);
 if(act==='reload'){sync();return}
 if(expired||expiredByTime()){if(!expired){unavailable();sync()}return}
 switch(act){
 case 'mode':mode=v;filtersOpen=false;if(mode==='map')section=floor=0;break;
 case 'section':if(!filtered().some(u=>u.p===n))return;section=n;floor=0;break;
 case 'floor':floor=n;break;
 case 'back':section=floor=0;break;
 case 'detail':view='plan';details(units.find(u=>u.n===n));return;
 case 'close':dlg.close();return;
 case 'fav':
 if(saved.has(n))saved.delete(n);else saved.add(n);
 try{localStorage.setItem('diez-selection',JSON.stringify([...saved]))}catch{}
 $('#saved b').textContent=saved.size;
 if(mode==='favs')results();
 $$('button[data-act="fav"][data-v="'+n+'"]').forEach(b=>{b.outerHTML=like(n)});return;
 case 'drawing':view=v;details(current);return;
 case 'book':{
 const target=current;el.disabled=true;el.textContent='Проверяем наличие…';
 if(Date.now()-lastSync>90000)await sync();
 el.disabled=false;el.textContent=action(target);
 if(dlg.open && current && current.n===target.n&&!expired){
  if(!changedTerms(current,target))book(current);
 }
 return
 }
 case 'toggle':{
 const x=key==='type'?v:n,L=filter[key];if(L.includes(x))L.splice(L.indexOf(x),1);else L.push(x);
 el.classList.toggle('active',L.includes(x));el.setAttribute('aria-pressed',L.includes(x));results();return}
 case 'filters':filtersOpen=!filtersOpen;break;
 case 'reset':filter=reset();break;
 default:return
 }
 render();if(act!=='floor')window.scrollTo(0,0);
});
root.addEventListener('change',e=>{if(e.target.id==='sort'){sort=e.target.value;results()}if(e.target.id==='views'){filter.view=e.target.value;results()}});
root.addEventListener('input',e=>{if(e.target.matches('input[data-key]')){let s=e.target.value.replace(/[^0-9.,]/g,'').replace('.',',').replace(/(,\d*),/g,'$1');filter[e.target.dataset.key]=e.target.value=s;results()}});
for(const name of ['pointerover','pointerout','focusin','focusout'])root.addEventListener(name,e=>{
 const id=e.target.closest('[data-sync]')?.dataset.sync;if(!id)return;
 $$(`[data-sync="${id}"]`).forEach(node=>node.classList.toggle('lit',name==='pointerover'||name==='focusin'))
});
// A short hover or keyboard focus indicates a specific upcoming navigation.
let warmTimer;
function consider(e){
 const el=e.target.closest('[data-act]');clearTimeout(warmTimer);
 if(!el||el.disabled||economical)return;
 const {act,v}=el.dataset,n=Number(v);
 warmTimer=setTimeout(()=>{
  if(!el.isConnected)return;
  if(act==='detail')warmUp(units.find(u=>u.n===n)?.plan);
  if(act==='floor'||act==='section'){
   const next=filtered().filter(u=>act==='floor'?u.p===section&&u.f===n:u.p===n).sort((a,b)=>a.f-b.f)[0];
   if(next)warmUp(floorSource(next));
  }
 },110)
}
root.addEventListener('pointerover',consider);root.addEventListener('focusin',consider);
const delayedMessage='Обновление задерживается. Уточните цену и наличие в отделе продаж.';
const expiredByTime=()=>!updatedAt||Date.now()-updatedAt>=12*3600e3;
function popupMessage(msg){
 const p=document.createElement('p');p.className='booking-note';p.setAttribute('role','status');p.textContent=msg;
 const info=dlg.querySelector('.info');if(info)info.prepend(p);
}
function warn(msg=''){
 const e=$('#inventory-status');e.textContent=msg;e.hidden=!msg;
}
function unavailable(){
 expired=true;units=[];current=null;
 if(dlg.open)dlg.close();
 $('#selection').hidden=true;warn();
 root.innerHTML=`<div class="emptybox"><h3>Сейчас не удалось проверить наличие</h3><p>Уточните цены и свободные квартиры в отделе продаж.</p><a class="button dark call-sales" href="tel:+74012994222">+7 (4012) 994-222</a><button type="button" class="clear" data-act="reload">Повторить загрузку</button></div>`;
}
const changedTerms=(a,b)=>['price','area','type','p','f','status','plan','sect','h','no'].some(k=>a[k]!==b[k]);
function applyData(data){
 if(!Array.isArray(data.units)||!Number.isSafeInteger(data.generatedAt)||!Number.isSafeInteger(data.checkedAt)||Date.now()-data.generatedAt>=12*3600e3||data.generatedAt> Date.now()+300000||data.generatedAt<updatedAt)throw Error('inventory')
 const changed=expired||JSON.stringify(units)!==JSON.stringify(data.units);
 expired=false;updatedAt=data.generatedAt;checkedAt=data.checkedAt;
 if(!checkedAt&&!window.dzRetry){window.dzRetry=true;setTimeout(()=>sync(),10000)}
 warn(!checkedAt||Date.now()-checkedAt>7200000||Date.now()-updatedAt>7200000?delayedMessage:'');
 if(!changed)return;
 const old=current;
 const focused=document.activeElement, key=focused?.dataset.key, pos=focused?.tagName==='INPUT'?focused.selectionStart:null;
 units=data.units;
 saved=new Set([...saved].filter(n=>units.some(u=>u.n===n)));
 try{localStorage.setItem('diez-selection',JSON.stringify([...saved]))}catch{}
 render();
 if(key&&focused.tagName==='INPUT'){
  const replacement=$$('input[data-key]').find(e=>e.dataset.key===key);
  if(replacement){replacement.focus({preventScroll:true});replacement.setSelectionRange(pos,pos)}
 }
 if(dlg.open&&old){
  const next=units.find(u=>u.n===old.n);
  if(!next){dlg.close();current=null;warn('Квартира № '+old.n+' больше не в продаже. Выберите другой вариант.');return}
  current=next;
  if(changedTerms(old,next)){endBooking();details(next);popupMessage('Данные квартиры изменились. Проверьте цену и статус.')}
  else if(!bookingNumber)details(next);
 }
}
const inventoryKey='rsc-'+project+'-inventory-v3'
function valid(data){
 if(!data||!Array.isArray(data.units)||data.units.length>203||!Number.isSafeInteger(data.generatedAt)||!Number.isSafeInteger(data.checkedAt)||Date.now()-data.generatedAt>=12*3600e3||data.generatedAt>Date.now()+300000||data.checkedAt>Date.now()+300000||data.generatedAt<updatedAt)return false
 const numbers=new Set()
 const image=s=>typeof s==='string'&&/^https:\/\/rascvet\.allio\.agency\/img\/[\da-f]+\/[\da-f]+\.(?:png|webp|jpe?g)(?:\?[\da-f]+)?$/i.test(s)
 return data.units.every(u=>{
  if(!u||!['FREE','RESERVED'].includes(u.status)||numbers.has(u.n)||![u.n,u.p,u.f].every(Number.isInteger)||u.n<1||u.n>203||!variants.includes(u.type)||!sections.includes(u.p)||!floors.includes(u.f)||![u.area,u.price,u.kitchen,u.living].every(v=>Number.isFinite(v)&&v>=0)||u.price<=0||u.area<=0||!image(u.plan))return false
  numbers.add(u.n)
  if(project==='diez'){
   const offset=u.n-[1,29,57,85,120,148,176][u.p-1]-(u.f-2)*(u.p===4?5:4)
   return image(u.floorPlan)&&offset>=0&&offset<(u.p===4?5:4)&&['Во двор','На улицу','Во двор и на улицу'].includes(u.view)
  }
  return [u.no,u.h,u.sect,u.balcony,u.loggia].every(v=>Number.isInteger(v)&&v>=0)&&u.no>=1&&u.no<=(u.h===1?160:41)&&u.h===(u.p===5?2:1)&&u.n===u.no+(u.h===2?160:0)&&(!u.position||image(u.position))
 })
}
async function requestData(){
 const stamp=Math.floor(Date.now()/300000)
 const path=project+'-catalog.json'
 const urls=['https://raw.githubusercontent.com/'+repo+'/flats-data/'+path+'?v='+stamp,'https://api.github.com/repos/'+repo+'/contents/'+path+'?ref=flats-data','https://cdn.jsdelivr.net/gh/'+repo+'@flats-data/'+path+'?v='+stamp]
 const attempt=async index=>{
  let d=await jsonAsset(urls[index],index===0?5500:6200,true)
  if(index===1)d=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(d.content),c=>c.charCodeAt(0))))
  if(!valid(d)||index===2&&Date.now()-d.generatedAt>2*3600e3)throw Error('inventory')
  return d
 }
 let won=false
 return new Promise((resolve,reject)=>{
  let failed=0;const attempted=new Set()
  function go(index){
   if(won||attempted.has(index)||index>=urls.length)return
   attempted.add(index)
   attempt(index).then(data=>{if(!won){won=true;resolve(data)}}).catch(()=>{if(++failed===urls.length)reject(Error('request'));else go(index+1)})
  }
  go(0);setTimeout(()=>go(1),1300);setTimeout(()=>go(2),2700)
 })
}
let lastSync=0;
async function sync(){
 if(loading)return loading
 loading=(async()=>{
  try{
   const data=await requestData()
   applyData(data);lastSync=Date.now()
   try{localStorage.setItem(inventoryKey,JSON.stringify(data))}catch{}
  }catch{
   if(expired||expiredByTime())unavailable()
   else warn(delayedMessage)
  }finally{loading=false}
 })()
 return loading
}
$('#selection').hidden=true
let savedInventory
try{savedInventory=JSON.parse(localStorage.getItem(inventoryKey))}catch{}
for(const data of [savedInventory,initial].sort((a,b)=>(b?.generatedAt||0)-(a?.generatedAt||0))){
 if(valid(data)){applyData(data);break}
}
if(expired){
 root.innerHTML='<div class="pair"><div class="visual house">'+loadingMap+'</div><div class="side"><h1>Выбор квартиры</h1><p class="sub" role="status">Проверяем цены и наличие…</p></div></div>'
 showDrawings(root)
}
sync()
postBooking('ready')
setInterval(()=>{if(!document.hidden)sync()},300000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!expired&&expiredByTime())unavailable();sync()}})
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})

})();