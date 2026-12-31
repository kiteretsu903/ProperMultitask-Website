// Run on unprefixed English pages. Respect an explicit picker choice; otherwise match browser preferences.
let saved
try{saved=localStorage.getItem('lang')}catch{}
if(saved==='en'){
 // User explicitly chose English.
}else if(saved&&LANGUAGES.includes(saved)){
 location.replace('/'+saved+PAGE_PATH+location.search+location.hash)
}else{
 for(const preference of navigator.languages){
  const locale=new Intl.Locale(preference)
  const language=locale.language==='zh'?'zh-'+locale.maximize().script:locale.language
  const code=LANGUAGES.find(code=>code===language||code.startsWith(language+'-'))
  if(!code)continue
  if(code!=='en')location.replace('/'+code+PAGE_PATH+location.search+location.hash)
  break
 }
}
