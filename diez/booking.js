
(function(){
 'use strict';
 const frame=document.getElementById('diez-selection'),origin=location.origin;
 const modal=document.getElementById('dz-book'),q=s=>modal.querySelector(s);
 const send=(type,n)=>frame.contentWindow.postMessage({type:'diez:'+type,n:n},origin);
 const fmt=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2});
 let active=0,form,consent,ad,permission,fields={},waiting=null;
 function field(key,value){
  if(!fields[key]){const el=document.createElement('input');el.type='hidden';el.name=key;form.append(el);fields[key]=el}
  fields[key].value=value;
 }
 function choices(){consent.checked=false;ad.checked=false;permission()}
 function init(){
  if(form)return;
  const block=document.getElementById('rec7209701101');
  if(!block||!block.querySelector('form'))return;
  form=block.querySelector('form');
  document.documentElement.lang='ru';document.getElementById('allrecords').setAttribute('data-tilda-project-lang','RU');
  const name=form.querySelector('input[name="Name"]'),phone=form.querySelector('input[type="tel"]');
  consent=form.querySelector('input[name="Consent"]');
  name.placeholder='Имя';name.setAttribute('aria-label','Имя');phone.setAttribute('aria-label','Телефон');
  phone.setAttribute('data-phonemask-maskcountry','ru');phone.placeholder='Телефон';
  [name,phone,consent].forEach(el=>{el.setAttribute('aria-required','true');el.setAttribute('data-tilda-req','1')});
  name.addEventListener('blur',()=>{name.value=name.value.trim()});
  const line=consent.closest('.t-input-group');
  line.querySelector('.t-checkbox__control span').innerHTML='Даю <a href="/privacy#consent" target="_blank" rel="noopener">согласие на обработку персональных данных</a>. <a href="/privacy" target="_blank" rel="noopener">Политика конфиденциальности</a>';
  const opt=document.createElement('div');opt.className='t-input-group t-input-group_cb dz-opt';opt.dataset.fieldType='cb';opt.dataset.fieldName='Advertising';opt.dataset.inputLid='1911158238988';
  opt.innerHTML='<div class="t-input-block"><label class="t-checkbox__control t-checkbox__control_flex t-text t-text_xs"><input class="t-checkbox" type="checkbox" name="Advertising" value="yes" autocomplete="off"><div class="t-checkbox__indicator"></div><span>Даю <a href="/rassylki" target="_blank" rel="noopener">согласие на рекламную рассылку</a></span></label></div>';
  line.after(opt);ad=opt.querySelector('input');permission=()=>field('AdvertisingConsent',ad.checked?'yes':'no');
  ad.addEventListener('change',permission);choices();field('ConsentVersion','diez-2026-12-21-v1');
  form.setAttribute('data-success-url',location.origin+'/thanks');
  form.addEventListener('submit',e=>{if(!active||!modal.open){e.preventDefault();e.stopImmediatePropagation();return}name.value=name.value.trim();permission()},true);
  form.addEventListener('tildaform:aftersuccess',()=>{location.assign('/thanks')});
  block.querySelector('.t702').append(form);modal.append(block);
  if(waiting){const unit=waiting;waiting=null;show(unit)}
 }
 function setPlan(url,n){
  if(n!==active||typeof url!=='string'||url.length>1100000||!/^data:image\/webp;base64,UklGR[\w+/=]+$/.test(url))return false;
  const pic=q('.dz-unit img');
  pic.onload=()=>{if(n===active&&pic.naturalWidth)pic.hidden=false};
  pic.onerror=()=>{pic.hidden=true};
  pic.src=url;
  if(pic.complete&&pic.naturalWidth)pic.hidden=false;
  return true;
 }
 function show(u){
  if(!u||!['FREE','RESERVED'].includes(u.status)||![u.n,u.p,u.f].every(Number.isInteger)||u.n<1||u.n>203||u.p<1||u.p>7||u.f<2||u.f>8||!Number.isFinite(u.area)||u.area<=0||!Number.isFinite(u.price)||u.price<=0)return;
  if(!form){waiting=u;return}
  if(active)return;
  active=u.n;
  const label='Квартира № '+u.n,info='Секция '+u.p+' · '+u.f+' этаж · '+fmt(u.area)+' м²',cost=fmt(u.price)+' ₽';
  const picture=q('.dz-unit img');picture.hidden=true;picture.removeAttribute('src');
  picture.alt='Планировка · '+label;
  if(!setPlan(u.preview,u.n)&&/^https:\/\/rascvet\.allio\.agency\/img\//.test(u.plan)){
   picture.onload=()=>{if(active===u.n&&picture.naturalWidth)picture.hidden=false};
   picture.onerror=()=>{picture.hidden=true};picture.src=u.plan;
  }
  const held=u.status==='RESERVED',subject=held?'Уточнить статус':'Заявка на бронь';
  const unitStatus=held?'Бронь':'Свободна';
  q('#dz-book-title').textContent=subject;
  q('#dz-book-info').textContent=held?'Квартира в брони. Менеджер уточнит её статус и свяжется с вами.':'Менеджер свяжется с вами для подтверждения брони.';
  q('.dz-unit b').textContent=label;q('.dz-unit p').textContent=info;q('.dz-unit strong').textContent=cost;
  const project='ДИЕЗ';
  const address=info;
  const summary=[project,subject,label,address,u.type,cost,unitStatus].join(' / ');
  field('Request',summary);field('COMMENTS',summary);
  field('TITLE',[project,subject,label].join(' · '));
  field('Project',project);field('ApartmentStatus',unitStatus);field('ApartmentType',u.type);
  field('ApartmentURL',location.origin+'/flats#book-'+u.n);
  field('Apartment',u.n);field('Section',u.p);field('Floor',u.f);field('Area',u.area);field('Price',u.price);
  choices();modal.showModal();modal.scrollTop=0;send('opened',active);
 }
 q('.dz-x').onclick=()=>modal.close();
 modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
 modal.addEventListener('close',()=>{const n=active;active=0;form.reset();choices();form.querySelectorAll('.js-error-control-box').forEach(el=>el.classList.remove('js-error-control-box'));form.querySelectorAll('.t-input-error').forEach(el=>el.textContent='');form.querySelectorAll('.js-errorbox-all').forEach(el=>el.style.display='none');send('closed',n)});
 window.addEventListener('message',e=>{
  if(e.source!==frame.contentWindow||e.origin!==origin||!e.data)return;
  const {type,unit,n}=e.data;
  if(type==='diez:book')show(unit);
  if(type==='diez:preview'&&n===active&&modal.open)setPlan(e.data.url,n);
  if(type==='diez:close'){waiting=null;if(n===active&&modal.open)modal.close()}
  if(type==='diez:ready')requestLink();
 });
 function requestLink(){const m=/^#book-(\d{1,3})$/.exec(location.hash);if(!m)return;history.replaceState(null,'',location.pathname+location.search);send('request',Number(m[1]))}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.addEventListener('load',init,{once:true});
})();
