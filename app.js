const P={eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',off:'<path d="M3 3l18 18M10 5c7-1 12 7 12 7l-3 4M6 7c-3 2-4 5-4 5s4 7 10 7l4-1"/>',home:'<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6"/>',new:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',rep:'<path d="M4 20h16M7 16v-5M12 16V5M17 16v-8"/>',wal:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',ok:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',clk:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',moon:'<path d="M20 14.5A8.5 8.5 0 119.5 4a7 7 0 0010.5 10.500z"/>'};
const ic=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db={cur:'د.ع',sales:[]},openSet=new Set(),tabOf={},srt='new',flt='all',q='',armed=null;
try{const r=localStorage.getItem('inst-v1');if(r)db=Object.assign(db,JSON.parse(r))}catch(e){}
db.cur='د.ع';
const save=()=>{try{localStorage.setItem('inst-v1',JSON.stringify(db))}catch(e){}};
const money=n=>Math.round(n).toLocaleString('en-US')+' '+db.cur;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T00:00:00');d.setDate(d.getDate()+n);return iso(d)};
const fmt=s=>s.split('-').reverse().join('/');
const diff=(a,b)=>Math.round((new Date(a+'T00:00:00')-new Date(b+'T00:00:00'))/864e5);
function plan(price,pct,down,months,tot){const total=tot>0?Math.round(tot):Math.round(price*(1+pct/100)),fin=Math.max(0,total-down);return{total,fin,per:Math.ceil(fin/months)}}
function dueDate(s,i){
  if(s.mv&&s.mv[i])return s.mv[i];
  if(s.fd){const d=new Date(s.date+'T00:00:00');return iso(new Date(d.getFullYear(),d.getMonth()+i,s.fd))}
  return addDays(s.date,30*i);
}
function calc(s){
  const p=plan(s.price,s.pct,s.down,s.months,s.total),t=today(),rows=[];
  let rem=p.fin,pool=s.pays.reduce((n,x)=>n+x.a,0);
  for(let i=1;i<=s.months;i++){
    const amt=Math.min(p.per,rem);rem-=amt;
    const date=dueDate(s,i),pd=Math.min(amt,pool);pool-=pd;
    rows.push({i,date,amt,pd,st:pd>=amt?'ok':date<t?'late':'next'});
  }
  const paid=s.down+s.pays.reduce((n,x)=>n+x.a,0),left=Math.max(0,p.total-paid);
  const lr=rows.filter(r=>r.st==='late');
  return{...p,rows,paid,left,nx:rows.find(r=>r.st!=='ok'),late:lr.reduce((n,r)=>n+r.amt-r.pd,0),lateN:lr.length,done:left<=0};
}
function summary(){
  let left=0,paid=0,late=0,lateN=0,soon=0;const w=addDays(today(),7);
  db.sales.forEach(s=>{const c=calc(s);left+=c.left;paid+=c.paid;late+=c.late;if(c.lateN)lateN++;c.rows.forEach(r=>{if(r.st==='next'&&r.date<=w)soon+=r.amt-r.pd})});
  $('#sum').innerHTML=[[ic('wal')+' إجمالي المتبقي',money(left),''],[ic('ok')+' المحصَّل',money(paid),'ok'],[ic('clk')+' المتأخرات',money(late)+' · '+lateN+' عميل','bad'],[ic('cal')+' مستحق خلال 7 أيام',money(soon),'warn']]
    .map(([a,b,c])=>`<div class="stat ${c}"><small>${a}</small><b>${b}</b></div>`).join('');
}
const stLabel={ok:['مدفوع','ok'],late:['متأخر','bad'],next:['قادم','']};
function waLink(s,c){
  let n=String(s.phone||'').replace(/\D/g,'');if(!n||!c.nx)return'';
  if(n.startsWith('07'))n='964'+n.slice(1);
  const msg=`السلام عليكم ${s.name}، تذكير بقسط ${money(c.nx.amt-c.nx.pd)} مستحق بتاريخ ${fmt(c.nx.date)}. شكراً لك.`;
  return`<a class="wa" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${encodeURIComponent(msg)}">تذكير واتساب</a>`;
}
function card(s){
  const c=calc(s),pct=c.total?Math.min(100,c.paid/c.total*100):0;
  const b=c.done?['مسدَّد بالكامل','ok']:c.lateN?['متأخر '+c.lateN+' قسط','bad']:['منتظم',''];
  let nx='';
  if(!c.done&&c.nx){const d=diff(c.nx.date,today());nx=`<p class="nx">القسط القادم: <b>${fmt(c.nx.date)}</b> — ${money(c.nx.amt-c.nx.pd)} <span style="color:var(--${d<0?'bad':'mut'})">${d<0?'(متأخر '+(-d)+' يوماً)':d===0?'(اليوم)':'(بعد '+d+' يوماً)'}</span></p>`}
  const rows=c.rows.map(r=>`<tr><td>${r.i}</td><td>${fmt(r.date)}</td><td>${money(r.amt)}</td><td>${money(r.pd)}</td><td><span class="badge ${stLabel[r.st][1]}">${stLabel[r.st][0]}</span></td><td>${r.st==='ok'?'':`<input type="date" class="mvd" data-i="${r.i}" value="${r.date}"> <button data-act="mv" data-i="${r.i}">تغيير</button>`}</td></tr>`).join('');
  const pays=s.pays.map((p,k)=>`<tr><td>${fmt(p.d)}</td><td>${money(p.a)}</td><td><button data-act="rcp" data-i="${k}">وصل</button></td></tr>`).reverse().join('');
  return`<details class="card sale ${c.done?'done':c.lateN?'late':''}" data-id="${s.id}" ${openSet.has(s.id)?'open':''}>
  <summary><div class="top"><span class="av" aria-hidden="true">${esc(s.name.trim().charAt(0))}</span><div class="who"><b>${esc(s.name)}</b><small>${esc(s.item||'')}${s.phone?' · '+esc(s.phone):''}</small></div><span class="badge ${b[1]}">${b[0]}</span></div>
  <p class="brief"><span><small>المتبقي</small><b class="big">${money(c.left)}</b></span>${!c.done&&c.nx?`<span><small>القسط القادم ${fmt(c.nx.date)}</small><b>${money(c.nx.amt-c.nx.pd)}</b></span>`:''}</p>
  <div class="line"><div class="prog"><i style="width:${pct}%"></i></div><span>${Math.floor(pct)}%</span></div></summary>
  <div class="more" data-tabs="${tabOf[s.id]||'rows'}">
  <div class="nums"><div><small>المبلغ</small><b>${money(s.price)}</b></div><div><small>بعد التحميل</small><b>${money(c.total)}</b></div><div><small>المدفوع</small><b style="color:var(--ok)">${money(c.paid)}</b></div><div><small>المتبقي</small><b style="color:var(--${c.done?'ok':'bad'})">${money(c.left)}</b></div></div>
  <div class="prog"><i style="width:${pct}%"></i></div>${nx}
   
   ${c.done?'':`<div class="pay"><label>مبلغ الدفعة<input class="pa" type="number" min="0" step="any" inputmode="decimal" value="${c.nx?c.nx.amt-c.nx.pd:''}"></label><label>تاريخ الدفع<input class="pd" type="date" value="${today()}"></label><button class="pri" data-act="pay">تسجيل دفعة</button></div>`}
   <div class="tabs">${[['rows','الأقساط'],['pays','الدفعات'],['info','المعلومات']].map(([k,t])=>`<button data-tab="${k}" class="${(tabOf[s.id]||'rows')===k?'on':''}">${t}</button>`).join('')}</div>
   <div class="tw" data-p="rows"><table><tr><th>#</th><th>تاريخ الاستحقاق</th><th>القسط</th><th>المدفوع منه</th><th>الحالة</th><th>تغيير الموعد</th></tr>${rows}</table></div>
   <div class="tw" data-p="pays">${pays?`<table><tr><th>التاريخ</th><th>المبلغ</th><th></th></tr>${pays}</table>`:'<p>لا توجد دفعات بعد.</p>'}</div>
   <p data-p="info" style="margin:0;color:var(--mut)">البيع في ${fmt(s.date)} · قيمة التحميل ${money(c.total-s.price)} · المقدّم ${money(s.down)} · ${s.months} شهر × ${money(c.per)}${s.fd?' · يوم '+s.fd+' من كل شهر':' · كل 30 يوماً'}</p>
   <div class="acts">${c.done?'':`<button class="pri" data-act="settle">تسوية كاملة (${money(c.left)})</button>`}<button data-act="stm">كشف حساب</button><button data-act="cust">صفحة العميل</button><button data-act="edit">تعديل</button>${waLink(s,c)}${s.pays.length?'<button data-act="undo">التراجع عن آخر دفعة</button>':''}<button class="bad ${armed===s.id?'armed':''}" data-act="del">${armed===s.id?'اضغط للتأكيد: حذف العميل':'حذف'}</button></div>
  </div></details>`;
}
function render(){
  summary();due();
  const vis=db.sales.filter(s=>{const c=calc(s);if(flt==='late'&&!c.lateN)return false;if(flt==='done'&&!c.done)return false;return(s.name+s.phone+s.item).toLowerCase().includes(q)});
  const key={late:c=>-(c.lateN?diff(today(),c.rows.find(r=>r.st==='late').date):0),debt:c=>-c.left,next:c=>!c.done&&c.nx?diff(c.nx.date,today()):1e9}[srt];
  if(key)vis.sort((a,b)=>key(calc(a))-key(calc(b)));
  $('#list').innerHTML=vis.length?vis.map(card).join(''):`<div class="empty">${db.sales.length?'لا توجد نتائج مطابقة.':'لا توجد مبيعات بعد. أضف أول عملية بيع من الأعلى.'}</div>`;
}
function pv(){
  const pr=+$('#pr').value,tl=+$('#tl').value||pr,dw=+$('#dw').value||0,mo=Math.floor(+$('#mo').value);
  if(!(pr>0&&mo>=1)){$('#pv').innerHTML='';return}
  const p=plan(pr,0,dw,mo,tl);
  $('#pv').innerHTML=`<div class="big"><span>القسط الشهري</span><b>${money(p.per)}</b></div><div><span>المتبقي بعد المقدّم</span><b>${money(p.fin)}</b></div><div><span>${+$('#fd').value?'يوم '+Math.floor(+$('#fd').value)+' من كل شهر':'كل 30 يوماً'}</span><b>${mo} شهر</b></div>`;
}
['pr','tl','dw','mo','fd'].forEach(i=>$('#'+i).addEventListener('input',pv));
$('#save').onclick=()=>{
  const n=$('#n').value.trim(),pr=+$('#pr').value,tl=+$('#tl').value||pr,dw=+$('#dw').value||0,mo=Math.floor(+$('#mo').value),dt=$('#dt').value||today();
  const err=!n?'اكتب اسم العميل.':!(pr>0)?'اكتب السعر النقدي.':tl<pr?'المبلغ بعد التحميل لا يكون أقل من المبلغ.':!(mo>=1&&mo<=120)?'عدد الأشهر بين 1 و120.':dw>tl?'المقدّم أكبر من المبلغ الكلي.':'';
  $('#err').textContent=err;if(err)return;
  db.sales.unshift({id:Date.now().toString(36),name:n,phone:$('#ph').value.trim(),item:$('#it').value.trim(),price:pr,pct:0,total:tl,down:dw,months:mo,date:dt,pays:[],fd:Math.min(28,Math.floor(+$('#fd').value)||0)||undefined});
  save();['n','ph','it','pr'].forEach(i=>$('#'+i).value='');$('#tl').value='';$('#fd').value='';$('#dw').value=0;$('#mo').value=6;pv();
  $('#addbox').open=false;render();toast('تم حفظ البيع');
};
$('#list').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const el=b.closest('.sale'),s=db.sales.find(x=>x.id===el.dataset.id),act=b.dataset.act,was=calc(s).done;
  if(act==='pay'){
    const a=+el.querySelector('.pa').value,d=el.querySelector('.pd').value||today();
    if(!(a>0))return;s.pays.push({d,a});s.pays.sort((x,y)=>x.d<y.d?-1:1);openSet.add(s.id);
  }else if(act==='undo'){s.pays.pop();openSet.add(s.id)}
  else if(act==='settle'){const c=calc(s);if(c.left>0)s.pays.push({d:today(),a:c.left});openSet.add(s.id)}
  else if(act==='mv'){const i=b.dataset.i,d=el.querySelector('.mvd[data-i="'+i+'"]').value;if(!d)return;(s.mv=s.mv||{})[i]=d;openSet.add(s.id)}
  else if(act==='rcp'){const k=+b.dataset.i;showDoc(()=>receiptHtml(s,k));return}
  else if(act==='stm'){showDoc(()=>statementHtml(s));return}
  else if(act==='cust'){showDoc(()=>customerHtml(s));return}
  else if(act==='edit'){openEdit(s);return}
  else if(act==='del'){
    if(armed!==s.id){armed=s.id;openSet.add(s.id);setTimeout(()=>{armed=null;render()},4000)}
    else{db.sales=db.sales.filter(x=>x!==s);armed=null}
  }
  save();render();
  const m={pay:'تم تسجيل الدفعة',settle:'تمت التسوية',undo:'تم التراجع عن آخر دفعة',mv:'تم تغيير الموعد',del:''}[act];
  if(m)toast(m);
  if(!was&&calc(s).done&&db.sales.includes(s))party(s.name);
});
$('#list').addEventListener('toggle',e=>{const el=e.target;if(el.matches&&el.matches('.sale')){el.open?openSet.add(el.dataset.id):openSet.delete(el.dataset.id)}},true);
$('#q').oninput=e=>{q=e.target.value.trim().toLowerCase();render()};
document.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>{flt=b.dataset.f;document.querySelectorAll('.chips button').forEach(x=>x.classList.toggle('on',x===b));render()});
$('#dt').value=today();if(db.sales.length)$('#addbox').open=false;
render();

// ===== المستحق اليوم وهذا الأسبوع =====
function due(){
  const t=today(),w=addDays(t,7),L=[];
  db.sales.forEach(s=>{const c=calc(s);if(c.nx&&c.nx.date<=w)L.push({s,c,r:c.nx})});
  L.sort((a,b)=>a.r.date<b.r.date?-1:1);
  $('#due').hidden=!L.length;
  $('#due').innerHTML=L.length?`<h2>${ic('clk')} المستحق اليوم وهذا الأسبوع <span class="badge">${L.length}</span></h2>`+L.map(({s,c,r})=>{
    const d=diff(r.date,t),tag=d<0?['متأخر '+(-d)+' يوماً','bad']:d===0?['اليوم','warn']:['بعد '+d+' يوماً',''];
    return`<div class="dueit"><div><b>${esc(s.name)}</b><small>${fmt(r.date)} · ${money(r.amt-r.pd)}</small></div><span class="badge ${tag[1]}">${tag[0]}</span><div class="acts">${waLink(s,c)}<button data-act="go" data-id="${s.id}">فتح</button></div></div>`}).join(''):'';
}
$('#due').addEventListener('click',e=>{
  const b=e.target.closest('[data-act=go]');if(!b)return;
  openSet.add(b.dataset.id);flt='all';q='';$('#q').value='';render();
  const el=document.querySelector('.sale[data-id="'+b.dataset.id+'"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'});
});
// ===== الوصل وكشف الحساب =====
let curDoc=null;
function showDoc(f){curDoc=f;$('#docb').innerHTML=f();$('#shop').value=db.shop||'';$('#sphone').value=db.sphone||'';$('#addr').value=db.addr||'';$('#docm').textContent='';$('#doc').showModal()}
const after=(s,k)=>Math.max(0,plan(s.price,s.pct,s.down,s.months,s.total).total-s.down-s.pays.slice(0,k+1).reduce((n,x)=>n+x.a,0));
const docHead=(title,meta)=>`<header class="dh">${/^data:image\/png;base64,[\w+\/=]+$/.test(db.logo||'')?`<img src="${db.logo}" alt="شعار المحل">`:''}<div><h2>${title}</h2><p>${esc(db.shop||'شبر')}</p><small>${esc([db.sphone,db.addr].filter(Boolean).join(' - '))}</small></div><div class="dm">${meta}</div></header>`;
const kv=a=>`<dl class="kv">${a.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
function receiptHtml(s,k){
  const p=s.pays[k];
  return`<div class="doc rc">${docHead('وصل استلام',`رقم <b>${s.id.slice(-4).toUpperCase()}-${k+1}</b><br>${fmt(p.d)}`)}
  <div class="amt"><span>المبلغ المستلم</span><b>${money(p.a)}</b><span>فقط ${words(Math.round(p.a))} ${curName[db.cur]||esc(db.cur)} لا غير</span></div>
  ${kv([['استلمنا من',esc(s.name)],['عن المادة',esc(s.item||'-')],['المتبقي بعد هذه الدفعة',money(after(s,k))]])}
  <div class="sig"><span>توقيع المستلم</span><span>توقيع العميل</span></div></div>`;
}
function statementHtml(s){
  const c=calc(s),pc=c.total?Math.min(100,c.paid/c.total*100):0;
  return`<div class="doc">${docHead('كشف حساب',`بتاريخ<br><b>${fmt(today())}</b>`)}
  ${c.done?'<div class="stamp">مسدَّد</div>':''}
  ${kv([['العميل',esc(s.name)],['الهاتف',esc(s.phone||'-')],['المادة',esc(s.item||'-')],['تاريخ البيع',fmt(s.date)]])}
  <div class="tiles"><div><span>بعد التحميل</span><b>${money(c.total)}</b></div><div class="g"><span>المدفوع</span><b>${money(c.paid)}</b></div><div class="r"><span>المتبقي</span><b>${money(c.left)}</b></div></div>
  <div class="prog"><i style="width:${pc}%"></i></div><p class="sub">تم تسديد ${Math.floor(pc)}% · السعر النقدي ${money(s.price)} · المقدّم ${money(s.down)}</p>
  <h3>جدول الأقساط</h3><div class="tw"><table><tr><th>#</th><th>الاستحقاق</th><th>القسط</th><th>المدفوع</th><th>الحالة</th></tr>${c.rows.map(r=>`<tr><td>${r.i}</td><td>${fmt(r.date)}</td><td>${money(r.amt)}</td><td>${money(r.pd)}</td><td><span class="badge ${stLabel[r.st][1]}">${stLabel[r.st][0]}</span></td></tr>`).join('')}</table></div>
  ${s.pays.length?`<h3>الدفعات</h3><table><tr><th>التاريخ</th><th>المبلغ</th></tr>${s.pays.map(p=>`<tr><td>${fmt(p.d)}</td><td>${money(p.a)}</td></tr>`).join('')}</table>`:''}</div>`;
}
$('#shop').oninput=e=>{db.shop=e.target.value;save();$('#docb').innerHTML=curDoc()};
$('#docp').onclick=()=>window.print();
$('#docc').onclick=()=>{const t=$('#docb').innerText;try{navigator.clipboard.writeText(t)}catch(e){}$('#docm').textContent='تم نسخ النص، الصقه في واتساب.'};
$('#docx').onclick=()=>$('#doc').close();
// ===== التقرير الشهري =====
function report(){
  const m=$('#rm').value||today().slice(0,7);
  let got=0,inst=0,exp=0,newN=0,newT=0,prof=0;const list=[];
  db.sales.forEach(s=>{
    const c=calc(s),ratio=c.total?(c.total-s.price)/c.total:0;
    const add=(d,a,k)=>{if(d.slice(0,7)===m){got+=a;prof+=a*ratio;if(k==='قسط')inst+=a;list.push({d,n:s.name,a,k})}};
    add(s.date,s.down,'مقدّم');s.pays.forEach(p=>add(p.d,p.a,'قسط'));
    if(s.date.slice(0,7)===m){newN++;newT+=c.total}
    c.rows.forEach(r=>{if(r.date.slice(0,7)===m)exp+=r.amt});
  });
  list.sort((a,b)=>a.d<b.d?-1:1);
  const pc=exp?Math.min(100,inst/exp*100):0;
  $('#rb').innerHTML=`<div class="sum rs">${[['المحصَّل (مقدّمات وأقساط)',money(got),'ok'],['أقساط مستحقة هذا الشهر',money(exp),''],['مبيعات جديدة',newN+' · '+money(newT),''],['الربح المحصَّل (حصة التحميل)',money(prof),'warn']].map(([a,b,c])=>`<div class="stat ${c}"><small>${a}</small><b>${b}</b></div>`).join('')}</div>
  <p>نسبة تحصيل الأقساط المستحقة: <b>${pc.toFixed(0)}%</b></p><div class="prog"><i style="width:${pc}%"></i></div>
  ${list.length?`<div class="tw"><table><tr><th>التاريخ</th><th>العميل</th><th>النوع</th><th>المبلغ</th></tr>${list.map(x=>`<tr><td>${fmt(x.d)}</td><td>${esc(x.n)}</td><td>${x.k}</td><td>${money(x.a)}</td></tr>`).join('')}</table></div>`:'<p class="empty">لا توجد دفعات في هذا الشهر.</p>'}`;
}
$('#repb').onclick=()=>{$('#rm').value=today().slice(0,7);report();$('#rep').showModal()};
$('#rm').oninput=report;
$('#repx').onclick=()=>$('#rep').close();
// ===== المبلغ كتابةً =====
const curName={'د.ع':'(دينار عراقي)','$':'(دولار)','ر.س':'(ريال سعودي)','د.أ':'(دينار أردني)'};
function words(n){
  if(!n)return'صفر';
  const u=['','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
  const t=['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
  const h=['','مئة','مئتان','ثلاثمئة','أربعمئة','خمسمئة','ستمئة','سبعمئة','ثمانمئة','تسعمئة'];
  const low=x=>[h[Math.floor(x/100)],x%100<20?u[x%100]:[u[x%10],t[Math.floor(x%100/10)]].filter(Boolean).join(' و')].filter(Boolean).join(' و');
  const out=[];
  [[1e9,'مليار','ملياران','مليارات','ملياراً'],[1e6,'مليون','مليونان','ملايين','مليوناً'],[1e3,'ألف','ألفان','آلاف','ألفاً']].forEach(([v,one,two,few,many])=>{
    const k=Math.floor(n/v);n%=v;if(!k)return;
    const r=k%100;
    out.push(k===1?one:k===2?two:low(k)+' '+(r>=3&&r<=10?few:r>=11?many:one));
  });
  if(n)out.push(low(n));
  return out.join(' و');
}
// ===== صفحة العميل =====
const digits=x=>String(x||'').replace(/\D/g,'');
const same=(a,b)=>digits(a.phone)&&digits(b.phone)?digits(a.phone)===digits(b.phone):a.name.trim()===b.name.trim();
function customerHtml(s){
  const L=db.sales.filter(x=>same(s,x)).map(x=>({x,c:calc(x)}));
  const sum=f=>money(L.reduce((n,o)=>n+f(o.c),0));
  return`<div class="doc">${docHead('صفحة العميل',`بتاريخ<br><b>${fmt(today())}</b>`)}
  ${kv([['العميل',esc(s.name)],['الهاتف',esc(s.phone||'-')],['عدد المشتريات',L.length]])}
  <div class="tiles"><div class="g"><span>المدفوع</span><b>${sum(c=>c.paid)}</b></div><div class="r"><span>المتبقي</span><b>${sum(c=>c.left)}</b></div><div><span>المتأخر</span><b>${sum(c=>c.late)}</b></div></div>
  <div class="tw"><table><tr><th>المادة</th><th>التاريخ</th><th>الكلي</th><th>المتبقي</th><th>القسط القادم</th></tr>${L.map(({x,c})=>`<tr><td>${esc(x.item||'-')}</td><td>${fmt(x.date)}</td><td>${money(c.total)}</td><td>${money(c.left)}</td><td>${!c.done&&c.nx?fmt(c.nx.date):'مسدَّد'}</td></tr>`).join('')}</table></div></div>`;
}
// ===== تعديل البيع =====
let editing=null;
const F=['name','phone','item','price','total','down','months','fd','date'];
function openEdit(s){
  editing=s;
  F.forEach(k=>$('#e_'+k).value=k==='total'?calc(s).total:s[k]??'');
  $('#e_err').textContent='';$('#ed').showModal();
}
$('#e_x').onclick=()=>$('#ed').close();
$('#e_ok').onclick=()=>{
  const s=editing,v=k=>$('#e_'+k).value.trim(),name=v('name'),price=+v('price'),total=Math.round(+v('total')||price),down=+v('down')||0,months=Math.floor(+v('months')),fd=Math.min(28,Math.floor(+v('fd'))||0)||undefined,date=v('date')||s.date;
  const paid=s.pays.reduce((n,x)=>n+x.a,0);
  const err=!name?'اكتب اسم العميل.':!(price>0)?'اكتب السعر النقدي.':total<price?'المبلغ بعد التحميل لا يكون أقل من المبلغ.':!(months>=1&&months<=120)?'عدد الأشهر بين 1 و120.':down<0||down+paid>total?'المقدّم مع الدفعات المسجلة أكبر من المبلغ الكلي.':'';
  $('#e_err').textContent=err;if(err)return;
  if(months!==s.months||fd!==s.fd||date!==s.date)delete s.mv;
  Object.assign(s,{name,phone:v('phone'),item:v('item'),price,total,pct:0,down,months,fd,date});
  save();openSet.add(s.id);$('#ed').close();render();toast('تم حفظ التعديل');
};
// ===== بيانات المحل والشعار =====
['sphone','addr'].forEach(k=>$('#'+k).oninput=e=>{db[k]=e.target.value;save();$('#docb').innerHTML=curDoc()});
$('#logo').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  const img=new Image(),url=URL.createObjectURL(f);
  img.onload=()=>{const k=Math.min(1,200/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);db.logo=c.toDataURL('image/png');save();URL.revokeObjectURL(url);$('#docb').innerHTML=curDoc()};
  img.onerror=()=>{$('#docm').textContent='تعذّر قراءة الصورة.'};
  img.src=url;
};
$('#nologo').onclick=()=>{delete db.logo;$('#logo').value='';save();$('#docb').innerHTML=curDoc()};

// ===== الوضع الليلي =====
const root=document.documentElement,isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const paintTheme=()=>{$('#thm').innerHTML=ic(isDark()?'sun':'moon');$('#thm').setAttribute('aria-label',isDark()?'الوضع النهاري':'الوضع الليلي')};
try{const t=localStorage.getItem('shbr-theme');if(t)root.dataset.theme=t}catch(e){}
paintTheme();
$('#thm').onclick=()=>{root.dataset.theme=isDark()?'light':'dark';try{localStorage.setItem('shbr-theme',root.dataset.theme)}catch(e){}paintTheme()};
// ===== الشريط السفلي =====
$('#tabs').onclick=e=>{
  const b=e.target.closest('[data-go]');if(!b)return;
  const g=b.dataset.go;
  if(g==='home')scrollTo({top:0,behavior:'smooth'});
  else if(g==='new'){$('#addbox').open=true;$('#addbox').scrollIntoView({behavior:'smooth'})}
  else $('#repb').click();
};

// ===== أزرار عدد الأشهر =====
const markMo=()=>document.querySelectorAll('.quick button').forEach(b=>b.classList.toggle('on',b.dataset.mo===$('#mo').value));
document.querySelectorAll('.quick button').forEach(b=>b.onclick=()=>{$('#mo').value=b.dataset.mo;markMo();pv()});
$('#mo').addEventListener('input',markMo);$('#save').addEventListener('click',markMo);markMo();

// ===== التبويبات والترتيب =====
$('#list').addEventListener('click',e=>{
  const b=e.target.closest('[data-tab]');if(!b)return;
  const el=b.closest('.sale');tabOf[el.dataset.id]=b.dataset.tab;el.querySelector('.more').dataset.tabs=b.dataset.tab;
  el.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===b));
});
$('#srt').onchange=e=>{srt=e.target.value;render()};
// ===== رسالة التأكيد والاحتفال =====
let tt;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2500)}
function party(name){
  const d=document.createElement('div');d.className='party';
  d.innerHTML=Array.from({length:40},(_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:${Math.random()*.6}s;background:${['#e0ac45','#2b47b8','#19a7b8','#0e8a5f'][i%4]}"></i>`).join('')+`<div>مسدَّد<small>${esc(name)}</small></div>`;
  document.body.append(d);setTimeout(()=>d.remove(),3000);
}
// ===== إخفاء المبالغ والزر العائم =====
let hid=false;try{hid=localStorage.getItem('shbr-hide')==='1'}catch(e){}
const paintEye=()=>{document.body.classList.toggle('hide',hid);$('#eye').innerHTML=ic(hid?'off':'eye');$('#eye').setAttribute('aria-label',hid?'إظهار المبالغ':'إخفاء المبالغ')};
$('#eye').onclick=()=>{hid=!hid;try{localStorage.setItem('shbr-hide',hid?'1':'0')}catch(e){}paintEye()};
paintEye();

// ===== تصدير إلى إكسل =====
const loadXlsx=()=>window.ExcelJS?Promise.resolve():new Promise((ok,no)=>{const t=document.createElement('script');t.src='https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';t.onload=ok;t.onerror=()=>{t.remove();no()};document.head.append(t)});
const fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:'FF'+c}});
const edge={style:'thin',color:{argb:'FFD5DAEE'}};
function sheet(wb,name,heads,rows,money,sums){
  const ws=wb.addWorksheet(name,{views:[{rightToLeft:true,state:'frozen',ySplit:3}],pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9}});
  const n=heads.length;
  const band=(r,text,bg,color,size)=>{ws.mergeCells(r,1,r,n);const c=ws.getCell(r,1);c.value=text;c.fill=fill(bg);c.font={name:'Arial',bold:true,size,color:{argb:'FF'+color}};c.alignment={horizontal:'center',vertical:'middle'};ws.getRow(r).height=size*2};
  band(1,(db.shop||'شبر')+' - '+name,'141C4D','FFFFFF',18);
  band(2,'بتاريخ '+fmt(today())+' - المبالغ بالدينار العراقي','E0AC45','141C4D',11);
  const style=(row,bg,font)=>{row.height=22;for(let i=1;i<=n;i++){const c=row.getCell(i);c.fill=fill(bg);c.font={name:'Arial',size:11,...font};c.border={top:edge,bottom:edge,left:edge,right:edge};c.alignment={horizontal:'center',vertical:'middle'};if(money.includes(i))c.numFmt='#,##0'}};
  const hr=ws.getRow(3);hr.values=heads;style(hr,'2B47B8',{bold:true,color:{argb:'FFFFFFFF'}});
  rows.forEach((v,k)=>{
    const row=ws.getRow(4+k);row.values=v;style(row,k%2?'EEF1FC':'FFFFFF');
    v.forEach((x,i)=>{const col={'متأخر':['FCEAEE','CC2F52'],'مدفوع':['E3F5EE','0E8A5F']}[x];if(col){const c=row.getCell(i+1);c.fill=fill(col[0]);c.font={name:'Arial',bold:true,color:{argb:'FF'+col[1]}}}});
  });
  if(rows.length){
    ws.autoFilter={from:{row:3,column:1},to:{row:3+rows.length,column:n}};
    const last=3+rows.length,row=ws.getRow(last+1);row.getCell(1).value='المجموع';
    sums.forEach(i=>{const L=ws.getColumn(i).letter;row.getCell(i).value={formula:`SUBTOTAL(9,${L}4:${L}${last})`,result:rows.reduce((t,v)=>t+v[i-1],0)}});
    style(row,'F6D58A',{bold:true});
  }
  heads.forEach((h,i)=>ws.getColumn(i+1).width=i<1?24:18);
}
$('#xls').onclick=async()=>{
  $('#xlsm').textContent='';
  try{
    await loadXlsx();
    const sales=[],inst=[],pays=[];
    db.sales.forEach(s=>{
      const c=calc(s),it=s.item||'';
      sales.push([s.name,s.phone||'',it,fmt(s.date),s.price,c.total,s.down,c.paid,c.left,c.late,s.months]);
      c.rows.forEach(r=>inst.push([s.name,it,r.i,fmt(r.date),r.amt,r.pd,stLabel[r.st][0]]));
      if(s.down)pays.push([s.name,it,fmt(s.date),s.down,'مقدّم']);
      s.pays.forEach(p=>pays.push([s.name,it,fmt(p.d),p.a,'قسط']));
    });
    const wb=new ExcelJS.Workbook();
    sheet(wb,'الزبائن',['الاسم','الهاتف','المادة','تاريخ البيع','السعر النقدي','بعد التحميل','المقدّم','المدفوع','المتبقي','المتأخر','عدد الأشهر'],sales,[5,6,7,8,9,10],[5,6,7,8,9,10]);
    sheet(wb,'الأقساط',['الاسم','المادة','رقم القسط','تاريخ الاستحقاق','القسط','المدفوع منه','الحالة'],inst,[5,6],[5,6]);
    sheet(wb,'الدفعات',['الاسم','المادة','التاريخ','المبلغ','النوع'],pays,[4],[4]);
    const url=URL.createObjectURL(new Blob([await wb.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    const l=document.createElement('a');l.href=url;l.download='shibr-'+today()+'.xlsx';document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
    toast('تم تنزيل ملف إكسل');
  }catch(e){$('#xlsm').textContent='تعذّر التصدير. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.'}
};
// ===== تمييز زر الشريط السفلي =====
const markTab=g=>document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.go===g));
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)markTab(b.dataset.go)});
$('#rep').addEventListener('close',()=>markTab('home'));markTab('home');

// ===== تحذير قبل البيع لزبون متأخر =====
function warnLate(){
  const c={name:$('#n').value,phone:$('#ph').value};
  const late=c.name.trim()||digits(c.phone)?db.sales.filter(s=>same(s,c)).reduce((n,s)=>n+calc(s).late,0):0;
  $('#warn').textContent=late?`⚠️ انتبه: على هذا الزبون أقساط متأخرة بمبلغ ${money(late)}`:'';
}
['n','ph'].forEach(i=>$('#'+i).addEventListener('input',warnLate));
$('#save').addEventListener('click',warnLate);
// ===== التراجع عن الحذف =====
let gone=null,ut;
$('#list').addEventListener('click',e=>{
  const b=e.target.closest('[data-act=del]');if(!b)return;
  const id=b.closest('.sale').dataset.id;if(armed!==id)return;
  const at=db.sales.findIndex(x=>x.id===id);gone={s:db.sales[at],at};
  $('#undobar span').textContent='حُذف بيع '+gone.s.name;$('#undobar').hidden=false;
  clearTimeout(ut);ut=setTimeout(()=>{$('#undobar').hidden=true;gone=null},8000);
},true);
$('#undobar button').onclick=()=>{if(!gone)return;db.sales.splice(gone.at,0,gone.s);gone=null;$('#undobar').hidden=true;save();render();toast('تمت استعادة البيع')};