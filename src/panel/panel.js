const {resetBrowser,filterApps,closeFolder,warm,paintPanel}=(()=>{
 const {browserRoot,browseHeader,categoryTools,modes,sheets,firstPage,nextPage,groups,alphabet,rows,listScroll,letters,dots,detail,folderName,flights,backToApps}=el
 const {native,art}=assets
 const pages=[firstPage,nextPage,groups,alphabet],buttons=[...modes.querySelectorAll('button')]
 const pill=modes.firstElementChild,chrome=[dots,categoryTools,letters]
 const modeFor=i=>Math.max(0,i-1)
 let current=0,home=0,selected=0,revision=0,moving,morph=0,opened,closing=false
 const loaded=new Map()
 function warm(key){
  if(!loaded.has(key)){
   const image=new Image()
   const src=art[key]
   image.src=src
   const ready=image.decode().then(()=>{
    if(key==='catalog')surface.style.setProperty('--catalog','url('+image.src+')')
    else if(src===art.second)nextPage.style.backgroundImage='url('+image.src+')'
   }).catch(error=>{if(src===art[key])loaded.delete(key);throw error})
   loaded.set(key,ready)
  }
  return loaded.get(key)
 }
 function intent(node,key){
  node.onpointerenter=node.onfocus=()=>warm(key)
 }
 function erase(){
  glows.clear();ctx.clearRect(0,0,1000,721)
  paths=regions=[]
 }
 function lightBoxes(boxes){
  regions=boxes
  paths=boxes.map(([x,y,w,h])=>outline(x,y,w,h,continuous(w,h,w*.22),new Path2D()))
 }
 function restoreLight(){
  erase()
  if(current===0){regions=assets.regions.boxes;paths=outlines}
  if(current===1)lightBoxes(Array.from({length:40},(_,i)=>[47+i%8*119,97.4+Math.floor(i/8)*117.8,73,73,0]))
  if(current===2)lightBoxes(native.folders.slice(1).map(f=>[...f.anchor,1]))
 }
 function icon(i,size){
  const node=document.createElement('i')
  node.className='appIcon'
  Object.assign(node.style,{width:px(size),height:px(size),backgroundSize:px(size*11)+' '+px(size*8),backgroundPosition:px(-(i%11)*size)+' '+px(-Math.floor(i/11)*size)})
  return node
 }
 function renderList(){
  rows.style.height=px(native.height)
  const sections=new Map()
  for(const [item,x,y] of native.list){
   const heading=typeof item==='string'
   const row=document.createElement(heading?'b':'div')
   Object.assign(row.style,{left:px(x),top:px(y)})
   if(heading){sections.set(item,y);row.textContent=item}
   else row.append(icon(item,40),assets.names[item])
   rows.append(row)
  }
  let marked,target
  function mark(letter){
   if(marked===letter)return
   if(marked)marked.removeAttribute('aria-current')
   marked=letter;marked.setAttribute('aria-current','true')
  }
  for(const key of '★ABCDEFGHIJKLMNOPQRSTUVWXYZ#'){
   const b=document.createElement('button')
   b.textContent=key;b.disabled=!sections.has(key)
   b.setAttribute('aria-label',localize("Jump to {letter}").replace("{letter}",key))
   b.onclick=()=>{
    const y=listScroll.scrollTop
    listScroll.scrollTop=key==='A'?0:sections.get(key)
    target=listScroll.scrollTop;mark(b)
    if(!reduce.matches&&target!==y)rows.animate([{transform:'translateY('+px(target>y?14:-14)+')'},{transform:'none'}],{duration:160,easing:'cubic-bezier(.2,.8,.2,1)'})
   }
   letters.append(b)
  }
  listScroll.onscroll=()=>{
   const y=listScroll.scrollTop
   if(y===target)return
   target=undefined
   const atEnd=y>=native.height-642
   let active
   for(const b of letters.children)if(!b.disabled&&(atEnd||sections.get(b.textContent)<=Math.max(12,y+1)))active=b
   mark(active)
  }
  listScroll.onscroll()
 }
 // Each moving sheet starts at its currently displayed pose, even on reversal.
 const identity=[0,1,1,0]
 function transform([x,,scale,tilt]){
  const shift='translate3d('+px(x)+',0,0)'
  return tilt||scale!==1?shift+' perspective(1100px) rotateY('+tilt+'deg) scale('+scale+')':shift
 }
 function pose(node,values){
  node.pose=values
  node.style.transform=values===identity?'':transform(values)
  node.style.opacity=values[1]
 }
 function takeOver(){
  if(!moving)return
  const {position,velocity}=moving.motion()
  moving.stop()
  moving=null
  route.draw(position)
  return velocity
 }
 // The same two sheets stay mounted while tracking, settling and taking over.
 let route,gesture,releaseTimer,tail
 function cancelInput(){
  clearTimeout(releaseTimer)
  gesture=null
  takeOver()
 }
 function settle(){
  cancelInput();route=null
  const mode=modeFor(current)
  pages.forEach((node,i)=>{
   node.hidden=node.inert=i!==current
   pose(node,identity)
  })
  selected=mode;pill.style.transform='translateX('+px(selected*98.66667)+')'
  chrome.forEach((node,i)=>{node.hidden=node.inert=i!==mode;node.style.opacity=1})
  restoreLight()
 }
 function choose(to){
  current=to
  if(to<2)home=to
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===modeFor(current))))
  Array.from(dots.children,(b,i)=>b.setAttribute('aria-pressed',String(i===home)))
 }
 function prepare(to){
  if(!to)return
  return warm(to===1?'second':'catalog').then(()=>{
   if(to===3&&!rows.childElementCount)renderList()
   if(to===2&&!groups.childElementCount)native.folders.forEach((card,i)=>{if(i)installFolder(card,i)})
  })
 }
 // ShelfBrowseMotion.pose is spatial. Evaluate it at the finger's position,
 // rather than playing the precomputed click timeline during a drag.
 function beginRoute(to,dir){
  erase()
  const previous=current,from=selected,mode=modeFor(to),edge=previous===to
  const paging=!edge&&previous<2&&to<2&&selected===0
  const layers=[]
  const sourceX=(pages[previous].pose||identity)[0]
  const entry=dir*(1000+Math.max(0,dir*sourceX))
  pages.forEach((node,i)=>{
   if(node.hidden&&i!==to)return
   const fresh=node.hidden
   const base=fresh?[1000*dir,.3,.89,4.5*dir]:node.pose||identity
   node.inert=i!==to;node.hidden=false
   layers.push({node,base,fresh,i})
  })
  const opacity=chrome.map((node,i)=>{
   const a=node.hidden?0:Number(node.style.opacity||1)
   if(i===mode)node.hidden=false
   node.inert=i!==mode
   return a
  })
  // A cancelled chained swipe must return the displaced live sheet and
  // its picker to rest, rather than popping them into place at the end.
  function layout(t,place){
   const carry=route.returnFrom ? clamp(t/route.returnFrom):1
   if(edge){place(pages[to],[-dir*1000*t,1,1,0]);return}
   if(paging){
    for(const {node,base:[x],i} of layers)place(node,[mix(x,i===to?0:-dir*1000,t),1,1,0])
    return
   }
   const ease=b=>1-(1-clamp(t/b))**2
   const fade=1-step(t,0,.78),show=step(t,0,.82)
   place(pill,[mix(mix(modeFor(previous),from,carry),mode,t)*98.66667,1,1,0])
   for(const {node,base:[x,a,s,r],fresh,i} of layers){
    if(fresh)place(node,[entry*(1-t),.3+.7*step(t,.1,.92),.89+.11*step(t,.2,1),dir*4.5*(1-step(t,.25,1))])
    else if(i===to){
     const u=step(t,0,1)
     place(node,[x*(1-t),mix(a,1,u),mix(s,1,u),r*(1-u)])
    }else{
     const live=i===previous
     const sign=live?-dir:Math.sign(x)||-dir
     const weight=live?carry:1
     const exit=sign*1000+(previous<2&&i<2?x-sourceX:0)
     const alpha=live?mix(1,a,carry)*(1-.7*ease(.72)):a*fade*carry
     place(node,[mix(x*weight,exit,t),alpha,mix(mix(1,s,weight),.89,ease(.58)),mix(r*weight,sign*4.5,ease(.55))])
    }
   }
   chrome.forEach((n,i)=>{if(!n.hidden)place(n,[0,i===mode?mix(opacity[i],1,show):mix(Number(i===modeFor(previous)),opacity[i],carry)*fade,1,0])})
  }
  route={previous,to,dir,paging,edge,p:0,layout,draw(t){
   this.p=t
   selected=mix(mix(modeFor(previous),from,this.returnFrom?clamp(t/this.returnFrom):1),mode,t)
   layout(t,pose)
  }}
 }
 // Closed-form critical damping from ShelfPageMotion, with velocity in pages/s.
 function spring(target,velocity){
  choose(target?route.to:route.previous)
  if(current===1&&!groups.childElementCount)prepare(2)
  if(current===2&&!rows.childElementCount)renderList()
  if(reduce.matches){settle();return}
  if(route.paging&&Math.abs(route.p-target)<.001){settle();return}
  if(!route.paging&&!route.edge){
   velocity=bound(velocity,2)
   if(!target&&!route.returnFrom)route.returnFrom=route.p
  }
  // ShelfPageTimeline integrates bounded critical damping at 240 Hz.
  // Playback and interruption read the same position/velocity samples.
  const base=route.edge?22:route.paging?16.5:14,limit=route.edge ? .045:1
  const curve=[route.p],speeds=[velocity],tracks=new Map(),stepMs=1000/240
  let x=route.p
  for(let i=0;i<480;i++){
   const d=x-target
   const omega=d*velocity<0&&Math.abs(d)>1e-12?Math.max(base,-velocity/d):base
   const c=velocity+omega*d,decay=Math.exp(-omega/240)
   x=target+(d+c/240)*decay
   velocity=(velocity-omega*c/240)*decay
   if(x<0||x>limit){x=Math.max(0,Math.min(limit,x));velocity=0}
   const done=Math.abs(x-target)<.0005&&Math.abs(velocity)<.01
   curve.push(done?target:x);speeds.push(done?0:velocity)
   if(done)break
  }
  function record(node,values){
   if(!tracks.has(node))tracks.set(node,[])
   tracks.get(node).push({transform:transform(values),opacity:values[1]})
  }
  for(const t of curve)route.layout(t,record)
  route.draw(curve[0])
  const duration=(curve.length-1)*stepMs
  const animations=Array.from(tracks,([node,frames])=>node.animate(frames,{duration,fill:'both'}))
  for(const animation of animations)animation.startTime=document.timeline.currentTime
  const clock=animations[0]
  clock.onfinish=settle
  moving={
   motion(){
    const at=clock.currentTime/stepMs,i=Math.min(Math.floor(at),curve.length-2)
    return {position:mix(curve[i],curve[i+1],clamp(at-i)),velocity:mix(speeds[i],speeds[i+1],clamp(at-i))}
   },
   stop(){
    clock.onfinish=null
    for(const animation of animations)animation.cancel()
   }
  }
 }
 async function navigate(to){
  if(search.value){search.value='';filterApps()}
  const ticket=++revision
  if(to===current&&!route){cancelInput();return}
  await prepare(to)
  if(ticket!==revision||panel.inert)return
  cancelInput()
  if(route&&(to===route.previous||to===route.to)){
   spring(Number(!route.edge&&to===route.to),0);return
  }
  beginRoute(to,Math.sign(to-current))
  spring(1,0)
 }
 buttons.forEach((b,i)=>{
  b.onclick=()=>navigate(i?i+1:home)
  if(i)intent(b,'catalog')
 })
 Array.from(dots.children,(b,i)=>{b.onclick=()=>navigate(i);if(i)intent(b,'second')})
 // Keep vertical wheel events native. Lock direction once per gesture, including
 // its momentum tail, so a single flick cannot cross two mode boundaries.
 const bound=(x,limit)=>Math.min(limit,Math.max(-limit,x))
 function sample(g,time){
  const samples=g.samples
  const last=samples.at(-1)[0]
  if(time<last)return
  if(time===last)samples.pop()
  samples.push([time,g.raw])
  while(time-samples[0][0]>80||samples.length>32)samples.shift()
 }
 function speedOf(g){
  const list=g.samples,[time,end]=list.at(-1)
  let [start,x]=list[0],minimum=5
  const turn=list.findLastIndex(([,v])=>Math.abs(end-v)>=.008)
  if(turn>=0){
   const sign=Math.sign(end-list[turn][1])
   let peak=list[turn]
   for(let i=turn-1;i>=0;i--){
    const change=(list[i][1]-peak[1])*sign
    if(change>=.008){
     if(time-peak[0]>=4){[start,x]=peak;minimum=4}
     break
    }
    if(change<=0)peak=list[i]
   }
  }
  return time-start>=minimum?bound(1000*(end-x)/(time-start),3):0
 }
 function release(cancelled=false){
  const g=gesture
  if(!g)return
  clearTimeout(releaseTimer)
  if(g.axis!=='x'){gesture=null;return}
  if(g.coast&&!cancelled){feed(g,g.coast.dx,0,g.coast.time);g.coast=null}
  if(!g.touch&&!cancelled&&!g.ended)tail={time:g.time,dir:g.direction,x:g.lastX}
  if(!g.dir){gesture=null;return}
  g.ended=true
  if(!g.ready){g.cancelled=cancelled;return}
  gesture=null
  const v=cancelled||g.rest?0:speedOf(g)*route.dir
  if(route.edge){
   if(cancelled||route.p<.0005){settle();return}
   spring(0,v*.34*(v>0?(1-route.p/.045)**2:1));return
  }
  const origin=Number(current===route.to)
  const d=g.position-g.start,projected=d+.12*v
  const reversing=d*v<0&&Math.abs(v)>=.35
  const step=!reversing&&Math.abs(d)>=.018&&Math.abs(projected)>=.0972&&projected*d>0?Math.sign(d):0
  let target
  if(cancelled)target=origin
  else if(route.paging){
   // ShelfIntent uses the visible boundary on a mid-flight takeover.
   if(g.start===origin)target=clamp(origin+step)
   else if(!step)target=Number(g.position+.12*v>=.5)
   else target=clamp(step*Math.ceil(step*g.position+Math.max(0,step*v)*.12-.0972))
  }else{
   // A fresh cross-section preview owns just one adjacent destination.
   target=step?Number(step>0):Number(g.start>0&&g.position+.12*v>=.5)
  }
  spring(target,v)
 }
 function showDrag(g){
  route.draw(reduce.matches?0:g.position)
 }
 function beginDrag(g,delta){
  const dir=Math.sign(delta),to=Math.max(0,Math.min(3,current+dir))
  const reverse=route&&!route.edge&&Math.abs(modeFor(route.previous)-modeFor(route.to))<=1&&
   (current===route.to?dir!==route.dir:dir===route.dir)
  if(moving&&!route.edge&&!route.paging){
   if(Math.abs(delta)<(reverse ? .008:.006))return
  }
  ++revision
  const velocity=takeOver()
  // A new inward swipe on List belongs to Categories even mid-bounce.
  const bounce=route?.edge&&(current===0||dir===route.dir)
  const page=route?.paging&&(g.regrab||to<2&&current!==to)
  // At the end of the strip, finish the visible pair before bouncing.
  const approachingEnd=route&&!route.edge&&current===to
  if(bounce||reverse||page||approachingEnd){
   g.ready=true
   g.start=g.position=route.p
   g.dir=route.dir;g.edge=route.edge
   if(route.paging){
    const room=Number(current===route.to)-route.p-delta*route.dir
    if(delta*route.dir*velocity>0&&room*velocity>0){
     g.handoff={velocity:velocity*route.dir,start:g.time,last:g.time,room:Math.abs(room),lead:0}
    }
   }
   return
  }
  g.start=g.position=0
  g.dir=dir;g.edge=current===to
  Promise.resolve(prepare(to)).then(()=>{
   if(gesture!==g||panel.inert||dir!==g.dir)return
   beginRoute(to,dir)
   g.ready=true;showDrag(g)
   if(g.ended)release(g.cancelled)
  },error=>{
   if(gesture===g)settle()
   console.error('App Panel image failed to load',error)
  })
 }
 function feed(g,dx,dy,time){
  g.time=time
  if(!g.axis){
   g.x+=Math.abs(dx);g.y+=Math.abs(dy);g.pending+=dx
   if(g.x>2&&g.x>g.y*1.2&&g.pending){
    g.axis='x';dx=g.pending;g.direction=Math.sign(dx)
    g.width=surface.getBoundingClientRect().width
   }else{
    if(g.y>4&&g.y>g.x*1.2||Math.max(g.x,g.y)>16)g.axis='y'
    sample(g,time)
    return
   }
  }
  if(g.axis!=='x')return
  let delta=dx/g.width
  g.raw+=delta;sample(g,time)
  if(!g.dir){
   if(!g.raw)return
   delta=g.raw
   beginDrag(g,delta)
   if(!g.dir)return
  }else if(g.handoff){
   const h=g.handoff,dt=time-h.last,elapsed=time-h.start
   const travel=Math.abs(delta),room=h.room-travel
   const extra=Math.min(room,.012-h.lead,Math.min(travel*.3,Math.abs(h.velocity)*dt/1000-travel)*(1-elapsed/45))
   if(delta*h.velocity>0&&dt>0&&dt<25&&elapsed<45&&extra>0){
    h.lead+=extra;h.room=room-extra;h.last=time
    delta+=Math.sign(delta)*extra
   }else g.handoff=null
  }
  if(g.edge){
   // On re-grab, an inward drag consumes only the visible bounce.
   const movement=delta*g.dir
   const inward=g.pull===undefined&&movement<=0
   const offset=Math.min(g.position,.045*.34*.28/(.045+.34*.28))
   const next=(inward?offset:g.pull??.045*offset/(.34*(.045-offset)))+movement
   if(next<0&&current===0){
    if(g.ready)route.draw(0)
    route=null;g.ready=false
    beginDrag(g,next*g.dir)
    g.position=clamp(-next)
    return
   }
   if(inward)g.position=Math.max(0,next)
   else{
    g.pull=Math.max(0,Math.min(.28,next))
    g.position=.045*.34*g.pull/(.045+.34*g.pull)
   }
  }else g.position=clamp(g.position+delta*g.dir)
  if(g.ready)showDrag(g)
 }
 function input(time){
  return {time,began:time,x:0,y:0,pending:0,raw:0,samples:[[time,0],[time,0]]}
 }
 surface.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey||panel.inert)return
  const now=e.timeStamp,dx=e.deltaX,x=Math.abs(dx),y=Math.abs(e.deltaY)
  // The first event may be the only cancellable one. Claim horizontal
  // intent immediately, independently of the threshold for moving a page.
  if(x>y&&e.cancelable)e.preventDefault()
  if(opened||sheets.hidden||e.target===search)return
  // macOS sends a long momentum stream after lift-off. Its first event
  // releases the sheet; none of its displacement belongs to the finger.
  if(e.momentum){
   if(gesture?.axis==='x'&&!gesture.ended)release()
   tail=null
   return
  }
  // WebKit coalesces finger motion, then starts a new, axis-locked
  // stream at lift-off. Confirm with one more sample before discarding it.
  const webkit=!('momentum' in e)&&'webkitDirectionInvertedFromDevice' in e&&!e.deltaMode
  if(webkit&&gesture?.axis==='x'&&!gesture.ended&&!gesture.touch){
   const g=gesture,coast=g.coast
   const straight=!y&&dx*g.direction>0
   if(coast){
    g.coast=null
    if(straight&&now-coast.time<=32&&x>=Math.abs(coast.dx)*.5){
     release()
     tail={time:now,dir:g.direction,x,coasting:true}
     return
    }
    feed(g,coast.dx,0,coast.time)
    g.lastX=Math.abs(coast.dx);g.lastY=0
   }
   if(straight&&now-g.time<=10&&g.lastX>=8&&x>=8&&(g.lastY||g.lastX>2*x)){
    g.coast={dx,time:now}
    return
   }
  }
  const gap=gesture?now-gesture.time:0
  // A second swipe can interrupt Safari's inertia without a quiet interval.
  // Look for the small first delta after a break in the cadence, or a
  // renewed push after a decaying stream. Keep the new gesture's first delta.
  const last=tail||gesture
  if(webkit&&last&&x>y&&dx*last.dir>0){
   const elapsed=now-last.time,prev=tail?tail.x:gesture.lastX
   const restart=elapsed>=26&&x<=6&&prev>=8&&x*3<=prev
   const push=prev<=6&&x>=Math.max(8,prev*3)
   if(tail){
    if(restart||(tail.coasting&&(y||push))||(elapsed>=90&&(x<=6||y)))tail=null
   }else if(!gesture.ended&&!gesture.rest&&!gesture.lastY&&
            ((restart&&gesture.position>=.5)||(push&&gesture.position===1))){
    release()
    tail=null
   }
  }
  const expired=gap>Math.max(90,gesture?.rest||0)
  if(gesture?.axis==='x'&&!gesture.ended&&(expired||y>Math.max(4,x*2)))release()
  let regrab=false
  if(tail){
   if(now-tail.time<(tail.coasting?90:240)){
    if(!x||y>Math.max(1,x))return
    // A new push can take over a spring, but cannot pass its destination.
    regrab=!tail.coasting&&moving&&route.paging&&Math.abs(moving.motion().position-Number(current===route.to))>=.018
    if((dx*tail.dir>=0&&!regrab)||x<=2){
     if(e.cancelable&&!e.defaultPrevented)e.preventDefault()
     tail.time=now;tail.x=x
     return
    }
   }
   tail=null
  }
  if(!gesture||expired||gesture.ended)gesture=input(now)
  const g=gesture
  if(regrab)g.regrab=true
  if(g.axis==='y'){g.time=now;return}
  if(g.axis==='x')g.continuous=true
  const unit=e.deltaMode===1?16:e.deltaMode===2?surface.getBoundingClientRect().width:1
  feed(g,e.deltaX*unit,e.deltaY*unit,now)
  if(g.axis!=='x')return
  if(e.cancelable&&!e.defaultPrevented)e.preventDefault()
  clearTimeout(releaseTimer)
  if(x>2)g.direction=Math.sign(dx)
  const previous=g.samples.at(-2)
  const delay=g.continuous&&previous?Math.min(64,Math.max(36,(now-previous[0])*2.2)):64
  // A held trackpad can go silent for half a second before a tiny
  // correction. Only extend a sustained drag that has slowed to a crawl.
  // Momentum still ends it immediately, even during this grace period.
  const resting=(webkit||'momentum' in e)&&!g.edge&&g.position>0&&g.position<1&&
   now-g.began>250&&x<=2&&g.lastX<=2
  // A single correction after a pause shouldn't restart the full hold.
  const correction=gap>(webkit?64:90)
  g.rest=resting?(gap>250?250:correction?delay:520):0
  g.lastX=x;g.lastY=y
  releaseTimer=setTimeout(release,g.rest||delay)
 },{passive:false,capture:true})
 sheets.addEventListener('touchstart',e=>{
  release(true);tail=null
  if(e.touches.length!==1)return
  gesture=input(e.timeStamp)
  gesture.touch=e.touches[0]
 },{passive:true})
 sheets.addEventListener('touchmove',e=>{
  const g=gesture
  if(!g?.touch||e.touches.length!==1)return
  const next=e.touches[0]
  feed(g,g.touch.clientX-next.clientX,g.touch.clientY-next.clientY,e.timeStamp)
  g.touch=next
 },{passive:true})
 sheets.addEventListener('touchend',e=>{
  if(!gesture?.touch)return
  sample(gesture,e.timeStamp);release()
 },{passive:true})
 sheets.addEventListener('touchcancel',()=>release(true),{passive:true})
 intent(search,'catalog')
 function filterApps(){
  ++revision
  settle()
  const term=search.value.toLowerCase().trim()
  sheets.hidden=!!term
  chrome.forEach((n,i)=>n.hidden=!!term||i!==modeFor(current))
  grid.hidden=!term;emptyState.hidden=true
  grid.replaceChildren()
  if(!term)return
  erase();warm('catalog')
  const matches=[]
  assets.names.forEach((name,i)=>{
   if(!name.toLowerCase().includes(term))return
   const tile=document.createElement('div'),caption=document.createElement('span')
   tile.className='tile';caption.textContent=name;tile.append(icon(i,90),caption);grid.append(tile);matches.push(tile)
  })
  emptyState.hidden=!!matches.length;grid.scrollTop=0
  grid.onscroll=()=>{
   erase()
   lightBoxes(matches.map((tile,i)=>[47+i%8*119,97.4+Math.floor(i/8)*117.8-grid.scrollTop,73,73,0]).filter(([,y])=>y>=84&&y+73<=693))
  }
  grid.onscroll()
 }
 search.oninput=filterApps
 function restoreFolder(){
  cancelAnimationFrame(morph);morph=0
  browserRoot.inert=false
  browseHeader.style.opacity=sheets.style.opacity=dots.style.opacity=1
  sheets.style.transform=''
  const {button,miniatures,icons}=opened
  restIcons(opened)
  for(const node of icons){node.classList.remove('flying');node.lastChild.remove()}
  button.before(miniatures)
  detail.hidden=true
  if(!panel.inert&&surface.classList.contains('keys'))opened.button.focus({preventScroll:true})
  opened=null
  restoreLight()
 }
 function playFolder(hide){
  cancelAnimationFrame(morph);erase()
  closing=hide
  const {card,icons,cluster,caption,glassPlate}=opened
  const [x,y,w,h]=card.frame,[l,t,side]=card.anchor
  const samples=hide?native.close:native.open,offset=hide?8:5
  const start=performance.now()
  const initial=opened.pose
  const prior=icons.map(node=>node.sizes)
  function frame(now){
   const j=reduce.matches?samples.length-1:Math.min(samples.length-1,Math.max(0,(now-start)*.12))
   const k=Math.min(Math.floor(j),samples.length-2)
   const data=samples[k].map((v,i)=>mix(v,samples[k+1][i],j-k))
   if(initial)data.forEach((v,i)=>data[i]=mix(initial[i],samples.at(-1)[i],hide?(i===3?v:1-v):v))
   const [p,s,image,a]=opened.pose=data
   const cx=mix(l+side/2,x+w/2,p),cy=mix(t+side/2,y+h/2,p)
   const width=mix(side,w,s),height=mix(side,h,s)
   const left=cx-width/2,top=cy-height/2
   caption.style.opacity=1-step(s,0,.16)
   placePlate(glassPlate,left,top,width,height,s)
   cluster.forEach((node,i)=>{
    const [,ax,ay,sx,sy]=card.cluster[i]
    const dx=x+w-75-(l+side*.805),dy=y+h-75-(t+side*.805)
    place(node,ax+dx*p,ay+dy*p,sx*(1+s),sy*(1+s),1-step(s,0,.32))
   })
   sheets.style.transform='scale('+(1-.13*s)+')'
   browseHeader.style.opacity=sheets.style.opacity=dots.style.opacity=a
   folderName.style.transform='translateY('+px(Math.min(top-y,8*(1-p)))+')'
   folderName.style.opacity=step(p,.76,.95)
   const track=n=>n<0?1:mix(native.tracks[n][k],native.tracks[n][k+1],j-k)
   let visibility=image
   icons.forEach((node,i)=>{
    const f=card.flights[i],fx=mix(f[1],f[3],p),fy=mix(f[2],f[4],p)
    const sizes=[track(f[offset]),track(f[offset+1]),track(f[offset+2])]
    if(initial&&hide)for(let m=0;m<3;m++)sizes[m]-=(1-prior[i][m])*samples[k][m===2?2:1]
    node.sizes=sizes
    visibility=Math.min(visibility,sizes[2])
    place(node,fx,fy,...sizes)
   })
   for(const node of icons)node.lastChild.style.opacity=step(visibility,.42,1)
   if(j===samples.length-1){
    morph=0
    if(hide)restoreFolder()
    else lightBoxes(card.flights.map(f=>[f[3]-36.5,f[4]-36.5,73,73,0]))
   }else morph=requestAnimationFrame(frame)
  }
  frame(start)
 }
 function closeFolder(){if(opened&&!closing)playFolder(true)}
 function place(node,x,y,sx,sy,alpha){
  node.style.transform='translate('+px(x-45)+','+px(y-45)+')'
  node.firstChild.style.transform='scale('+sx+','+sy+')'
  node.firstChild.style.opacity=alpha
 }
 // The plate travels with its icons. It keeps the same shadow at rest.
 function placePlate(plate,left,top,width,height,size){
  plate.style.width=px(width)
  plate.style.height=px(height)
  plate.style.transform='translate('+px(left)+','+px(top)+')'
  plate.style.setProperty('--shadow',1-size)
 }
 function restIcons({card,icons,cluster,glassPlate,caption}){
  caption.style.opacity=''
  placePlate(glassPlate,...card.anchor,0)
  const start=n=>n===-1?1:native.tracks[n][0]
  icons.forEach((node,i)=>{
   const [,x,y,,,sx,sy,a]=card.flights[i]
   place(node,x,y,start(sx),start(sy),start(a))
  })
  cluster.forEach((node,i)=>place(node,...card.cluster[i].slice(1),1))
 }
 function expand(folder){
  ++revision;settle()
  const {card,icons,miniatures}=folder
  const [x,y]=card.frame
  folderName.textContent=card.name
  Object.assign(folderName.style,{left:px(x+38),top:px(y-54)})
  icons.forEach((node,i)=>{
   const label=document.createElement('span')
   label.textContent=assets.names[card.flights[i][0]]
   node.classList.add('flying');node.append(label)
  })
  flights.append(miniatures)
  opened={...folder}
  detail.hidden=false;browserRoot.inert=true
  backToApps.focus({preventScroll:true})
  playFolder(false)
 }
 function installFolder(card,i){
  const [x,y,w,h]=card.anchor,button=document.createElement('button')
  button.setAttribute('aria-label',card.name)
  Object.assign(button.style,{left:px(x),top:px(y),width:px(w),height:px(h+26)})
  const miniatures=document.createElement('div')
  miniatures.className='miniatures'
  const glassPlate=document.createElement('i')
  glassPlate.className=i?'glassPlate category':'glassPlate'
  const caption=document.createElement('span')
  caption.textContent=card.name
  Object.assign(caption.style,{left:px(x),top:px(y+h+(i?6:13)),width:px(w)})
  miniatures.append(glassPlate,caption)
  function miniature([id]){
   const node=document.createElement('div'),artwork=icon(id,90)
   if(!i){
    const slot=card.flights.findIndex(f=>f[0]===id)
    Object.assign(artwork.style,{backgroundImage:'var(--creative)',backgroundSize:'360px 270px',backgroundPosition:px(-90*(slot%4))+' '+px(-90*Math.floor(slot/4))})
   }
   node.append(artwork);miniatures.append(node)
   return node
  }
  const folder={button,card,miniatures,glassPlate,caption,icons:card.flights.map(miniature),cluster:card.cluster.map(miniature)}
  restIcons(folder)
  button.onclick=()=>expand(folder)
  ;(i?groups:firstPage).append(miniatures,button)
 }
 function paintPanel(){
  loaded.delete('second')
  categoryTools.style.backgroundImage='url('+art.tools+')'
  for(const key of ['creative','plate','plateShadow','categoryPlate','categoryPlateShadow'])surface.style.setProperty('--'+key,'url('+art[key]+')')
 }
 installFolder(native.folders[0],0)
 backToApps.onclick=closeFolder
 surface.addEventListener('pointerdown',()=>{
  surface.classList.remove('keys');surface.classList.add('pointer')
 },true)
 document.addEventListener('keydown',e=>{
  if(!want||panel.inert)return
  if(e.key==='Tab'){
   surface.classList.remove('pointer');surface.classList.add('keys')
  }
  if(!surface.contains(e.target)||e.target===search||opened)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   const forward=e.key==='ArrowRight'
   if(modes.contains(e.target))buttons[(modeFor(current)+(forward?1:2))%3].focus({preventScroll:true})
   else if(current<2)dots.children[forward?1:0].focus({preventScroll:true})
   else return
   document.activeElement.click()
  }
 })
 function resetBrowser(){
  ++revision;tail=null
  if(opened)restoreFolder()
  if(current||route||gesture||search.value){
   choose(0);search.value='';filterApps()
   listScroll.scrollTop=0
  }
  if(glows.size)restoreLight()
  surface.classList.remove('keys','pointer')
 }
 return {resetBrowser,filterApps,closeFolder,warm,paintPanel}
})()
