const systemTheme=matchMedia('(prefers-color-scheme:dark)')
const systemTone=()=>systemTheme.matches?'dark':'light'
function readTheme(){
 try{return sessionStorage.getItem('theme')||systemTone()}
 catch{return systemTone()}
}
const root=document.documentElement
const initialTone=readTheme()
root.dataset.theme=initialTone
function setupTheme(render){
 const button=document.getElementById('theme')
 let requested=root.dataset.theme
 function show(tone){
  root.dataset.theme=tone
  button.title=tone==='dark'?localize("Light"):localize("Dark")
  button.setAttribute('aria-label',button.title)
 }
 async function change(tone,manual=false){
  requested=tone
  if(tone===root.dataset.theme)return
  if(render){
   let images
   try{images=await captures(tone)}
   catch(error){
    if(tone===requested)requested=root.dataset.theme
    console.warn('Could not load theme',tone,error)
    return
   }
   if(tone!==requested)return
   render(images)
  }
  show(tone)
  if(!manual)return
  // Returning to the system appearance also resumes automatic changes.
  try{
   if(tone===systemTone())sessionStorage.removeItem('theme')
   else sessionStorage.setItem('theme',tone)
  }catch{/* The switch still works when storage is disabled. */}
 }
 show(requested)
 button.onclick=()=>change(requested==='dark'?'light':'dark',true)
 systemTheme.onchange=()=>change(readTheme())
 addEventListener('pageshow',event=>{if(event.persisted)change(readTheme())})
 const current=readTheme()
 if(current!==initialTone)change(current)
}
