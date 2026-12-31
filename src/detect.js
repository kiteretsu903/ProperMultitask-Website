// Only the four language-neutral URLs run this script. Explicit language URLs always win.
for(const preference of navigator.languages){
 const locale=new Intl.Locale(preference)
 const language=locale.language==='zh'?'zh-'+locale.maximize().script:locale.language
 const code=LANGUAGES.find(code=>code===language||code.startsWith(language+'-'))
 if(!code)continue
 if(code!=='en')location.replace('/'+code+PAGE_PATH+location.search+location.hash)
 break
}
