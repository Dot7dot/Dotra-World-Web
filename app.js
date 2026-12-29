const $=id=>document.getElementById(id)
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}

/* ── 流量偵測（Umami）。被擋掉或還沒載入時什麼都不做，不影響網站。
   once：同一次進站只記一次，省免費額度。 ── */
const track=(name,data)=>{try{window.umami?.track(name,data)}catch{}}
const seen=new Set()
const once=(name,data)=>{const k=name+JSON.stringify(data??'');if(!seen.has(k)){seen.add(k);track(name,data)}}
for(const a of document.querySelectorAll('.top nav a'))a.addEventListener('click',()=>track('選單：'+a.textContent))
document.querySelector('.gate-night').addEventListener('click',()=>track('開始遊玩手機遊戲'))

/* ── 遊戲截圖轉盤。要換圖：改這張表，圖放在 img/。 ── */
const shots=[
  ['shot-1','藍苔森林巨岩頂上的小屋'],
  ['shot-2','把受傷的神秘生物裝進瓶子'],
  ['shot-3','大奇異鳥遺跡'],
  ['shot-4','岩磨沙漠的休息站'],
  ['shot-5','闖進盲蟒的地盤'],
  ['shot-6','水晶螺聚在水邊'],
  ['shot-7','對鰓虎丟出墨比蘑菇'],
  ['shot-8','岩磨沙漠的入口']
]
const STEP=24.4,N=shots.length
const wheel=document.querySelector('.wheel')
const slides=shots.map(([file,text])=>{
  const s=el('div',{className:'slide'},
    el('img',{src:`img/${file}.webp`,alt:text,width:1280,height:720,draggable:false}),
    el('i',{className:'spoke'}))
  $('slides').append(s)
  return s
})
let now=0
function turn(to){
  now=(to%N+N)%N
  slides.forEach((s,i)=>{
    const d=((i-now+N/2)%N+N)%N-N/2           // 離正上方幾格，左負右正
    s.classList.toggle('jump',Math.abs(d-(s.d??d))>N/2)  // 從背面繞過去的那張不要動畫
    s.d=d
    s.style.transform=`rotate(${d*STEP}deg)`
    s.style.visibility=Math.abs(d)>2?'hidden':''
    s.classList.toggle('now',!d)
    s.setAttribute('aria-hidden',d?'true':'false')
  })
  $('caption').textContent=shots[now][1]
}
turn(0)

const calm=matchMedia('(prefers-reduced-motion:reduce)')
let stopped=calm.matches,hover=false,timer
function schedule(){
  clearTimeout(timer)
  if(!stopped)timer=setTimeout(()=>{if(!hover&&!document.hidden&&!$('reader').open)turn(now+1);schedule()},5500)
  $('pause').textContent=stopped?'讓轉盤自己轉':'停下轉盤'
  $('pause').setAttribute('aria-pressed',stopped)
  $('caption').setAttribute('aria-live',stopped?'polite':'off')
}
const by=n=>{turn(now+n);schedule();once('手動翻輪播')}
$('prev').onclick=()=>by(-1)
$('next').onclick=()=>by(1)
$('pause').onclick=()=>{stopped=!stopped;schedule()}
for(const part of [$('slides'),document.querySelector('.dial'),document.querySelector('.wheel .gate')]){
  part.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true})
  part.addEventListener('pointerleave',()=>hover=false)
}
wheel.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))hover=true})
wheel.addEventListener('focusout',()=>hover=false)
wheel.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')by(-1);if(e.key==='ArrowRight')by(1)})
swipe(wheel,by)
schedule()

/* 進入遊戲：先看到手指把按鈕壓下去，再換頁 */
const gate=document.querySelector('.wheel .gate')
gate.addEventListener('click',e=>{
  track('進入 Dotra World')
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  gate.classList.add('pressed')
  setTimeout(()=>location.href=gate.href,280)
})
addEventListener('pageshow',()=>gate.classList.remove('pressed'))

function swipe(node,go,touchOnly){
  let x=null,y
  node.addEventListener('pointerdown',e=>{if(touchOnly&&e.pointerType==='mouse')return;x=e.clientX;y=e.clientY})
  node.addEventListener('pointerup',e=>{
    if(x===null)return
    const dx=e.clientX-x,dy=e.clientY-y;x=null
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)go(dx<0?1:-1)
  })
  node.addEventListener('pointercancel',()=>x=null)
}

/* ── 漫畫。新增一話：圖放 comic/編號/1.webp 起，在這裡加一行。 ── */
const episodes=[
  {id:1,name:'第一話　牙卡美',pages:19,spine:'#f45f58'},
  {id:2,name:'第二話　陷阱',pages:18,spine:'#17615f'},
  {id:3,name:'第三話　演習',pages:24,spine:'#262e8a'}
]
let ep=episodes[0],page=1
const wide=matchMedia('(min-width:801px) and (min-aspect-ratio:1/1)')
const src=(e,n)=>`comic/${e.id}/${n}.webp`
for(const e of episodes){
  const book=el('button',{className:'book',onclick:()=>open(e,1)},
    el('span',{className:'cover'},el('img',{src:`comic/${e.id}/cover.webp`,alt:'',loading:'lazy'})),
    el('b',{textContent:e.name}),el('span',{className:'pages',textContent:`${e.pages} 頁`}))
  book.style.setProperty('--spine',e.spine)
  $('books').append(book)
  $('tabs').append(el('button',{textContent:e.name.split('　')[0],onclick:()=>open(e,1)}))
}
// 寬螢幕：第 1 頁單獨，之後 2-3、4-5 兩頁一起
const first=n=>wide.matches&&n>1?n-n%2:n
const shown=()=>wide.matches&&page>1&&page<ep.pages?[page,page+1]:[page]
function draw(){
  page=first(Math.min(Math.max(page,1),ep.pages))
  const list=shown()
  once('打開漫畫',{話:ep.id})
  if(list.at(-1)===ep.pages)once('讀完漫畫',{話:ep.id})
  $('spread').replaceChildren(...list.map(n=>el('img',{src:src(ep,n),alt:`${ep.name} 第 ${n} 頁`,draggable:false})))
  $('count').textContent=`${list.join('、')} / ${ep.pages} 頁`
  $('seek').max=ep.pages;$('seek').value=page
  $('turnPrev').disabled=page===1
  const last=list.at(-1)===ep.pages
  $('turnNext').disabled=last&&ep===episodes.at(-1)
  $('turnNext').setAttribute('aria-label',last?'下一話':'下一頁')
  ;[...$('tabs').children].forEach((b,i)=>b.setAttribute('aria-pressed',episodes[i]===ep))
  for(const n of [list.at(-1)+1,list.at(-1)+2])if(n<=ep.pages)new Image().src=src(ep,n)
  history.replaceState(null,'',`#comic-${ep.id}-${page}`)
}
function open(e,n){
  ep=e;page=n;draw()
  if(!$('reader').open){$('reader').showModal();document.documentElement.style.overflow='hidden'}
}
function flip(n){
  if(n>0){
    const last=shown().at(-1)
    if(last<ep.pages)page=last+1
    else{const next=episodes[episodes.indexOf(ep)+1];if(!next)return;ep=next;page=1}
  }else{if(page===1)return;page=first(page-1)}
  draw()
}
$('readNow').onclick=()=>{track('馬上閱讀漫畫');open(episodes[0],1)}
$('turnNext').onclick=()=>flip(1)
$('turnPrev').onclick=()=>flip(-1)
$('close').onclick=()=>$('reader').close()
$('reader').addEventListener('close',()=>{document.documentElement.style.overflow='';history.replaceState(null,'','#comic')})
$('seek').oninput=e=>{page=+e.target.value;draw()}
$('reader').addEventListener('keydown',e=>{
  if(e.target===$('seek'))return
  if(e.key==='ArrowLeft'||e.key===' '&&e.target===$('reader'))flip(1)
  if(e.key==='ArrowRight')flip(-1)
})
swipe($('spread'),n=>flip(-n),true)          // 由右往左翻：手指往右撥是下一頁
$('spread').addEventListener('click',e=>{     // 點左半邊往下翻，右半邊往回翻
  if(e.pointerType==='mouse')flip(e.clientX<innerWidth/2?1:-1)
})
wide.addEventListener('change',()=>{if($('reader').open)draw()})
const deep=location.hash.match(/^#comic-(\d+)-(\d+)$/)
if(deep){const e=episodes.find(x=>x.id===+deep[1]);if(e)open(e,+deep[2])}
