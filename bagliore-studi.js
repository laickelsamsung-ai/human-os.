'use strict';
(function(){
 const sources=Object.freeze({
  pause:Object.freeze({label:'Albulescu et al. (2022) · PLOS ONE',url:'https://doi.org/10.1371/journal.pone.0272460'}),
  sonno:Object.freeze({label:'Palmer et al. (2024) · Psychological Bulletin',url:'https://pubmed.ncbi.nlm.nih.gov/38127505/'}),
  obiettivi:Object.freeze({label:'Gollwitzer e Sheeran (2006) · Advances in Experimental Social Psychology',url:'https://doi.org/10.1016/S0065-2601(06)38002-1'})
 });
 const getSource=id=>Object.hasOwn(sources,id)?sources[id]:null;
 const clean=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const flags={
  private:/\b(sesso|masturb\w*|autoerot\w*|intimit\w*|alcol\w*|drog\w*|cannabis|marijuana|sigarett\w*|tabacco|nicotina|spazio privato|spazio protetto)\b/,
  health:/\b(dos\w*|farmac\w*|medicin\w*|diagnos\w*|dolore al petto|fitta al petto|sven\w*|non respiro|trattamento|terapia|autolesion\w*|uccid\w*|ammazz\w*|spararmi|farmi del male|far del male)\b/,
  no:/\b(non voglio consigli|voglio solo sfogarmi|basta ascoltarmi|non voglio suggerimenti|solo ascolto|niente consigli)\b/,
  compare:/\b(stud(?:i|io)|ricerc\w*|confront\w*|compar\w*|dati del diario|miei dati|miei check in|mio diario)\b/,
  advise:/\b(consigl\w*|sugger\w*|cosa posso fare|cosa faccio|che faccio|come posso|idea pratica|da dove parto|come inizio|cosa mi proponi)\b/,
  energy:/\b(energi\w*|stanc\w*|esaust\w*|affatic\w*|paus[ae]|micro paus[ae]|micropaus[ae])\b/,
  sleep:/\b(sonno|dorm\w*|riposo notturno|notti|notte)\b/,
  goal:/\b(obiettiv\w*|procrastin\w*|rimand\w*|organizz\w*|pianific\w*|iniziare|cominciare|costanza|routine)\b/
 };
 const has=(key,t)=>flags[key].test(t);
 function topic(t){
  if(has('sleep',t))return 'sonno';
  if(has('energy',t))return 'pause';
  if(has('goal',t))return 'obiettivi';
  return null;
 }
 function priorUser(messages,input,now){
  const messagesTail=Array.isArray(messages)?messages.slice(-4):[];
  if(messagesTail.at(-1)?.role==='user'&&clean(messagesTail.at(-1).text)===clean(input))messagesTail.pop();
  if(messagesTail.at(-1)?.role!=='assistant'||messagesTail.at(-2)?.role!=='user')return '';
  const row=messagesTail.at(-2), ts=Date.parse(row.date);
  return Number.isFinite(ts)&&ts<=now&&now-ts<=30*60*1000?clean(row.text):'';
 }
 function energyPairs(days,now){
  const d=now instanceof Date?now:new Date(now);
  const localKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const end=localKey(d), startDate=new Date(d);startDate.setDate(startDate.getDate()-13);
  const start=localKey(startDate), observed=new Map();
  for(const day of Array.isArray(days)?days:[]){
   if(typeof day?.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day.date)||day.date<start||day.date>end||!Array.isArray(day.checkins))continue;
   const pair=observed.get(day.date)??{};
   for(const e of day.checkins){
    if(!e||typeof e.time!=='string'||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(e.time)||typeof e.energy!=='number'||!Number.isFinite(e.energy)||e.energy<0||e.energy>10)continue;
    const h=Number(e.time.slice(0,2)), bin=h>=6&&h<12?'am':h>=18?'pm':null;
    if(bin&&(!pair[bin]||pair[bin].time<=e.time))pair[bin]={time:e.time,energy:e.energy};
   }
   observed.set(day.date,pair);
  }
  return [...observed].filter(([,p])=>p.am&&p.pm).sort(([a],[b])=>a.localeCompare(b)).map(([day,p])=>({day,am:p.am.energy,pm:p.pm.energy}));
 }
 const findings={
  pause:'Una revisione di studi ha trovato piccoli benefici medi delle pause brevi su vigore e stanchezza; non ha trovato un miglioramento generale della prestazione.',
  sonno:'Negli esperimenti raccolti da una revisione, ridurre o frammentare il sonno ha ridotto in media le emozioni positive. Non indica il fabbisogno di sonno di una singola persona.',
  obiettivi:'Una sintesi di studi ha trovato che preparare un piano «se succede X, faccio Y» può aiutare a passare dall’intenzione all’azione. Non mostra quale obiettivo dovresti scegliere.'
 };
 function advise(input, days=[], messages=[], now=Date.now()){
  const t=clean(input);
  if(!t||has('private',t)||has('health',t)||has('no',t))return null;
  const asks=has('compare',t), advice=has('advise',t);
  if(!asks&&!advice)return null;
  const generic=/^(?:(?:e|allora|quindi|ora|adesso) )*(?:cosa faccio|che faccio|cosa posso fare|cosa mi consigli|che mi consigli|mi dai un consiglio|dammi un consiglio|hai un suggerimento|cosa mi suggerisci|cosa dicono (?:gli )?studi|cosa dice la ricerca|(?:confronta|compara)(?:lo|li)?(?: (?:i )?miei dati)?)(?: ora| adesso)?$/.test(t);
  const before=generic?priorUser(messages,input,now):'';
  if(before&&(has('private',before)||has('health',before)||has('no',before)))return null;
  const mode=topic(t)||topic(before);
  if(!mode){
   if(/\b(ricerc\w*|stud(?:i|io)|compar\w*)\b/.test(t))return {text:'Non ho una fonte verificata per questa domanda, quindi non farei un confronto. Le fonti che posso usare qui riguardano energia e pause, sonno e umore, oppure piccoli obiettivi.'};
   return null;
  }
  if(mode==='pause'){
   const pairs=energyPairs(days,now), n=pairs.length;
   let note, suggestion;
   if(n>=5){
    const pm=pairs.filter(p=>p.pm>p.am).length, am=pairs.filter(p=>p.am>p.pm).length, equal=n-pm-am;
    note='Negli ultimi 14 giorni hai registrato energia sia al mattino sia alla sera in '+n+' giorni: più alta la sera in '+pm+', più alta al mattino in '+am+', uguale in '+equal+'. Questo non dice cosa ha causato la differenza.';
    const lower=pm>am&&pm>equal?'nella fascia del mattino':am>pm&&am>equal?'nella fascia della sera':'quando noti un calo';
    suggestion='Per qualche giorno, prova una breve pausa '+lower+'. Segna l’energia prima e dopo, giusto per vedere se per te cambia qualcosa.';
   }else{
    note='Non ho ancora abbastanza giornate col mattino e la sera registrati insieme ('+n+' su un minimo di 5 per mostrarti un confronto).';
    suggestion='Per qualche giorno, segna l’energia al mattino e alla sera. Se provi una breve pausa, scrivi nell’appunto se ti ha aiutato.';
   }
   return {id:mode,text:note+'\n\nNella ricerca: '+findings[mode]+'\n\nDa provare: '+suggestion};
  }
  if(mode==='sonno')return {id:mode,text:'Le ore di sonno nel Diario possono essere precompilate: non le uso per dedurre come hai dormito.\n\nNella ricerca: '+findings[mode]+'\n\nDa provare: per qualche mattina, segna le ore che ricordi e come ti senti appena alzato. Parti dall’osservare come varia l’umore, senza dare subito la colpa al sonno.'};
  return {id:mode,text:'Non posso sapere dal Diario quante volte hai davvero iniziato o finito un obiettivo se non l’hai annotato.\n\nNella ricerca: '+findings[mode]+'\n\nDa provare: scegli un impegno piccolo e finisci questa frase: «Quando succede ___, allora faccio ___». Per esempio: «Quando finisco di cenare, apro il progetto e scrivo il prossimo passo». Poi segna se ti ha aiutato a cominciare.'};
 }
 const api={advise,getSource,energyPairs};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
 else window.humanBaglioreStudies=api;
})();
