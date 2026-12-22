// Every coordinate describes a layer in the shot, in viewport percentages.
// Travel is measured in chapters, and the visitor can always reverse it.
const stages=[...document.querySelectorAll('section')], layers=stages.map(()=>[])
const memories=stages.map(s=>s.querySelector('.memory'))
const media=matchMedia('(max-aspect-ratio:4/5)'), quiet=matchMedia('(prefers-reduced-motion:reduce)')
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const params=new URLSearchParams(location.search)
const embedded=document.documentElement.classList.contains('embedded')
let progress=0
if(embedded){
 addEventListener('message',event=>{
  if(event.source!==parent||event.origin!==location.origin||event.data?.type!=='journey')return
  progress=clamp(event.data.progress)
  tx=event.data.x;ty=event.data.y;schedule()
 })
}
let px=0,py=0,tx=0,ty=0,raf=0
function frame(i,name,kind,wide,phone,opts={}){
 if(embedded&&i<2)return
 const node=document.createElement('div'), video=name.endsWith('.mp4')
 const el=document.createElement(video?'video':'img')
 node.className='layer '+kind
 const path=name.includes('/')?name:'media/'+name+(name.includes('.')?'':'.webp')
 if(video){el.muted=true;el.loop=true;el.playsInline=true;el.preload='auto'}
 else {el.alt='';el.draggable=false}
 el.dataset.slot=name
 if(opts.clip)el.style.clipPath=opts.clip
 if(opts.position)el.style.objectPosition=opts.position
 if(opts.fit)el.style.objectFit=opts.fit
 if(opts.filter)el.style.filter=opts.filter
 if(opts.origin)node.style.transformOrigin=opts.origin
 node.append(el);stages[i].append(node)
 const ink=stages[i].querySelector('[data-print="'+name+'"]')
 if(ink){
  node.classList.add('annotated')
  node.append(ink)
 }
 layers[i].push({node,el,wide,phone,opts,video,path})
 return node
}
const plate=(i,name,z=1.13,position='50% 50%')=>frame(i,name,'base',[50,50,100,100],null,{z,end:z+.08,position,depth:-.25})
const print=(i,n,a,b,start=0,opts={})=>frame(i,n,'print',a,b,{start,depth:1.3,...opts})
const cut=(i,n,a,b,opts={})=>frame(i,n,'cut',a,b,{depth:1.5,...opts})
// These WebPs already have alpha. Keep the original proportions, including
// the open spaces between the strands and the hatchling's flippers.
const detail=(i,n,a,b,opts)=>frame(i,n,'detail',a,b,{depth:2,...opts})
// Let the collage recede as whole pieces before the next location appears.
const depthShots=new Set([4,6,7,8])
// The dance and coast prints cross the edge of the previous photograph
// before the underlying view changes. All three planes follow the scroll.
const overlapping=new Set([6,7])
const art=n=>'art/'+n+'.webp'
plate(0,'paramo',1.04)
const portrait=frame(0,'lucas-cutout','foreground',[16,68,28,70],[22,78,53,50],{fit:'contain',position:'center bottom',depth:.6,dy:-4})
const flora=frame(0,'flora','foreground',[80,81,88,82],[97,89,145,54],{fit:'contain',position:'right bottom',depth:2,dy:-13,dx:-5})
plate(1,'water',1.03,'43% 52%')
frame(1,'titanic','',[76,37,69,103],[77,36,119,78],{fit:'fill',depth:1,dx:14,z:1,end:1.52,origin:'48% 55%'})
// Forest at the waterline. Camera moves past the raft, inside a foliage aperture.
plate(2,'gorge',1.05,'85% 50%')
print(2,'falls',[73,39,28,67,6],[70,61,46,31,-5],.09,{dx:-8,phoneBeat:[-.1,.04,.2,.29]})
print(2,'raft.jpg',[81,69,19,47,11],[70,61,46,31,7],.23,{phoneBeat:[.29,.38,.72,.85]})
const raftLayout=[[30,56,65,0],[26,58,146,0]]
const raftMotion={dy:-7,dx:-2,depth:1.6,aspect:.75}
cut(2,'paddle',...raftLayout,{...raftMotion,clip:'polygon(0 54%,38% 54%,39% 44%,45% 44%,49% 47%,51% 37%,51% 32%,52% 32%,56% 32%,56% 36%,55% 40%,55% 53%,100% 54%,100% 100%,0 100%)'})
for(const outline of ['0 81%,12% 76%,27% 70%,32% 69%,37% 66%,49% 65%,62% 70%,72% 74%,86% 80%,100% 87%,100% 100%,0 100%', '16% 30.7%,17% 29.9%,20% 30.1%,21% 30.6%,51% 33%,52% 31.9%,54.8% 32.6%,55% 33.5%,64% 34%,70% 33.5%,84% 34.3%,87% 35%,86% 37.6%,80% 37.6%,67% 36%,61% 34.8%,54% 34%,52% 35.5%,50% 33.7%,20% 31.3%,17% 31.5%'])
 frame(2,'paddle','',...raftLayout,{...raftMotion,clip:'polygon('+outline+')'})
frame(2,art('canopy'),'', [50,50,100,100],null,{fit:'fill',depth:2,z:1.16,end:1.98})
// An eye-level market. Real people and the original counter overlap the stall.
plate(3,art('stall'),1.06)
print(3,'shop',[74,42,30,74,7],[74,48,40,31,5],.02,{dx:-8,phoneBeat:[-.12,.02,.2,.29]})
print(3,'game',[79,74,35,36,-8],[67,42,54,17,-6],.29,{dx:-10,phoneBeat:[.29,.38,.7,.84]})
const stall=[[27,49,78,0],[29,61,148,0]]
cut(3,'market',...stall,{clip:'inset(0 23% 0 0)',dy:-2,aspect:.75})
frame(3,'market','',...stall,{aspect:.75,clip:'polygon(0 58%,8% 59%,13% 61%,23% 59%,26% 60%,32% 61%,44% 65%,56% 76%,69% 90%,68% 94%,0 100%)',fit:'fill',depth:1.5,dy:-2})
// Keep the margin clear as the necklaces settle around the two prints.
plate(4,'hands.jpg',1.18,'50% 60%')
print(4,'forest.jpg',[78,34,27,61,9],[72,49,43,30,10],.08,{dy:-9})
print(4,'craft',[32,35,51,46,-6],[45,20,76,23,-6],.015,{dy:-5,dx:-2})
detail(4,'loops',[51,79,19,0,19],[31,55,34,0,14],{dy:-9,start:.19,depth:1.8})
detail(4,'collar',[19,82,32,0,-9],[25,44,50,0,-11],{dy:-6,start:.12,depth:2.2})
// A painted wall takes over the frame. The motion insert is Lucas's handprint GIF.
plate(5,'field.jpg',1.16,'65% 50%')
print(5,'mural.jpg',[15,45,29,87,-6],[20,25,49,45,-6],.02,{dy:-6})
print(5,'paint.mp4',[81,31,30,60,7],[73,20,51,37,7],.10,{dy:-7,position:'66% 50%'})
cut(5,'paint.jpg',[39,80,74,77],[18,61,142,47],{dy:-6,depth:1.7,phoneHeight:true})
print(5,'friends.jpg',[76,66,42,40,-6],[70,42,53,18.5,-6],.23,{whole:true,dy:-6})
// Set the vintage prints against the shoreline, with the two original
// dance cutouts in front. The beach carries through to the hatchling.
plate(6,'shore.jpg',1.1,'center 62%')
print(6,'festival',[25,34,31,57,-7],[28,24,40,28,-5],.015,{position:'50% 60%',dy:-8,phoneBeat:[-.2,-.05,.12,.22]})
print(6,'boat',[47,27,16,42,4],[75,22,32,29,6],.05,{dy:-6,phoneBeat:[-.16,0,.12,.22]})
print(6,'red',[77,23,39,36,5],[58,22,68,23,4],.105,{whole:true,dy:-5,phoneBeat:[.22,.32,.66,.8]})
cut(6,'dress',[14,62,56,112],[21,63,107,73],{start:.08,dy:-6,depth:1.75,grounded:true})
cut(6,'dance',[74,80,67,69,-3],[66,56,96,32,-3],{start:.19,dy:-7,depth:2,limitHeight:true})
plate(7,'coast',1.08,'30% 50%')
print(7,'almejal.png',[78,42,27,70,7],[30,25,44,32,-7],.025,{position:'50% 47%',dy:-6})
print(7,'pack.jpg',[56,59,19,44,-9],[75,28,38,23,8],.15,{dy:-7})
detail(7,'hatchling',[0,0,38,0],[0,0,48,0],{start:.07,dy:-6,depth:2,anchor:true})
plate(8,art('ocean'),1.04)
frame(8,art('breach'),'', [48,47,82,85],[53,39,139,62],{fit:'contain',position:'center bottom',depth:.75,rise:true})
frame(8,art('swell'),'', [50,71,110,74],[50,73,130,64],{fit:'fill',depth:1.8,dy:-7})
plate(9,'canoe',1.04,'51% 64%')
// Leave the final photograph intact. Reveal its original sky above the fire.
frame(10,'sky','',[50,50,100,100],null,{fit:'cover',position:'50% 15%',background:true})
frame(10,'sky','',[50,50,100,100],null,{fit:'contain',origin:'50% 70%',sky:true})
const h=document.querySelector('h1'),bio=stages[0].querySelector('p'),title=document.querySelector('.title')
function layoutLayer(l){
  let [x,y,w,h,a=0]=media.matches&&l.phone?l.phone:l.wide
  l.angle=a
  const ratio=innerWidth/innerHeight
  const aspect=l.opts.aspect||l.el.naturalWidth/l.el.naturalHeight
  if(l.node.classList.contains('detail')||l.opts.whole){
    if(!aspect)return
    const limit=l.opts.anchor?(media.matches?40:59):31
    h=Math.min(l.opts.whole?h:limit,w*ratio/aspect)
    w=h*aspect/ratio
    if(l.opts.anchor){x=w/2-3;y=105-h/2}
  }else if(aspect&&l.opts.phoneHeight&&media.matches){
    w=h*aspect/ratio
  }else if(aspect&&(l.opts.aspect||l.node.classList.contains('cut'))){
    // Keep the dancers below the handwritten margin even on extra-wide screens.
    h=Math.min(w*ratio/aspect,l.opts.limitHeight?h:172)
    w=h*aspect/ratio
    if(h/2+y<104&&(l.opts.start==null||l.opts.grounded)){h=2*(104-y);w=h*aspect/ratio}
  }
  Object.assign(l.node.style,{width:w+'%',height:h+'%',left:x-w/2+'%',top:y-h/2+'%'})
}
function layout(){layers.flat().forEach(layoutLayer)}

// Fetch only on approach. A slow request never occupies a decode slot, and
// a change of direction gives the newly visible chapter first priority.
const started=new Set(), decoding=[]
let slotsInUse=0, focus=0
function drain(){
 while(slotsInUse<2&&decoding.length){
  decoding.sort((a,b)=>Math.abs(a.i-focus)-Math.abs(b.i-focus))
  const {el,show}=decoding.shift()
  slotsInUse++
  el.decode().then(show,el.onerror).finally(()=>{
   slotsInUse--;drain()
  })
 }
}
function prepare(i,layer){
 const {el,node,path,video}=layer
 const show=()=>{
  if(layer.el!==el)return
  if(layer.wide)layoutLayer(layer)
  if(!quiet.matches&&node.matches('.print')&&stages[i].style.visibility==='visible'&&Number(node.style.opacity)>0){
   node.classList.add('arriving')
   node.addEventListener('animationend',()=>node.classList.remove('arriving'),{once:true})
  }
  node.classList.add('ready')
  schedule()
 }
 if(video){
  el.addEventListener('loadeddata',show,{once:true})
  el.src=path
  return
 }
 el.decoding='sync'
 el.fetchPriority=i===focus?'high':'low'
 el.onload=()=>{decoding.push({i,el,show});drain()}
 const name=path.split('/').pop().split('.')[0]
 if(node.classList.contains('cut'))el.style.maskImage='url("web/'+name+'-mask.png")'
 // The small transparent details and portrait scene are already web sized.
 let useWeb=i>=2&&!node.classList.contains('detail')&&name!=='shore'
 const artId=path.startsWith('art/')?path.slice(4,-5):null
 let fallback=!!artId
 el.onerror=()=>{
  if(layer.el!==el)return
  if(useWeb){useWeb=false;el.src=path;return}
  if(fallback){fallback=false;originalLayer(el,artId);return}
  // A missing print or optional foreground is omitted, never empty paper.
  node.hidden=true
  schedule()
 }
 if(artId&&!availableArt.includes(artId)){useWeb=false;el.onerror()}
 else el.src=useWeb?'web/'+name+'.webp':path
}
function warm(i){
 if(!layers[i]?.length||started.has(i))return
 started.add(i)
 for(const layer of layers[i])prepare(i,layer)
 const edge=curtains[i]
 if(edge)prepare(i,{node:edge,el:edge.firstChild,path:edge.dataset.path})
}
function hasPlate(i){
 const shot=layers[i]
 if(!shot?.length)return false
 if(!shot[0].node.classList.contains('ready'))return false
 // Keep the previous shot until the canyon or the breach can paint as a whole.
 return (i!==1&&i!==8)||shot.every(({node})=>node.hidden||node.classList.contains('ready'))
}
let lastReady=null
function playableTime(target){
 focus=Math.min(stages.length-1,Math.floor(target+.36))
 warm(focus)
 warm(focus-1)
 if(!embedded||target>1.95)warm(focus+1)
 if(!hasPlate(focus)){
  // The transparent embed leaves the real canyon visible on a cold jump.
  // On a later jump retain the last complete composition, even while paused.
  return lastReady
 }
 // A fast seek can skip the outgoing scene entirely. Never blend over black.
 const t=focus>(embedded?2:0)&&!hasPlate(focus-1)?Math.max(target,focus+.06):target
 lastReady=t
 return t
}
function draw(value){
 const t=playableTime(value*10.85),still=quiet.matches
 if(t===null)return
 // Same staggered dissolve as About, over the first chapter's overlap.
 const crossing=clamp((t-.64)/.42)
 const fade=(start,end)=>ease((crossing-start)/(end-start))
 stages.forEach((section,i)=>{
  const local=t-i, prev=i===0?1:ease((local+.36)/.42)
  const active=(!embedded||i>=2)&&local>=-.36&&(local<1.06||i===10)
  if(!active){
   if(section.style.visibility==='hidden')return
   section.style.visibility='hidden'
   section.inert=true
   if(curtains[i])curtains[i].hidden=true
   for(const layer of layers[i])if(layer.video)layer.el.pause()
   return
  }
  section.style.visibility='visible'
  const inert=prev<.5||local>=.85
  if(section.inert!==inert)section.inert=inert
  const p=still?.51:clamp((local+.2)/1.18)
  const note=memories[i]
  if(note){
   // Let the people and photographs arrive before the writing. Reverse the
   // same movement when the visitor scrolls back up through the album.
   const dancing=media.matches&&i===6
   const enter=still?1:dancing?ease((local-.07)/.16):ease((local-.015)/.26)
   const leave=still?0:dancing?ease((local-.65)/.14):ease((local-.66)/.23)
   // Keep the paper opaque as it slides past the dancers, clear of the arrow.
   note.style.opacity=dancing?1:enter*(1-leave)
   note.style.setProperty('--lift',1-enter-leave)
   note.style.setProperty('--drift',still?0:p-.5)
  }
  const open=still?+(prev>.5):depthShots.has(i)?ease((local+.23)/.29):prev
  const k=(1-open)*100
  if(i===1)section.style.opacity=fade(.14,.5)
  else reveal(section,i,k)
  for(const l of layers[i]){
   const {node,opts:o,el}=l
   // On phones, pass the prints through the same space one at a time.
   // Keep their travel below the headlines and above the taped note.
   if(media.matches&&o.phoneBeat){
    const [start,arrived,leave,end]=o.phoneBeat
    const enter=ease((local-start)/(arrived-start)), exit=ease((local-leave)/(end-leave))
    const shift=still?0:1-enter-exit
    node.style.opacity=enter*(1-exit)
    node.style.transform='translate3d('+shift*16+'vw,'+shift*3+'vh,0) rotate('+(l.angle+shift*6)+'deg)'
    continue
   }
   const paper=node.classList.contains('print')
   const carry=!still&&overlapping.has(i)&&paper
   const r=still||o.start==null?1:carry?ease((local+.36-o.start)/.38):ease((p-o.start)/.24)
   const d=o.depth??1
   // Keep the overlapping market portrait and counter together as a single plate.
   let leaving=!still&&i!==3&&depthShots.has(i+1)&&!node.classList.contains('base')
    ?ease((local-.64-Math.max(0,2-d)*.04)/.225):0
   let x=(o.dx||0)*(p-.5)+(still?0:px*d), y=(o.dy||0)*(p-.5)+(still?0:py*d)
   if(node===portrait||node===flora){
    leaving=node===portrait?fade(.5,.71):fade(.52,.8)
    if(!still)x+=leaving*(node===portrait?-3:8)
   }else y+=leaving*d*(o.anchor?1.6:-1.6)
   if(!still&&i!==8&&depthShots.has(i)&&node.classList.contains('base')){
    y+=(1-open)*(i===4?7:-3.5)
   }
   if(!still&&o.start!=null){
    if(carry){
     x+=(1-r)*l.angle*.75
     y+=(1-r)*95
    }else if(depthShots.has(i)){
     // Small, staggered changes of depth instead of throwing each photo
     // across the frame. The hand stays attached to the lower left edge.
     x+=(1-r)*(o.anchor?-4:l.angle*.4)
     y+=(1-r)*(4+3*d)
    }else{x+=(1-r)*(l.angle>0?38:-32);y+=78*(1-r)}
   }
   let z=(o.z||1)+((o.end||o.z||1)-(o.z||1))*p
   if(i===2&&o.depth===2)z+=1.9*(1-open)+(media.matches?.21:0)
   if(o.rise){y+=still?0:52*(1-ease(p/.54))+42*ease((p-.62)/.32);z=.88+.14*ease(p/.7)}
   if(o.sky){z=still?1:1+(media.matches?.49:1.18)*(1-ease(p/.84));x=y=0}
   if(o.background){z=1.04;x=y=0}
   if(!still&&paper&&depthShots.has(i+1)){
    const lift=ease((local-.65)/.43)
    y-=lift*(84+l.angle)
    x-=lift*l.angle*.85
    leaving=ease((lift-.7)/.3)
   }
   node.style.opacity=overlapping.has(i)&&node.classList.contains('base') ? open : (carry?1:r)*(1-leaving)
   node.style.transform='translate3d('+x+'vw,'+y+'vh,0) rotate('+(l.angle*(2-r))+'deg) scale('+z+')'
   if(l.video){if(!still&&r>.03&&!document.hidden){if(el.paused)el.play().catch(()=>{})}else el.pause()}
  }
 })
 if(embedded)return
 const q=still?+(t>.34):ease((t-.35)/.12)
 h.style.opacity=still?1-q:1-ease((t-.21)/.13);bio.style.opacity=q*(1-fade(.02,.25));bio.style.transform='translateX(-50%)'
 const shade=1-ease((t-1.26)/.36);title.style.opacity=shade*fade(.7,.95);stages[1].style.setProperty('--shade',shade)
}
// Only the rock and painted wall have passing foreground strips.
const curtains={}
for(const [key,src,position] of [[3,'falls.webp','2% 50%'],[5,'mural.jpg','0 50%']]){
 const edge=document.createElement('div'),detail=new Image();edge.append(detail)
 detail.alt='';edge.dataset.path='media/'+src;edge.className='curtain'
 detail.style.objectPosition=position;edge.hidden=true
 document.getElementById('stage').append(edge)
 curtains[key]=edge
}
function reveal(section,i,k){
 const edge=curtains[i]
 if(overlapping.has(i)){
  section.style.background='transparent'
  section.style.opacity=quiet.matches?1-k/100:1
  return
 }
 if(depthShots.has(i)){
  section.style.opacity=1-k/100
  return
 }
 let mask='none',clip='none'
 const passing=k>0&&k<100&&edge?.classList.contains('ready')
 if(edge)edge.hidden=!passing
 if(k>=100)clip='inset(100% 0 0)'
 else if(passing){
  const x=1.56*k-28
  edge.style.transform='translate3d('+x+'vw,0,0) rotate(4deg)'
  clip='inset(0 0 0 '+x+'%)'
 }else if(k>0&&i===2){
  const radius=(100-k)*1.42-24
  mask='radial-gradient(ellipse farthest-corner at 38% 54%,black '+radius+'%,transparent '+(radius+24)+'%)'
 }else if(k>0){
  const line=1.48*(100-k)-24
  mask='linear-gradient('+(i===9?'to bottom':'to top')+',black '+line+'%,transparent '+(line+24)+'%)'
 }
 section.style.maskImage=mask
 section.style.clipPath=clip
}
function update(){
 raf=0;px+=(tx-px)*.14;py+=(ty-py)*.14
 draw(embedded?(1.64+progress*9.21)/10.85:clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)))
 if(Math.abs(tx-px)+Math.abs(ty-py)>.003)schedule()
}
function schedule(){if(!raf)raf=requestAnimationFrame(update)}
quiet.addEventListener('change',schedule)
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',()=>{layout();schedule()})
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!quiet.matches){tx=(e.clientX/innerWidth-.5)*1.1;ty=(e.clientY/innerHeight-.5)*.8;schedule()}})
document.addEventListener('visibilitychange',schedule)
window.addEventListener('load',()=>{layout();schedule()})
layout()
if(params.has('p'))scrollTo(0,clamp(Number(params.get('p')))*(document.documentElement.scrollHeight-innerHeight))
update()
if(embedded)parent.postMessage({type:'journey-ready'},location.origin)

// Drop a local film over the current chapter to audition a moving print.
// Object URLs live only in this tab. No network or photo library access.
const slots={2:'falls',3:'game',4:'craft',5:'paint.mp4',6:'red',7:'almejal.png'}
const replacements=new Map()
addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()})
addEventListener('drop',e=>{
 e.preventDefault()
 const file=e.dataTransfer.files[0]
 if(!file?.type.startsWith('video/'))return
 const i=Math.round(scrollY/(document.documentElement.scrollHeight-innerHeight)*10.85)
 const layer=layers[i]?.find(l=>l.el.dataset.slot===slots[i]&&slots[i])
 if(!layer)return
 const clip=document.createElement('video'),url=URL.createObjectURL(file)
 clip.muted=clip.loop=clip.playsInline=true
 clip.style.cssText=layer.el.style.cssText
 clip.dataset.slot=slots[i]
 clip.onloadeddata=()=>{
  const old=replacements.get(i)
  layer.el.replaceWith(clip)
  layer.node.hidden=false
  layer.node.classList.add('ready')
  if(old)URL.revokeObjectURL(old)
  layer.el=clip;layer.video=true;replacements.set(i,url);schedule()
 }
 clip.onerror=()=>URL.revokeObjectURL(url)
 clip.src=url
})
