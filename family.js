const endpoint='https://ydpyjrnpdocxpqudkykf.supabase.co/functions/v1/family'
const base='/gan-chemistry-august-review/'
const $=s=>document.querySelector(s)
const book=$('#book'),login=$('#login'),keyInput=$('#key'),viewer=$('#viewer'),photo=$('#photo')
const esc=x=>String(x??'').replace(/[<>&"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const labels={ok:'答对了',wrong:'需订正',blank:'待补答',symbol:'符号或条件',unclear:'待核对',partial:'需补全',corrected:'订正通过',revise:'订正待完善',passed:'独立过关',retry:'再练一次'}
const text=new TextEncoder(),root='0'.repeat(64)
const digest=b=>crypto.subtle.digest('SHA-256',b)
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const fmt=d=>d==='undated'?'日期待核':Number(d.slice(5,7))+' 月 '+Number(d.slice(8))+' 日'
const qname=q=>/^\d/.test(q)?'第 '+q+' 题':'独立过关'
const star='<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 1C13.8 8.6 15.4 10.2 23 12 15.4 13.8 13.8 15.4 12 23 10.2 15.4 8.6 13.8 1 12 8.6 10.2 10.2 8.6 12 1"/></svg>'
const arrow='<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 4 6 6-6 6"/></svg>'
const cats={original:'小测原图',partial:'原答局部',marked:'老师批改',correction:'学生订正'}
let family,profile,dates=[],day,tab='skills',picked='',ticket=0,photos=new Map(),assets=[],imageJob,urls=[]
if(location.pathname!==base||location.hash||location.search)try{history.replaceState(null,'',base)}catch{}
const toggle=show=>{keyInput.type=show?'text':'password';$('#reveal').textContent=show?'隐藏':'显示'}
$('#reveal').onclick=()=>toggle(keyInput.type==='password')
if(!crypto.subtle)$('#error').textContent='请在支持安全连接的新版浏览器中打开。'
else if(window.top!==window.self)$('#error').textContent='请直接打开成长册网址。'
else $('#open').disabled=false
async function get(id,f,signal){
 if(!/^[a-f0-9]{64}$/.test(id))throw Error('invalid')
 const res=await fetch(endpoint,{method:'POST',body:'R'+f.proof+id,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal})
 if(res.status===404)throw Error('missing')
 if(!res.ok)throw Error('unavailable')
 const data=new Uint8Array(await res.arrayBuffer())
 return crypto.subtle.decrypt({name:'AES-GCM',iv:data.subarray(0,12),additionalData:text.encode(id)},f.key,data.subarray(12))
}
$('#enter').onsubmit=async ev=>{
 ev.preventDefault()
 const code=keyInput.value.toUpperCase().replace(/[\s-]/g,'')
 const err=$('#error')
 if(!/^[0-9A-HJKMNP-TV-Z]{24}$/.test(code)){err.textContent='请粘贴完整的 24 位家庭访问码。';return}
 const t=++ticket,ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),45000)
 $('#open').disabled=true;$('#open').textContent='正在打开…';err.textContent=''
 try{
  const f={proof:hex(await digest(text.encode('read:v1:'+code))),key:await crypto.subtle.importKey('raw',await digest(text.encode('crypt:v1:'+code)),{name:'AES-GCM'},false,['decrypt'])}
  const data=JSON.parse(new TextDecoder().decode(await get(root,f,ctl.signal)))
  if(t!==ticket)return
  if(data.v!==1||!Array.isArray(data.skills)||data.lit!==data.skills.length)throw Error('invalid')
  family=f;profile=data;dates=Object.keys(data.days).sort().reverse();day=dates[0];photos.clear()
  for(const d of dates)for(const k in cats)for(const obj of data.days[d][k])photos.set(obj.ref,obj)
  keyInput.value='';toggle(false)
  const rank=s=>(s.key==='heat'&&s.events.some(([d,q])=>clips(d,q))?3000:0)+s.events.reduce((v,[d,q])=>v+(clips(d,q)?500:0)+(full(d,q)?5:0),0)+(s.events.some(e=>['symbol','wrong'].includes(e[2]))?15:0)
  const best=[...profile.skills].sort((a,b)=>rank(b)-rank(a))[0]
  picked=best?.key||'';tab=best?'skills':'days'
  render();login.hidden=true;$('#leave').hidden=book.hidden=false
  window.scrollTo(0,0)
 }catch(e){
  if(t!==ticket)return
  err.textContent=e.message==='missing'?'没有找到这个访问码，请核对后重试。':'未能打开成长册，请检查网络后重试。'
 }finally{clearTimeout(timer);$('#open').disabled=false;$('#open').innerHTML='打开成长册 <span aria-hidden="true">→</span>'}
}
function leave(){
 ++ticket;clearImage();viewer.close();keyInput.value='';toggle(false);profile=family=day=null
 photos.clear();dates=[];picked='';book.replaceChildren();login.hidden=false;book.hidden=$('#leave').hidden=true
 $('#error').textContent='';window.scrollTo(0,0)
}
$('#leave').onclick=leave
window.addEventListener('pagehide',leave)
function clips(d,q){
 const a=profile.days[d]
 return a&&[...a.original,...a.partial].find(x=>x.clips[q])
}
function full(d,q){
 return profile.days[d]?.original.find(x=>!(x.caption.includes('第 9 至 11')&&parseInt(q)<9)&&!(x.caption.includes('第 1 至 10')&&parseInt(q)>10))
}
function buttonImg(a,title,src,cls=''){
 return `<button type="button" class="pic ${cls}" data-img="${esc(a.ref)}" data-title="${esc(title)}"><img alt="${esc(title)}" loading="lazy" src="${esc(src||a.thumb)}"><span>${esc(title)} ${arrow}</span></button>`
}
const tag=s=>`<span class="result ${esc(s)}">${esc(labels[s]||'待核对')}</span>`
function practice(s){
 const all=[...s.events].reverse()
 const withPhoto=([d,q,status])=>!['corrected','revise','retry','passed'].includes(status)&&(clips(d,q)||full(d,q))
 const events=all.filter(withPhoto),other=all.filter(e=>!withPhoto(e))
 const rows=other.map(([d,q,status])=>{
  const fix=['corrected','revise'].includes(status)
  const detail=fix?(q+' 题订正'):qname(q)
  const note=!fix&&profile.days[d]?.items.find(i=>i.q===q)?.note
  const label=`<span><b>${fmt(d)}</b>　${esc(detail)}</span>${tag(status)}`
  if(fix||!profile.days[d])return `<div class="otherline">${label}</div>`
  return `<button class="otherline" data-day="${d}">${label}${arrow}</button>${note?`<p class="remark">${esc(note)}</p>`:''}`
 }).join('')
 const acted=all.filter(e=>['ok','symbol','wrong','retry','passed'].includes(e[2]))
 const chain=[]
 for(const d of new Set(acted.map(e=>e[0]))){
  if(acted.some(e=>e[0]===d&&!['ok','passed'].includes(e[2])))break
  chain.push(d)
 }
 const progress=(chain.length>=2?'最近 '+chain.length+' 次都答对了':chain.length?'最近一次答对了':'')
 return `<section class="focus" id="detail"><div class="section-top"><div><p class="eyebrow">${esc(s.module)}</p><h2>${esc(s.title)}</h2></div><button data-skip>换个技能 ${arrow}</button></div>${progress?`<p class="win">${star}${progress}</p>`:''}<div class="history">${events.map(([d,q,status])=>{
  const whole=full(d,q),crop=clips(d,q),im=crop||whole
  const a=profile.days[d];const note=a?.items.find(i=>i.q===q)?.note?.replace(/^错误：?【(?:符号|错因)】/,'')
  const title=crop?(a.partial.includes(crop)?'放大原答局部':'查看整张原卷'):'查看当天原图'
  return `<div class="step">
    <div class="evhead"><b>${fmt(d)}</b><span>${esc(qname(q))}</span>${tag(status)}</div>
    ${note?`<p class="remark">${esc(note)}</p>`:''}
    ${im?buttonImg(im,title,crop?.clips[q],crop?'clip':'paper'):'<p class="hint">这道题暂时没有原图</p>'}
    ${a?`<button class="jump" data-day="${d}">查看当天小测与批改 ${arrow}</button>`:''}
    </div>`}).join('')}</div>${rows?`<div class="others"><h3>${events.length?'其他日期的记录':'小测记录'}</h3><p class="hint">这些记录暂时没有对应的原答照片。</p>${rows}</div>`:''}</section>`
}
function skills(){
 const list=profile.skills
 if(!list.length)return '<p class="empty">有了独立答对的记录，技能就会在这里点亮。</p>'
 const groups=[...new Set(list.map(s=>s.module))]
 return `<div class="layout"><div id="allskills" class="all"><h2>已点亮的技能</h2>${groups.map(m=>`<section><h3>${esc(m)}</h3><div class="chips">${list.filter(s=>s.module===m).map(s=>`<button data-skill="${esc(s.key)}" aria-pressed="${s.key===picked}">${star}${esc(s.title)}</button>`).join('')}</div></section>`).join('')}</div>${practice(list.find(s=>s.key===picked))}</div>`
}
function answer(i){
 const eq=i.eq
 return `<li><div class="evhead"><span class="qn">${esc(qname(i.q))}</span><b>${esc(i.label)}</b>${tag(i.s)}</div>
 ${i.note?`<p class="remark">${esc(i.note)}</p>`:''}
 ${eq?`<p class="equation">${esc(eq[0])}<span class="reaction"><small>${esc(eq[1])}</small>${eq[3]==='rev'?'⇌':'＝'}</span>${esc(eq[2])}</p>`:i.answer?`<p class="remark">参考答案　${esc(i.answer)}</p>`:''}</li>`
}
function diary(){
 if(!dates.length)return '<p class="empty">小测收录后，原图和批改会按日期放在这里。</p>'
 const a=profile.days[day]
 const pictured=d=>Object.keys(cats).some(k=>profile.days[d][k].length)

 return `<section class="diary"><div class="dates"><label for="date">小测日期</label><select id="date">${dates.map(d=>`<option value="${d}" ${d===day?'selected':''}>${d==='undated'?'':d.slice(0,4)+' 年 '}${fmt(d)}${pictured(d)?' · 有图':''}</option>`).join('')}</select></div>
 <div class="daynav">${dates.map(d=>`<button data-day="${d}" aria-pressed="${day===d}">${fmt(d).replaceAll(' ','')}${pictured(d)?'<small>有图</small>':''}</button>`).join('')}</div>
 <div class="sheets">${['original','marked','correction'].map(k=>{
   const list=k==='original'?[...a.original,...a.partial]:a[k]
   const hint=k==='original'?'暂时没有小测原图':k==='marked'?(a.items.length?'批改结果见下方逐题记录':'暂时没有批改图'):(a.received?'已收到订正，暂时没有照片':'暂无订正照片')
   return `<section><h3>${cats[k]}</h3>${list.map(obj=>buttonImg(obj,obj.caption&&obj.caption!==cats[k]?obj.caption:'放大查看'+cats[k])).join('')||`<div class="placeholder">${hint}</div>`}</section>`
 }).join('')}</div>
 ${a.items.length?`<div class="items"><h2>逐题批改</h2><ul>${a.items.map(answer).join('')}</ul></div>`:'<p class="empty">这天的小测已登记，暂无逐题批改记录。</p>'}</section>`
}
function render(){
 book.innerHTML=`<section class="cover hero"><div class="cover-copy"><h1>${esc(profile.name)}<span>${esc(profile.grade)} · 化学</span></h1><p class="count"><strong>${profile.lit}</strong>项技能已点亮 ${star}</p></div><img class="lab" src="${base}family-lab.svg" alt=""></section>
 <nav id="switch" aria-label="查看内容"><button aria-pressed="${tab==='skills'}" data-tab="skills">点亮的技能</button><button aria-pressed="${tab==='days'}" data-tab="days">每日小测</button></nav>
 ${tab==='skills'?skills():diary()}`
 if(tab==='days'&&dates.length){
   const b=$('.daynav button[aria-pressed=true]');b.parentElement.scrollLeft=b.offsetLeft-b.parentElement.offsetWidth/2+b.offsetWidth/2
   $('#date').onchange=e=>{day=e.target.value;render()}
 }
}
book.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.img){show(d.img,d.title);return}
 if('skip' in d){$('#allskills').scrollIntoView();return}
 let target='#switch'
 if(d.tab)tab=d.tab
 if(d.skill){picked=d.skill;target='#detail'}
 if(d.day){day=d.day;tab='days'}
 render();$(target).scrollIntoView({block:'start'})
}
function clearImage(){
 imageJob?.abort();imageJob=null;photo.removeAttribute('src');photo.alt='';photo.hidden=true;photo.className=''
 $('#vname').textContent='';$('#vbottom').replaceChildren();$('#loading').textContent=''
 for(const url of urls)URL.revokeObjectURL(url)
 urls=[]
}
function objectURL(blob){const url=URL.createObjectURL(blob);urls.push(url);return url}
async function original(a,signal){
 const chunks=[]
 for(const id of a.ids)chunks.push(await get(id,family,signal))
 const blob=new Blob(chunks,{type:a.mime})
 if(hex(await digest(await blob.arrayBuffer()))!==a.dig)throw Error('图片验证失败')
 return blob
}
async function show(ref,title){
 const a=photos.get(ref);if(!a)return
 clearImage();const job=imageJob=new AbortController(),signal=job.signal
 $('#vname').textContent=title;$('#loading').textContent='正在读取照片…';$('#zoom').disabled=true;$('#zoom').textContent='放大';viewer.showModal()
 try{
  const blob=a.preview?new Blob([await get(a.preview,family,signal)],{type:'image/jpeg'}):await original(a,signal)
  if(signal.aborted)return
  const url=objectURL(blob);photo.src=url;photo.alt=title
  await photo.decode();if(signal.aborted)return
  $('#loading').textContent='';photo.hidden=false;$('#zoom').disabled=false
  const canvas=$('.canvas');canvas.scrollTop=canvas.scrollLeft=0
  const bottom=$('#vbottom')
  function installLink(u){
    const link=document.createElement('a');link.textContent='打开原图';link.href=u;link.target='_blank';link.rel='noopener noreferrer';bottom.replaceChildren(link)
  }
  if(a.preview){
    const b=document.createElement('button');b.textContent='载入原图（大文件）';bottom.append(b)
    b.onclick=async()=>{b.disabled=true;b.textContent='正在读取原图…'
     try{const img=await original(a,signal);if(!signal.aborted)installLink(objectURL(img))}
     catch{b.disabled=false;b.textContent='重试载入原图'}}
  }else installLink(url)
 }catch{if(!signal.aborted)$('#loading').textContent='图片未能打开，请关闭后重试。'}
}
$('#close').onclick=()=>viewer.close()
viewer.addEventListener('close',clearImage)
$('#zoom').onclick=photo.onclick=()=>{
 const on=photo.classList.toggle('zoomed');$('#zoom').textContent=on?'缩小':'放大'
 if(!on){$('.canvas').scrollTop=0;$('.canvas').scrollLeft=0}
}
