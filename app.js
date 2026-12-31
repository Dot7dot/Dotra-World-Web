const $=id=>document.getElementById(id)
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e}

/* ── 流量偵測（Umami）。被擋掉或還沒載入時什麼都不做，不影響網站。
   once：同一次進站只記一次，省免費額度。 ── */
const track=(name,data)=>{try{window.umami?.track(name,data)}catch{}}
const seen=new Set()
const once=(name,data)=>{const k=name+JSON.stringify(data??'');if(!seen.has(k)){seen.add(k);track(name,data)}}
for(const a of document.querySelectorAll('.top nav a')){const name='選單：'+a.textContent;a.addEventListener('click',()=>track(name))}
document.querySelector('.gate-night').addEventListener('click',()=>track('開始遊玩手機遊戲'))
for(const a of document.querySelectorAll('.ig'))a.addEventListener('click',()=>track('追蹤 IG：'+a.querySelector('b').textContent))

/* ── 語言。index.html 裡寫中文，英文寫在同一個標籤的 data-en；
   屬性的英文寫在 data-en-屬性名（例如 data-en-alt）。這支程式裡的字用 L('中文','English')。
   網址加 ?lang=en 可以直接開英文版，其次是上次選的語言，都沒有就是中文。 ── */
let en=false
const L=(zh,english)=>en?english:zh
const words=[]
for(const e of document.querySelectorAll('*'))for(const {name,value} of [...e.attributes]){
  if(name==='data-en')words.push([e,'',e.innerHTML,value])
  else if(name.startsWith('data-en-')){const at=name.slice(8);words.push([e,at,e.getAttribute(at),value])}
}
function speak(to){
  en=to==='en'
  document.documentElement.lang=en?'en':'zh-Hant-TW'
  for(const [e,at,zh,english] of words){if(at)e.setAttribute(at,L(zh,english));else e.innerHTML=L(zh,english)}
  for(const b of $('lang').children)b.setAttribute('aria-pressed',b.value===to)
}
const LANG='dotra-world-lang',query=new URLSearchParams(location.search)
let saved
try{saved=localStorage.getItem(LANG)}catch{}
speak([query.get('lang'),saved].find(v=>v==='zh'||v==='en')??'zh')
$('lang').addEventListener('click',e=>{
  const to=e.target.closest('button')?.value
  if(!to||to===(en?'en':'zh'))return
  speak(to);turn(now);schedule();shelve();if($('reader').open)draw()
  try{localStorage.setItem(LANG,to)}catch{}
  if(query.has('lang')){query.set('lang',to);history.replaceState(null,'','?'+query+location.hash)}
  once('切換語言',{語言:to==='en'?'英文':'中文'})
})

/* ── 遊戲截圖轉盤。要換圖：改這張表，圖放在 img/。[檔名, 中文, 英文] ── */
const shots=[
  ['shot-1','藍苔森林巨岩頂上的小屋','A hut atop Bluemoss Forest’s giant rock'],
  ['shot-2','把受傷的神秘生物裝進瓶子','A hurt, strange creature, safe in a jar'],
  ['shot-3','大奇異鳥遺跡','The Great Kiwi Ruins'],
  ['shot-4','岩磨沙漠的休息站','The rest stop in Grindstone Desert'],
  ['shot-5','闖進盲蟒的地盤','Into the Blind Python’s territory'],
  ['shot-6','水晶螺聚在水邊','Crystal Snails at the water’s edge'],
  ['shot-7','對鰓虎丟出墨比蘑菇','A Mobi Mushroom flies at the Gill Tiger'],
  ['shot-8','岩磨沙漠的入口','The way into Grindstone Desert']
]
const STEP=24.4,N=shots.length
const wheel=document.querySelector('.wheel')
const slides=shots.map(([file])=>{
  const s=el('div',{className:'slide'},
    el('img',{src:`img/${file}.webp`,width:1280,height:720,draggable:false}),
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
    s.firstChild.alt=L(shots[i][1],shots[i][2])
  })
  $('caption').textContent=L(shots[now][1],shots[now][2])
}
turn(0)

const calm=matchMedia('(prefers-reduced-motion:reduce)')
let stopped=calm.matches,hover=false,timer
function schedule(){
  clearTimeout(timer)
  if(!stopped)timer=setTimeout(()=>{if(!hover&&!document.hidden&&!$('reader').open)turn(now+1);schedule()},5500)
  $('pause').textContent=stopped?L('讓轉盤自己轉','Let the wheel spin'):L('停下轉盤','Stop the wheel')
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
  {id:1,name:'第一話　牙卡美',en:'Chapter 1: Yakame',pages:19,spine:'#f45f58'},
  {id:2,name:'第二話　陷阱',en:'Chapter 2: The Trap',pages:18,spine:'#17615f'},
  {id:3,name:'第三話　演習',en:'Chapter 3: The Drill',pages:24,spine:'#262e8a'}
]
let ep=episodes[0],page=1
const wide=matchMedia('(min-width:801px) and (min-aspect-ratio:1/1)')
const src=(e,n)=>`comic/${e.id}/${n}.webp`
for(const e of episodes){
  const book=el('button',{className:'book',onclick:()=>open(e,1)},
    el('span',{className:'cover'},el('img',{src:`comic/${e.id}/cover.webp`,alt:'',loading:'lazy'})),
    el('b'),el('span',{className:'pages'}))
  book.style.setProperty('--spine',e.spine)
  $('books').append(book)
  $('tabs').append(el('button',{onclick:()=>open(e,1)}))
}
// 書名、頁數和閱讀器的分頁，照目前語言寫上去
function shelve(){
  episodes.forEach((e,i)=>{
    const book=$('books').children[i]
    book.querySelector('b').textContent=L(e.name,e.en)
    book.querySelector('.pages').textContent=L(`${e.pages} 頁`,`${e.pages} pages`)
    $('tabs').children[i].textContent=L(e.name.split('　')[0],`Ch. ${e.id}`)
  })
}
shelve()
// 寬螢幕：第 1 頁單獨，之後 2-3、4-5 兩頁一起
const first=n=>wide.matches&&n>1?n-n%2:n
const shown=()=>wide.matches&&page>1&&page<ep.pages?[page,page+1]:[page]
function draw(){
  page=first(Math.min(Math.max(page,1),ep.pages))
  const list=shown()
  once('打開漫畫',{話:ep.id})
  if(list.at(-1)===ep.pages)once('讀完漫畫',{話:ep.id})
  $('spread').replaceChildren(...list.map(n=>el('img',{src:src(ep,n),alt:L(`${ep.name} 第 ${n} 頁`,`${ep.en}, page ${n}`),draggable:false})))
  $('count').textContent=L(`${list.join('、')} / ${ep.pages} 頁`,`${list.join('–')} / ${ep.pages}`)
  $('seek').max=ep.pages;$('seek').value=page
  $('turnPrev').disabled=page===1
  const last=list.at(-1)===ep.pages
  $('turnNext').disabled=last&&ep===episodes.at(-1)
  $('turnNext').setAttribute('aria-label',last?L('下一話','Next chapter'):L('下一頁','Next page'))
  ;[...$('tabs').children].forEach((b,i)=>b.setAttribute('aria-pressed',episodes[i]===ep))
  for(const n of [list.at(-1)+1,list.at(-1)+2])if(n<=ep.pages)new Image().src=src(ep,n)
  history.replaceState(null,'',`#comic-${ep.id}-${page}`)
}
function open(e,n){
  ep=e;page=n;draw()
  if(!$('reader').open){$('reader').showModal();document.documentElement.style.overflow='hidden';guide()}
}
/* 這個瀏覽器第一次打開漫畫：蓋上左右翻頁的指引。照著按、滑、按方向鍵或「知道了」都會收起來。 */
const GUIDE='dotra-comic-guide'
let guided=false
try{guided=!!localStorage.getItem(GUIDE)}catch{}
function guide(){
  if(guided)return
  guided=true
  try{localStorage.setItem(GUIDE,'1')}catch{}
  $('guide').hidden=false
  $('guideOk').focus()
}
$('guideNext').onclick=()=>flip(1)
$('guidePrev').onclick=()=>flip(-1)
$('guideOk').onclick=()=>{$('guide').hidden=true}
function flip(n){
  $('guide').hidden=true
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
$('reader').addEventListener('close',()=>{$('guide').hidden=true;document.documentElement.style.overflow='';history.replaceState(null,'','#comic')})
$('seek').oninput=e=>{page=+e.target.value;draw()}
$('reader').addEventListener('keydown',e=>{
  if(e.target===$('seek'))return
  if(e.key==='ArrowLeft'||e.key===' '&&e.target===$('reader'))flip(1)
  if(e.key==='ArrowRight')flip(-1)
})
let swiped=0
for(const part of [$('spread'),$('guide')])swipe(part,n=>{swiped=Date.now();flip(-n)},true)  // 由右往左翻：手指往右撥是下一頁
$('spread').addEventListener('click',e=>{     // 點左半邊往下翻，右半邊往回翻；放大看細節時和剛撥完時不算
  if((window.visualViewport?.scale??1)>1.01||Date.now()-swiped<400)return
  flip(e.clientX<innerWidth/2?1:-1)
})
wide.addEventListener('change',()=>{if($('reader').open)draw()})
const deep=location.hash.match(/^#comic-(\d+)-(\d+)$/)
if(deep){const e=episodes.find(x=>x.id===+deep[1]);if(e)open(e,+deep[2])}
