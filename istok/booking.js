
(function(){
 'use strict';
 const frame=document.getElementById('istok-selection'),origin=location.origin;
 const modal=document.getElementById('dz-book'),q=s=>modal.querySelector(s);
 const send=(type,n)=>frame.contentWindow.postMessage({type:'istok:'+type,n:n},origin);
 const fmt=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2});
 let active=0,form,consent,ad,permission,fields={},waiting=null;
 function field(key,value){
  if(!fields[key]){const el=document.createElement('input');el.type='hidden';el.name=key;form.append(el);fields[key]=el}
  fields[key].value=value;
 }
 function choices(){consent.checked=false;ad.checked=false;permission()}
 function init(){
  if(form)return;
  const block=document.getElementById('rec7214655501');
  if(!block||!block.querySelector('form'))return;
  form=block.querySelector('form');
  document.documentElement.lang='ru';document.getElementById('allrecords').setAttribute('data-tilda-project-lang','RU');
  const name=form.querySelector('input[name="Name"]'),phone=form.querySelector('input[type="tel"]');
  consent=form.querySelector('input[name="Consent"]');
  const errorsRU={
   'Required field':'Обязательное поле',
   'Please fill out all required fields':'Заполните обязательные поля',
   'Please enter a valid phone number':'Укажите корректный номер телефона',
   'Please enter a valid name':'Укажите имя',
   'Please enter a correct phone number':'Укажите корректный номер телефона',
   'Please enter a correct name':'Укажите имя',
   'Invalid phone number':'Проверьте номер телефона',
   'Invalid name':'Проверьте имя'
  };
  new MutationObserver(()=>{
   form.querySelectorAll('.t-input-error,.t-form__errorbox-item,.js-errorbox-all a,.js-errorbox-all li').forEach(el=>{
    const msg=el.textContent.trim().replace(/[.!]$/,'');
    if(!el.children.length&&Object.hasOwn(errorsRU,msg))el.textContent=errorsRU[msg];
   });
  }).observe(form,{subtree:true,childList:true,characterData:true});
  name.placeholder='Имя';name.setAttribute('aria-label','Имя');phone.setAttribute('aria-label','Телефон');
  phone.setAttribute('data-phonemask-maskcountry','ru');phone.placeholder='Телефон';
  [name,phone,consent].forEach(el=>{el.setAttribute('aria-required','true');el.setAttribute('data-tilda-req','1')});
  name.addEventListener('blur',()=>{name.value=name.value.trim()});
  const line=consent.closest('.t-input-group');
  line.querySelector('.t-checkbox__control span').innerHTML='Даю <a href="/privacy#consent" target="_blank" rel="noopener">согласие на обработку персональных данных</a>. <a href="/privacy" target="_blank" rel="noopener">Политика конфиденциальности</a>';
  const opt=document.createElement('div');opt.className='t-input-group t-input-group_cb dz-opt';opt.dataset.fieldType='cb';opt.dataset.fieldName='Advertising';opt.dataset.inputLid='1911158238988';
  opt.innerHTML='<div class="t-input-block"><label class="t-checkbox__control t-checkbox__control_flex t-text t-text_xs"><input class="t-checkbox" type="checkbox" name="Advertising" value="yes" autocomplete="off"><div class="t-checkbox__indicator"></div><span>Даю <a href="/rassylki" target="_blank" rel="noopener">согласие на рекламную рассылку</a></span></label></div>';
  phone.closest('.t-input-group').after(line);line.after(opt);ad=opt.querySelector('input');permission=()=>field('AdvertisingConsent',ad.checked?'yes':'no');
  ad.addEventListener('change',permission);choices();field('ConsentVersion','istok-2026-12-21-v1');
  form.setAttribute('data-success-url',location.origin+'/thanks');
  form.addEventListener('submit',e=>{if(!active||!modal.open){e.preventDefault();e.stopImmediatePropagation();return}name.value=name.value.trim();permission()},true);
  form.addEventListener('tildaform:aftersuccess',()=>{try{sessionStorage.setItem('istokThanks',JSON.stringify({kind:'flat',t:Date.now()}))}catch{}location.assign('/thanks')});
  block.querySelector('.t702').append(form);modal.append(block);
  if(waiting){const unit=waiting;waiting=null;show(unit)}
 }
 function show(u){
  if(!u||![u.n,u.no,u.h,u.p,u.sect,u.f].every(Number.isInteger)||![1,2].includes(u.h)||u.n!==u.no+(u.h===2?160:0)||u.no<1||u.no>(u.h===2?41:160)||u.p<1||u.p>5||(u.h===2)!==(u.p===5)||u.f<1||u.f>4||!Number.isFinite(u.area)||u.area<=0||!Number.isFinite(u.price)||u.price<=0)return;
  if(!form){waiting=u;return}
  if(active)return;
  active=u.n;
  const label='Квартира № '+u.no,info=(u.h===2?'Дом 2':'Дом 1 · к. '+u.p)+' · '+u.f+' этаж · '+fmt(u.area)+' м²',cost=fmt(u.price)+' ₽';
  const picture=q('.dz-unit img');picture.hidden=!/^https:\/\/rascvet\.allio\.agency\/img\//.test(u.plan);
  if(!picture.hidden)picture.src=u.plan;
  q('.dz-unit b').textContent=label;q('.dz-unit p').textContent=info;q('.dz-unit strong').textContent=cost;
  field('Request','ИСТОК / Заявка на бронь / '+label+' / '+info+' / '+cost);
  field('Apartment',u.no);field('House',u.h);if(u.h===1)field('Building',u.p);else field('Building','');field('Section',u.sect);field('Floor',u.f);field('Area',u.area);field('Price',u.price);
  choices();modal.showModal();modal.scrollTop=0;send('opened',active);
 }
 q('.dz-x').onclick=()=>modal.close();
 modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
 modal.addEventListener('close',()=>{const n=active;active=0;form.reset();choices();form.querySelectorAll('.js-error-control-box').forEach(el=>el.classList.remove('js-error-control-box'));form.querySelectorAll('.t-input-error').forEach(el=>el.textContent='');form.querySelectorAll('.js-errorbox-all').forEach(el=>el.style.display='none');send('closed',n)});
 window.addEventListener('message',e=>{
  if(e.source!==frame.contentWindow||e.origin!==origin||!e.data)return;
  const {type,unit,n}=e.data;
  if(type==='istok:book')show(unit);
  if(type==='istok:close'){waiting=null;if(n===active&&modal.open)modal.close()}
  if(type==='istok:ready')requestLink();
 });
 function requestLink(){const m=/^#book-(\d{1,3})$/.exec(location.hash);if(!m)return;history.replaceState(null,'',location.pathname+location.search);send('request',Number(m[1]))}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.addEventListener('load',init,{once:true});
})();
