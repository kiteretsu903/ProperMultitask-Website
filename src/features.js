const {display,winPlane,windows,switcher,clip,notes,note,apps,gestures,stickies,appearance,barArt,picker,windowLabel,previewLine,switchLine}=el
const url=k=>'url('+assets[k]+')'
const names=assets.titles
function part(parent,tag,cls=''){
 const e=document.createElement(tag);e.className=cls;parent.append(e);return e
}
function action(parent,label,run,cls=''){
 const b=part(parent,'button',cls);b.ariaLabel=label;b.title=label;b.onclick=run;return b
}

// Keep the same composition on screen while the larger resource is in flight.
const backdrops={blue:[poster,surround],paper:[el.studio],teal:[$('.gestureStage')],sunset:[el.sunset],dusk:[running],earth:[el.barDemo]}
for(const [key,nodes] of Object.entries(backdrops)){
 if(key!=='blue')for(const node of nodes)node.style.setProperty('--'+key,url(key))
}
function upgrade(src,show){
 const image=new Image()
 image.src=src
 image.decode().then(()=>show(src)).catch(error=>console.error('Image decode failed',src,error))
}
function sharpenBackground(key){
 const nodes=backdrops[key],options=assets.walls[key]
 const widths=Object.keys(options).map(Number)
 let requested=0
 const observer=new ResizeObserver(()=>{
  const pixels=devicePixelRatio*Math.max(...nodes.map(n=>Math.max(n.clientWidth,n.clientHeight*1.6)))
  const width=widths.find(w=>w>=pixels)||widths.at(-1)
  if(width<=requested)return
  requested=width
  upgrade(options[width],src=>{
   if(width===requested&&options===assets.walls[key])for(const node of nodes)node.style.setProperty('--'+key,'url('+src+')')
  })
 })
 for(const node of nodes)observer.observe(node)
 return observer
}
function sharpen(key,node){
 upgrade(assets.full[key],src=>{
  if(src!==assets.full[key])return
  if(node.getAttribute('src')===assets[key])node.src=src
  assets[key]=src
 })
}
// Remove the captured light wallpaper between the preview and the buttons.
const previewOutline=outline(284,90.5,872,230,concentric(20,12))
display.style.setProperty('--preview-cut','path("'+previewOutline+barOutline(328)+'")')
let blueObserver
function paintCaptures(){
 for(const node of backdrops.blue)node.style.setProperty('--blue',url('blue'))
 blueObserver?.disconnect()
 blueObserver=sharpenBackground('blue')
 el.heroBar.firstElementChild.src=still.src=assets.panelBar
 el.previewHighlight.src=assets.closed
 el.heroPreview.src=assets.heroPreview
 el.appArt.style.setProperty('--glass',url('material'))
 el.panelFace.style.backgroundImage=url('material')
 el.browseHeader.style.backgroundImage=url('toolbar')
 homeArt.src=assets.opened
 paintPanel()
 display.firstElementChild.src=assets.photos
 selections.forEach((node,i)=>node.src=assets['selection'+i])
 clip.firstElementChild.src=assets.clipboard
 notes.firstElementChild.src=assets.notes
 note.firstElementChild.src=assets.floating
 // Home has an inline preview, but the next page needs its image to slide in.
 warm('second').catch(error=>console.error('Image decode failed',assets.art.second,error))
  .then(()=>sharpen('opened',homeArt))
}
function loadArt(){
 function near(node,show,margin=.95){
  const observer=new IntersectionObserver(entries=>{
   if(!entries.some(entry=>entry.isIntersecting))return
   observer.disconnect()
   show()
  },{rootMargin:Math.round(innerHeight*margin)+'px 0px'})
  observer.observe(node)
 }
 // Keep Windows downloads out of the way until its demo approaches the viewport.
 near(el.studio,()=>{
  sharpenBackground('paper')
  sharpen('photos',display.firstElementChild)
  wins.forEach((node,i)=>sharpen('artwork'+i,node.querySelector('img')))
  selections.forEach((node,i)=>sharpen('selection'+i,node))
 },.12)
 near(gestures,()=>sharpenBackground('teal'))
 near(el.sunset,()=>{
  sharpenBackground('sunset')
  sharpen('clipboard',clip.firstElementChild)
 })
 near(running,()=>{
  sharpenBackground('dusk')
  sharpen('run9',apps)
 })
 near(custom,()=>sharpenBackground('earth'))
}
function art(node,src){
 const image=part(node,'img')
 image.alt='';image.src=src
}
for(let i=0;i<12;i++)art($('#appArt i'),assets.icons[i])
const targets=[sky,launch,workspace,gestures,life,stickies,running,custom,el.privacyInfo]
const navButtons=[...chapList.querySelectorAll('[data-to]')]
function updateNavigation(y){
 const hidden=chapList.inert&&y<downloadEdge
 if(mini.inert!==hidden)mini.inert=hidden
}
function menu(open){
 const at=open&&(targets.filter(s=>s.getBoundingClientRect().top<=H*.47).at(-1)||sky)
 const y=scrollY
 chapList.inert=!open
 $('main').inert=open
 header.classList.toggle('expanded',open)
 selector.setAttribute('aria-expanded',open)
 selector.setAttribute('aria-label',open?localize("Close navigation"):localize("Explore"))
 if(open){
  for(const btn of navButtons){
   if(btn.dataset.to===at.id)btn.setAttribute('aria-current','location')
   else btn.removeAttribute('aria-current')
  }
 }
 header.scrollTop=0
 updateNavigation(y)
 if(!open)selector.focus({preventScroll:true})
}
selector.onclick=()=>menu(chapList.inert)
veil.onclick=()=>menu(false)
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open&&!chapList.inert){e.preventDefault();e.stopPropagation();menu(false)}
})
for(const button of header.querySelectorAll('[data-to]'))button.onclick=()=>{
 const target=el[button.dataset.to]
 if(target!==sky)visited=true
 releaseLanding()
 if(!chapList.inert)menu(false)
 if(target===launch){if(scrollY>workStart)scrollTo(0,launchStop);else tour.click();return}
 if(target===sky){scrollTo(0,0);return}
 const r=target.getBoundingClientRect()
 const destination=scrollY+r.top-Math.max(0,(H-r.height)*.5)
 if(Math.abs(destination-scrollY)>H*1.25)scrollTo(0,destination)
 else go(destination)
}
function reveal(n){
 if(!reduce.matches)n.animate([{opacity:.2,transform:'translateY(9px) scale(.985)'},{opacity:1,transform:'none'}],{duration:315,easing:'cubic-bezier(.18,.76,.24,1)'})
}
const tabs=[...document.querySelectorAll('.tabs button')]
const photo=i=>assets['artwork'+i]
// Miniatures use the same 106 × 68 artboard, with room for their silhouettes.
function miniature(name,body){
 el[name+'Art'].innerHTML='<svg viewBox="0 0 106 68" aria-hidden="true">'+body+'</svg>'
}
function slab(x,y,w,h,r,paint,stroke='#ffffffab'){
 return `<path d="${outline(x,y,w,h,continuous(w,h,r))}" fill="${paint}" stroke="${stroke}" stroke-width=".65"/>`
}
function tint(id,top,bottom){
 return `<linearGradient id="${id}" x2=".34" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`
}
function glyph(i,x,y,size){
 return `<image href="${assets.icons[i]}" x="${x}" y="${y}" width="${size}" height="${size}"/>`
}
function picture(i,x,y,w,h){
 return `<clipPath id="artworkCut${i}"><path d="${outline(x,y,w,h,continuous(w,h,5))}"/></clipPath><g clip-path="url(#artworkCut${i})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f8f9fb"/><image href="${photo(i)}" x="${x}" y="${y+7}" width="${w}" height="${h-7}" preserveAspectRatio="xMidYMid slice"/>${['#ff635b','#ffbd43','#32cc4f'].map((c,j)=>`<circle cx="${x+5+j*4}" cy="${y+3.5}" r="1.25" fill="${c}"/>`).join('')}</g>`
}
miniature('win',picture(1,5,3,68,46)+picture(2,33,18,68,46)+'<g class="lift">'+picture(0,16,10,74,50)+'</g>')
miniature('pad',tint('metal','#d8dce4','#8b929d')+tint('touch','#ffffff','#dce2ea')+tint('contact','#78cafa','#2677de')+
 slab(8,5,90,59,9,'url(#metal)','#afb6c1')+slab(8.5,4.5,89,57,9,'url(#touch)')+
 [37,30,28,33].map((y,i)=>`<circle cx="${32+14*i}" cy="${y}" r="6.4" fill="#619cec28"/><circle cx="${32+14*i}" cy="${y}" r="4.8" fill="url(#contact)" stroke="#ffffffa6"/>`).join(''))
function lines(x,y,widths,color){
 return widths.map((w,i)=>`<rect x="${x}" y="${y+i*6}" width="${w}" height="2.4" rx="1.2" fill="${color}"/>`).join('')
}
miniature('clip',tint('peach','#ffe7c6','#ffa176')+slab(4,4,98,60,9,'url(#peach)')+
 slab(9,9,42,50,5,'#fff')+slab(55,9,42,50,5,'#fff')+
 glyph(4,11,10,10)+glyph(6,57,10,10)+lines(23,14,[18],'#93979d')+lines(69,14,[16],'#93979d')+
 `<image href="${photo(0)}" x="9" y="22" width="42" height="29" preserveAspectRatio="xMidYMid slice"/>`+
 lines(60,25,[27,31,23,28],'#9296a0')+lines(13,54,[17],'#d4d6da')+lines(60,54,[17],'#d4d6da'))
miniature('note',tint('lemon','#fffac2','#ffe685')+tint('blueNote','#d4f0ff','#96ccff')+
 slab(12,2,63,53,7,'url(#blueNote)')+lines(20,10,[29,36,20,40],'#5b89a68c')+
 '<g class="lift">'+slab(30,13,64,53,7,'url(#lemon)','#ffed9a')+lines(38,22,[23],'#95742c')+lines(38,32,[45,39,43,26],'#b4934580')+'</g>')
miniature('run',tint('smoke','#a09186','#49404a')+slab(7,3,92,62,9,'url(#smoke)')+
 lines(14,9,[28],'#ffffffbd')+slab(74,8,17,5,2.5,'#ffffff45','#ffffff5c')+
 [16,39].map((y,row)=>slab(12,y,82,21,5,'#ffffff25','#ffffff29')+
 [3,5,20,1,4,2].slice(3*row,3*row+3).map((id,i)=>glyph(id,14+27*i,y+2,17)+lines(31+27*i,y+9,[6],'#ffffff9e')).join('')).join(''))
miniature('custom',tint('dayBar','#e5f7ff','#8abdf6')+tint('nightBar','#4f6c94','#192c50')+
 [6,36].map((y,row)=>slab(4,y,98,26,7,row?'url(#nightBar)':'url(#dayBar)')+
 [0,1,6].map((id,i)=>slab(7+i*31,y+3,29,20,5,i===row?'#1a91f6b0':'#ffffff36','#ffffff62')+glyph(id,8+i*31,y+5,16)+lines(25+i*31,y+12,[8],row||i===row?'#ffffffcd':'#385577a0')).join('')).join(''))
const selections=[0,1,2].map(i=>{
 const img=part(switcher,'img')
 img.alt=''
 cut(img,outline(0,0,770,252,concentric(20,28)))
 return img
})
function highlight(i){
 if(selections[i].classList.contains('shown'))return
 for(const img of selections){
  img.classList.toggle('previous',img.classList.contains('shown'))
  img.classList.remove('shown')
 }
 selections[i].classList.add('shown')
}
const concept=['safariB','finderB','notesB']
const titles=[assets.names[0],assets.finder,assets.names[6]]
let mode,chosen=0
const wins=names.map((title,i)=>{
 const node=part(windows,'div','win')
 const face=part(node,'div','windowFace')
 const bar=part(face,'div','toolbar');part(bar,'span','lights');bar.append(title)
 art(face,photo(i))
 action(picker,title,()=>selectWin(i))
 const btn=action(switcher,titles[i],()=>selectWin(i))
 btn.style.left=px([16,297,564][i])
 btn.style.width=px([279,265,190][i])
 btn.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i)}
 btn.onfocus=()=>highlight(i)
 return node
})
function selectWin(i){
 chosen=i
 renderWindows(false)
}
function renderWindows(open,nextMode=mode){
 if(nextMode!==mode){
  mode=nextMode;chosen=0
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
  windowLabel.textContent=mode?localize("Window Switcher"):localize("Window Previews")
  previewLine.hidden=!!mode;switchLine.hidden=!mode
  wins.forEach((node,i)=>node.querySelector('img').src=mode?assets[concept[i]]:photo(i))
 }
 display.inert=!!mode
 switcher.hidden=!mode||!open
 windows.inert=!switcher.hidden
 windows.classList.toggle('concept',!!mode)
 highlight(chosen)
 const placements=[[390,319,664,439],[99,143,558,389],[873,182,464,469]]
 const boxes=[[386,91,668,444],[179,137,528,378],[750,132,516,378]]
 wins.forEach((node,i)=>{
   const rank=i===chosen?0:i===0?chosen:i
   const [x,y,w,h]=mode?placements[i]:boxes[rank]
   Object.assign(node.style,{transform:'translate('+px(x)+','+px(y)+')',width:px(w),height:px(h),zIndex:3-rank})
   node.classList.toggle('active',rank===0)
 })
}
tabs.forEach((b,i)=>b.onclick=()=>{
 renderWindows(true,i)
 if(mode===1)reveal(switcher)
})
renderWindows(true,0)
art(el.backPhoto,assets.finderSplit);art(el.swipeWin,assets.safariB)
const stage=$('.gestureStage')
let gestureVisible=false
function syncGesture(){
 stage.classList.toggle('playing',gestureVisible&&!fast)
}
const gestureObserver=new IntersectionObserver(entries=>{
 gestureVisible=entries.at(-1).intersectionRatio>=.62
 syncGesture()
},{threshold:.62})
gestureObserver.observe(stage)
el.mail.src=assets.notesB
let dragStart,noteX=0,noteY=0,noteScale
note.onpointerdown=e=>{
 if(e.button!==0)return
 note.setPointerCapture(e.pointerId)
 dragStart=[e.clientX,e.clientY,noteX,noteY,note.offsetLeft,note.offsetTop]
}
note.onpointermove=e=>{
 if(!dragStart)return
 const [x,y,l,t,left,top]=dragStart,scale=noteScale
 const half=Math.min(450,W/(2*scale)-10)
 noteX=Math.max(720-half-left,Math.min(720+half-298-left,l+(e.clientX-x)/scale))
 noteY=Math.max(70-top,Math.min(574-top,t+(e.clientY-y)/scale))
 note.style.transform='translate3d('+px(noteX)+','+px(noteY)+',0)'
}
note.onlostpointercapture=()=>dragStart=null

apps.src=assets.run9
// Order in the controls is tone, backing, size, alignment.
// Keep the same native layers on one canvas, including the first and last frames.
function setupTaskbar(){
const sizes=assets.metrics.map(row=>row[0][2])
const choices=[Number(root.dataset.theme==='dark'),0,0,0], values=[choices[0],0,sizes[0],0]
const options=[[localize("Light"),localize("Dark")],[localize("Floating"),localize("Continuous")],['S','M','L'],[localize("Center"),localize("Left")]]
const duration=[240,435,295,330]
const canvas=barArt, ctx=canvas.getContext('2d')
const foreground=document.createElement('canvas')
foreground.width=canvas.width;foreground.height=canvas.height
const ink=foreground.getContext('2d')
const images={}
let ready=false,frame=0,offset=0
function prepare(){
 const keys=Object.keys(assets).filter(key=>/^(skin|ink)\d+$/.test(key))
 return Promise.all(keys.map(key=>{
  const img=images[key]=new Image()
  img.src=assets[key]
  return img.decode()
 })).then(()=>{
  // Replace the captured controls and their shadows, keeping the outer glass rim.
  for(const d of [0,1]){
   const plate=images['plate'+d]=document.createElement('canvas')
   plate.width=canvas.width;plate.height=canvas.height
   const c=plate.getContext('2d'),rim=images['skin'+d+'102']
   c.drawImage(rim,0,0)
   c.drawImage(rim,0,35,220,90,0,35,1440,90)
   c.drawImage(images['skin'+d+'112'],2430,35,450,90,1440,35,1440,90)
  }
  ready=true
  draw()
 })
}
prepare()
function target(i){return i===2?sizes[choices[i]]:choices[i]}
const groups=options.map((items,i)=>{
 const group=part(appearance,'div')
 const buttons=items.map((label,k)=>{
  const b=action(group,label,()=>select(i,k))
  b.setAttribute('aria-pressed',k===choices[i])
  part(b,'span').textContent=label
  return b
 })
 return {group,buttons}
})
function move(g,x,w){
 g.x=x;g.w=w
 g.group.style.setProperty('--pill-x',px(x))
 g.group.style.setProperty('--pill-w',px(w))
}
function layout(){
 cancelAnimationFrame(frame);frame=0
 const width=el.barDemo.getBoundingClientRect().width
 const inset=Math.max(0,(width-custom.getBoundingClientRect().width)/2)
 offset=inset*1440/width
 groups.forEach((g,i)=>{
  const left=g.group.getBoundingClientRect().left+g.group.clientLeft
  g.bounds=g.buttons.map(b=>{const r=b.getBoundingClientRect();return [r.left-left,r.width]})
  g.motion=null
  values[i]=target(i)
 })
 groups.forEach((g,i)=>move(g,...g.bounds[choices[i]]))
 if(ready)draw()
}
const observer=new ResizeObserver(layout)
groups.forEach(g=>observer.observe(g.group))
observer.observe(el.barDemo)
reduce.addEventListener('change',layout)
layout()
function select(i,k){
 const g=groups[i]
 if(choices[i]===k)return
 g.buttons[choices[i]].setAttribute('aria-pressed',false)
 g.buttons[k].setAttribute('aria-pressed',true)
 choices[i]=k
 if(reduce.matches){layout();return}
 g.motion={start:performance.now(),x:g.x,w:g.w,from:values[i]}
 if(!frame)frame=requestAnimationFrame(animateBar)
}
function animateBar(now){
 frame=0
 let changed=false,active=false
 groups.forEach((g,i)=>{
  const m=g.motion
  if(!m)return
  const elapsed=Math.max(0,now-m.start),p=clamp(elapsed/270)
  const [x,w]=g.bounds[choices[i]]
  // The leading edge travels a little faster, then the trailing edge catches up.
  const distance=x+w/2-m.x-m.w/2
  const spring=1+(p-1)**2*(1.56*p-1)
  const stretch=Math.min(19,Math.abs(distance)*.19)*Math.sin(Math.PI*clamp(p/.58))**2
  move(g,mix(m.x,x,spring)-stretch/2,mix(m.w,w,spring)+stretch)
  const t=clamp(elapsed/duration[i])
  const next=t===1?target(i):mix(m.from,target(i),i===1?step(t,0,1):1-(1-t)**3*(1+2.1*t))
  if(next!==values[i])changed=true
  values[i]=next
  if(t===1&&p===1)g.motion=null
  else active=true
 })
 if(changed&&ready)draw()
 if(active)frame=requestAnimationFrame(animateBar)
}
function weights(v){
 return v===0||v===1?[[v,1]]:[[0,1-v],[1,v]]
}
function draw(){
 const [tone,style,h,align]=values
 const lo=h<sizes[1]?0:1,f=clamp((h-sizes[lo])/(sizes[lo+1]-sizes[lo]))
 const dims=assets.metrics[lo].map((row,j)=>row.map((x,k)=>mix(x,assets.metrics[lo+1][j][k],f)))
 const margin=1+2*style, y=63-margin-h
 const x=mix(dims[0][0],margin,align)
 const tones=weights(tone),scales=weights(f).map(([k,w])=>[lo+k,w])
 const shift=align*offset
 ctx.setTransform(2,0,0,2,0,0)
 ctx.clearRect(0,0,1440,80)
 // A clean native glass strip opens from behind the controls.
 if(style>0){
  const spread=style, right=x+1440-2*dims[0][0]
  const a=mix(x+shift,-10,spread), b=mix(right+shift,1450,spread)
  const depth=h+6, top=63-depth
  ctx.save()
  const radius=Math.min(depth/2,(1-spread)*20)
  if(radius>0)ctx.clip(outline(a,top-1,b-a,depth+2,continuous(b-a,depth+2,radius),new Path2D()))
  const opacity=step(style,0,.24)
  // Translate the upper rim at its native pixel density. Keep the bottom edge fixed.
  for(const [d,weight] of tones){
   const plate=images['plate'+d]
   ctx.globalAlpha=d===0?opacity:weight*opacity
   ctx.drawImage(plate,0,30,2880,2*(55-top),0,top-2,1440,55-top)
   ctx.drawImage(plate,0,106,2880,24,0,53,1440,12)
  }
  ctx.restore()
 }
 ctx.translate(shift,0)
 ctx.save()
 const dest=dims.map(([cx,w])=>[x+cx-dims[0][0],w])
 const controls=new Path2D()
 dest.forEach(([dx,w],j)=>{
  const side=j<4?h*.65:dims[j][4]
  outline(dx-.14,y-.14,w+.28,h+.28,concentric(side,(h-side)/2+.14),controls)
 })
 ctx.clip(controls)
 let sum=0
 for(const [d,tw] of tones)for(const [s,sw] of weights(style))for(const [a,aw] of weights(align))for(const [k,kw] of scales){
  const image=images['skin'+d+s+a+k], row=assets.skinMetrics[k]
  const weight=tw*sw*aw*kw
  sum+=weight;ctx.globalAlpha=weight/sum
  row.forEach(([cx,w,height],j)=>{
   const sx=cx+a*(1+2*s-row[0][0]),[dx,width]=dest[j]
   ctx.drawImage(image,2*sx-2,2*(61-2*s-height),2*w+4,2*height+4,dx-1,y-1,width+2,h+2)
  })
 }
 ctx.restore()
 // AppKit adjusts type independently of icon size. Map each to its own native anchor.
 ink.setTransform(2,0,0,2,0,0)
 ink.clearRect(0,0,1440,80)
 ink.globalCompositeOperation='lighter'
 for(const [d,tw] of tones)for(const [k,kw] of scales){
  const image=images['ink'+d+k]
  ink.globalAlpha=tw*kw
  assets.metrics[k].forEach(([cx,w,sh,ix,side,tx,font,bx,bw],j)=>{
   const [,width,,icon,sz,title,pt,badge,badgeWidth]=dims[j],dx=dest[j][0]
   function slice(start,end,origin,to,scale){
    ink.drawImage(image,(cx+start)*2,(62-sh)*2,(end-start)*2,sh*2,
      dx+to+(start-origin)*scale,y+(h-sh*scale)/2,(end-start)*scale,sh*scale)
   }
   if(j>0&&j<4){slice(0,w,0,0,width/w);return}
   const cut=(ix+side+tx)/2
   slice(0,cut,ix,icon,sz/side)
   slice(cut,bw?bx-3:w,tx,title,pt/font)
   if(bw)slice(bx-3,w,bx+bw/2,badge+badgeWidth/2,pt/font)
  })
 }
 ctx.drawImage(foreground,0,0,1440,80)
}
}
setupTaskbar()

el.showCredits.onclick=()=>el.credits.showModal()

// Measure before transforms so scaled previews and animated panels keep their geometry.
const cornerObserver=new ResizeObserver(entries=>{
 const radii=entries.map(({target:n,borderBoxSize:[box]})=>n.dataset.radius?
  Number(n.dataset.radius)*box.inlineSize*2/n.naturalWidth:parseFloat(getComputedStyle(n).getPropertyValue('--corner')))
 for(const [i,{target:n,borderBoxSize:[box]}] of entries.entries()){
  const w=box.inlineSize,h=box.blockSize
  if(!w||!h)continue
  const r=radii[i]
  const d=outline(0,0,w,h,continuous(w,h,r))
  if(n.localName!=='button')cut(n,d)
  if(n.firstElementChild?.classList.contains('edge')){
   const stroke=n.localName==='button'?outline(2,2,w-4,h-4,continuous(w-4,h-4,r-2)):d
   n.firstElementChild.firstElementChild.setAttribute('d',stroke)
  }
 }
})
function watchCorners(){
 for(const n of document.querySelectorAll('header,#poster,#studio,.gestureStage,#pad,dialog,.windowFace,#appArt i,img[data-radius],#picker button,#switcher button,#firstApps,#hot,#gallery button')){
  if(n.matches('header,#pad,.windowFace,button')){
   n.insertAdjacentHTML('afterbegin','<svg class="edge" aria-hidden="true"><path/></svg>')
  }
  if(n.localName==='img'&&!n.complete)n.addEventListener('load',()=>cornerObserver.observe(n,{box:'border-box'}),{once:true})
  else cornerObserver.observe(n,{box:'border-box'})
 }
}
paintCaptures()
watchCorners()

loadArt()
setupTheme(next=>{
 useCaptures(next)
 paintCaptures()
 sharpen('photos',display.firstElementChild)
 selections.forEach((node,i)=>sharpen('selection'+i,node))
 sharpen('clipboard',clip.firstElementChild)
})
