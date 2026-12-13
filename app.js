const $ = s=>document.querySelector(s);
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = cents=>'$'+(cents/100).toFixed(2);
const stamp = d=>new Date(d).toLocaleTimeString('en-CA',{hour:'numeric',minute:'2-digit'});
let user,items=[],cart={},contact={},page='',drivers=[],category='All',lastOrder=null,filter='All',token,notice='',busy=false;
const brand=`<div class="brand"><svg viewBox="0 0 40 40" aria-hidden="true"><circle fill="#dff0b3" cx="20" cy="20" r="19"/><g fill="#174937"><path d="M19 21C8 22 7 16 8 12q12 0 11 9M21 17q-5-8 5-12 4 10-5 12M22 25q1-11 11-10-1 10-11 10M18 29Q8 30 9 23q8 0 9 6"/><path d="M18 34q-1-10 4-21l1 1q-4 11-3 20"/></g></svg>Juniper Kitchen</div>`;
function btn(text,action,cls='s',extra=''){return `<button type="button" data-a="${action}" class="${cls}" ${extra}>${text}</button>`}
async function api(path,body){
 const r=await fetch('/api/'+path,body===undefined?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await r.json();
 if(!r.ok){if(r.status===401&&user){user=null;auth()}throw Error(data.error||'Please try again.')}
 return data;
}
function header(){
 let nav=user?.role==='customer'?`<nav>${btn('Menu','menu',page==='menu'?'sel':'')}${btn('My orders','orders',page==='orders'?'sel':'')}</nav>`:'';
 $('#top').innerHTML=`<div class="bar">${brand}${nav}${user?`<div class="user"><span>${esc(user.name)}</span>${btn('Sign out','logout','')}</div>`:''}</div>`;
}
function show(which,html){page=which;header();$('#main').innerHTML=html;window.scrollTo(0,0)}
function intro(k,t,s='',r=''){return `<div class="row intro"><div><div class="kicker">${k}</div><h1>${t}</h1>${s?`<p class="sub">${s}</p>`:''}</div>${r}</div>`}
function field(name,title,type='text',attr=''){return `<label>${title}<input type="${type}" name="${name}" value="${esc(contact[name])}" ${attr} required></label>`}
function auth(reg=false){
 show('auth',`<div class="auth"><div class="illustr">${food(1)}<h2>From our kitchen.</h2><p>Fresh bowls, sandwiches and sides<br>delivered to your door.</p></div>
 <form class="stack" id="${reg?'register':'login'}"><div><p class="kicker">Juniper Kitchen</p><h1>${reg?'Create account':'Sign in'}</h1></div>
 ${reg?field('name','Full name','text','maxlength="80"'):''}${field('email','Email address','email','autocomplete="email"')}${field('password','Password','password',reg?'minlength="8" autocomplete="new-password"':'autocomplete="current-password"')}
 ${reg?field('confirm','Confirm password','password','minlength="8" autocomplete="new-password"')+'<small>Use at least 8 characters.</small>':''}
 <p class="err" role="alert"></p><button>${reg?'Create account':'Sign in'}</button>${btn(reg?'Back to sign in':'Create a customer account',reg?'login':'register','link')}</form></div>`)
}
function saveCart(){sessionStorage.setItem('cart'+user.id,JSON.stringify({cart,contact,token}))}
async function home(){
 if(!user){auth();return}
 filter='All';category='All';notice='';
 if(user.role==='customer'){
  items=(await api('menu')).items;
  const prior=JSON.parse(sessionStorage.getItem('cart'+user.id)||'{}');
  cart=prior.cart||{};contact=prior.contact||{};token=prior.token||crypto.randomUUID();menu();
 }else{
  if(user.role==='staff')drivers=(await api('drivers')).drivers;
  await orders();
 }
}
function chosen(){return items.filter(i=>cart[i.id]>0)}
function subtotal(){return chosen().reduce((s,i)=>s+i.price*cart[i.id],0)}
function lines(canEdit){
 return chosen().map(i=>`<div class="line"><div class="row"><h3>${canEdit?'':cart[i.id]+' × '}${esc(i.name)}</h3><b class="price">${money(i.price*cart[i.id])}</b></div>${canEdit?`<div class="units">${btn('−','minus:'+i.id,'s','aria-label="Decrease '+esc(i.name)+'"')}<span>${cart[i.id]}</span>${btn('+','add:'+i.id,'s','aria-label="Increase '+esc(i.name)+'"')}${btn('Remove','remove:'+i.id,'link','aria-label="Remove '+esc(i.name)+'"')}</div>`:''}</div>`).join('')+`<div class="line row total">Total <span>${money(subtotal())}</span></div>`
}
function basket(){return `<h2>Your order</h2>${chosen().length?lines(true)+btn('Delivery details','details','full'):'<p class="empty">Choose a dish to start your order.</p>'}`}
function menu(){
 const groups=['All',...new Set(items.map(i=>i.category))];
 show('menu',intro('Delivery menu','What would you like?','','<span class="label">Prices in CAD</span>')+
 `<div class="menu"><section><div class="chips">${groups.map(g=>btn(esc(g),'cat:'+g,g===category?'sel':'')).join('')}</div>
 <div class="grid">${items.filter(i=>category==='All'||category===i.category).map(i=>`<article class="item box"><div class="art">${food(i.id)}</div><div class="foodcopy"><div><h3>${esc(i.name)}</h3><small>${esc(i.description)}</small></div><div class="row"><b>${money(i.price)}</b>${btn('+ Add','add:'+i.id,'','aria-label="Add '+esc(i.name)+'"')}</div></div></article>`).join('')}</div></section><aside class="box basket">${basket()}</aside></div>`);
}
function details(){
 show('details',intro('Checkout / 1 of 2','Delivery details','Where should we bring your order?')+`<div class="twocol"><form id="delivery" class="box stack">
 ${field('phone','Phone number','tel','maxlength="28"')}
 ${field('street','Street address and unit','text','maxlength="100"')}
 <div class="grid">${field('city','City','text','maxlength="45"')}${field('province','Province','text','maxlength="24"')}</div>
 ${field('postal','Postal code','text','maxlength="7"')}
 <label>Delivery instructions (optional)<textarea name="notes" maxlength="240" rows="2">${esc(contact.notes)}</textarea></label>
 <div class="err" role="alert"></div><div class="row"><button>Review order</button>${btn('Back to menu','menu','link')}</div></form>
 <aside class="box"><h2>Your order</h2>${lines(false)}</aside></div>`)
}
function address(){return [contact.street,contact.city,contact.province,contact.postal].join(', ')}
function review(){
 show('review',intro('Checkout / 2 of 2','Review your order','Check your items and delivery details before placing the order.')+`<div class="twocol"><section class="box"><div class="row"><h2>Order summary</h2>${btn('Edit items','menu','link')}</div>${lines(false)}</section><section class="box stack"><div class="row"><h2>Deliver to</h2>${btn('Edit details','details','link')}</div><div><b>${esc(user.name)}</b><p>${esc(address())}</p><p>${esc(contact.phone)}</p></div>${contact.notes?`<p>${esc(contact.notes)}</p>`:''}<p class="err" role="alert"></p>${btn('Place order','place','')}</section></div>`);
}
function tracker(o){
 const steps=o.status==='Rejected'?['Placed','Rejected']:['Placed','Accepted','Preparing','Out for delivery','Delivered'];
 return `<ol class="trail">${steps.map(s=>{
 let record=o.history.find(h=>h.status===s);
 return `<li class="${record?'done':''} ${s===o.status?'current':''}">${s}${record?`<small>${stamp(record.at)}</small>`:''}</li>`}).join('')}</ol>`;
}
function actions(o){
 const go=(s,text,cls='')=>btn(text,'status:'+o.id+':'+s,cls);
 if(user.role==='staff'){
 if(o.status==='Placed')return go('Accepted','Accept order')+go('Rejected','Reject order','danger');
 if(o.status==='Accepted')return go('Preparing','Start preparing');
 if(o.status==='Preparing')return `<select id="driver${o.id}" aria-label="Choose a driver for order ${o.id}"><option value="">Choose a driver</option>${drivers.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select>`+go('Out for delivery','Assign driver');
 }
 if(user.role==='driver'&&o.status==='Out for delivery')return go('Delivered','Mark delivered');
 return ''
}
function card(o){
 const c=o.status==='Rejected'?'r':o.status==='Placed'?'w':o.status==='Delivered'?'g':'';
 const a=actions(o);
 return `<article class="card" data-id="${o.id}"><div class="row"><h2>Order #${o.id}<span class="when">${new Date(o.created).toLocaleDateString('en-CA',{month:'short',day:'numeric'})} at ${stamp(o.created)}</span></h2><span class="pill ${c}">${esc(o.status)}</span></div>
 <div class="info"><div><h3>Order details</h3>${o.items.map(i=>`<div class="row"><span>${i.qty} × ${esc(i.name)}</span><span>${money(i.qty*i.price)}</span></div>`).join('')}<div class="row"><b>Total</b><b>${money(o.total)}</b></div></div>
 <div><h3>Delivery details</h3><p><b>${esc(o.customer)}</b> · ${esc(o.phone)}</p><p>${esc(o.address)}</p>${o.notes?`<small>${esc(o.notes)}</small>`:''}${o.driver?`<p><b>Driver:</b> ${esc(o.driver)}</p>`:''}</div></div>
 ${user.role==='customer'?tracker(o):''}${o.status==='Rejected'?'<p class="summary">The kitchen declined this order. No delivery will be made.</p>':''}${a?`<div class="act">${a}</div>`:''}</article>`
}

async function orders(note=''){
 const list=(await api('orders')).orders;
 const [k,h,s]={customer:['Customer','My orders','Follow your order from the kitchen to your door.'],staff:['Staff','Order desk','Review new orders and assign prepared orders to a driver.'],driver:['Driver','My deliveries','Only orders assigned to you appear here.']}[user.role];
 const groups=user.role==='driver'?['All','Out for delivery','Delivered']:['All','Placed','Accepted','Preparing','Out for delivery','Delivered','Rejected'];
 const matches=list.filter(o=>filter==='All'||o.status===filter);
 show('orders',intro(k,h,s,btn('Refresh','refresh','s compact'))+
 (note?`<div class="flash" role="status">${esc(note)}</div>`:'')+
 (list.length&&user.role!=='customer'?`<div class="chips">${groups.map(g=>btn(g+' '+list.filter(o=>g==='All'||o.status===g).length,'filter:'+g,g===filter?'sel':'')).join('')}</div>`:'')+
 `<div class="stack">${matches.length?matches.map(card).join(''):`<p class="empty big">${user.role==='driver'?'No matching deliveries.':user.role==='customer'?'No orders yet. Choose an item from the menu to get started.':'No matching orders.'}</p>`}</div>`);
}
async function task(fn){
 if(busy)return;
 busy=true;
 try{await fn()}catch(e){const err=$('.err');if(err)err.textContent=e.message;else{$('#toast').textContent=e.message;clearTimeout(window.to);window.to=setTimeout(()=>$('#toast').textContent='',4200)}}finally{busy=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');if(!b)return;
 const [a,id,s]=b.dataset.a.split(':');
 task(async()=>{
  if(a==='register'||a==='login')auth(a==='register');
  if(a==='logout'){
   await api('logout',{});sessionStorage.removeItem('cart'+user.id);cart={};contact={};user=null;auth();return;
  }
  if(a==='menu')menu();
  if(a==='orders'||a==='refresh')await orders();
  if(a==='filter'){filter=id;await orders()}
  if(a==='cat'){category=id;menu()}
  if(a==='add'||a==='minus'||a==='remove'){
   cart[id]=a==='remove'?0:Math.max(0,Math.min(99,(cart[id]||0)+(a==='add'?1:-1)));
   saveCart();$('.basket').innerHTML=basket();
  }
  if(a==='details')details();
  if(a==='place'){
   const res=await api('orders',{items:chosen().map(i=>({id:i.id,qty:cart[i.id]})),address:address(),phone:contact.phone,notes:contact.notes,token});
   cart={};contact={};token=crypto.randomUUID();saveCart();filter='All';await orders('Order #'+res.order.id+' placed. The kitchen will review it next.');
  }
  if(a==='status'){
   const fields={status:s};
   if(s==='Out for delivery'){fields.driver_id=Number($('#driver'+id).value);if(!fields.driver_id)throw Error('Choose a driver before assigning this order.')}
   const o=(await api('orders/'+id,fields)).order;filter='All';await orders('Order #'+id+' updated: '+o.status+'.');
  }
 })
});
document.addEventListener('submit',e=>{
 e.preventDefault();
 task(async()=>{
  const f=e.target,data=Object.fromEntries(new FormData(f));$('.err').textContent='';
  if(f.id==='delivery'){
   for(const k in data)data[k]=data[k].trim();
   if(!data.street||!data.city||!data.province)throw Error('Complete the street, city and province.');
   if(!/^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(data.postal))throw Error('Enter a Canadian postal code, such as T2P 1J9.');
   if(!/^[0-9 ().+-]+$/.test(data.phone)||!(/^\d{10,15}$/).test(data.phone.replace(/\D/g,'')))throw Error('Enter a phone number with 10 to 15 digits.');
   data.postal=data.postal.toUpperCase();contact=data;saveCart();review();
  }else{user=(await api(f.id,data)).user;await home()}
 })
});
task(async()=>{user=(await api('me')).user;await home()});

