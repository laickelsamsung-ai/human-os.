'use strict';
(function(){
 // Riconoscimento limitato, non traduzione. Riferimento: Peace Corps / Morocco, Arabic Basic Lessons.
 function normalize(s){
  return String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ـ/g,'').replace(/[^a-z0-9\p{Script=Arabic}]+/gu,' ').trim();
 }
 const greeting='(?:ciao|ehi|ei|hei|hey|he[iy]+|oh|salve|buongiorno|buonasera|(?:s+ ?|a[sl]+ )?s[ae]l[ae]mu?(?: (?:3a?|a)l(?:a[yi]|i)[kq](?:ou?|u)m)?|salamalaykum|(?:وا? )?عليكم السلام|السلام عليكم|السلام|سلام)';
 const greetingStart=new RegExp('^(?:'+greeting+')(?: |$)');
 const how='(?:come (?:stai|va|butta)|tutto (?:bene|ok|a posto)|(?:la ?bas|labess)(?: 3lik| 3lik[io]m)?|ki ?day[er]r?a?|kif day[er]r?a?|kif[ae]sh day[er]r?a?|لاباس|لا باس|كيف داير|كيف دايرة|كيداير|كيدايرة)';
 const thanks='(?:grazie(?: mille| tante| davvero)?|choukran|chokran|shoukran|shukran|shokran|chokrane|merci|شكرا|شكرا بزاف)(?: b[ez]*zz?af| mille| davvero| bro| zio)?';
 const courtesy='(?:bro|zio|frate|bagliore|sahbi|sa7bi|خويا|صاحبي)';
 const courtesyTail='(?: '+courtesy+')?';
 function stripGreeting(t){
  let rest=t;
  while(greetingStart.test(rest)){rest=rest.replace(greetingStart,'');}
  return rest;
 }
 function literalDarija(t){
  if(/^(?:b ?s?slama|bslama|بالسلامة)$/.test(t))return 'A presto.';
  if(/^(?:b[ei]kh[ei]r|mzyan[ae]?|m[ei]zian[ae]?|(?:la ?bas|لاباس|لا باس)(?= )|kulshi b[ei]kh[ei]r|بخير|مزيان|مزيانة)(?: (?:l?hamdoulillah|l?hamdulillah|الحمد لله))?$/.test(t))return 'Mi fa piacere. Com’è andata oggi?';
  if(/^(?:safi|صافي)$/.test(t))return 'Va bene, ci fermiamo qui.';
  if(/^(?:wa?kh+a|wakha|واخا)$/.test(t))return 'Va bene.';
  if(/^(?:ma ?3reftch|ma ?3reftsh|ma ?3raftch|ما ?عرفتش)$/.test(t))return 'Ci sta non saperlo. Non serve decidere adesso.';
  return null;
 }
 function withDarijaContext(t){
  if(/^(?:wach|wash|واش) (?:nta|nti|ntouma|نتا|نتي|نتوما) |^(?:nta|nti|ntouma|نتا|نتي|نتوما) | (?:nta|nti|ntouma|نتا|نتي|نتوما) (?:3|ع)/u.test(t))return t;
  return (' '+t+' ')
   .replace(/ (?:ma ?(?:rani|ana)? ?(?:3[iaey]+y?an[ae]?|عيان[ة]?) ?(?:ch|sh)|machi 3[iaey]+y?an[ae]?|mashi 3[iaey]+y?an[ae]?|ماشي عيان[ة]?) /g,' non sono stanco ')
   .replace(/ (?:3[iaey]+y?an[ae]?|3yan[ae]?|عيان[ة]?) /g,' stanco ')
   .replace(/ (?:khdma|l ?khdma|الخدمة|خدمة) /g,' lavoro ')
   .trim();
 }
 function recentTurn(conversations,input,now){
  const messages=Array.isArray(conversations)?conversations.slice(-5):[];
  if(messages.at(-1)?.role==='user'&&normalize(messages.at(-1).text)===normalize(input))messages.pop();
  const assistant=messages.at(-1);
  const user=messages.at(-2);
  if(assistant?.role!=='assistant'||user?.role!=='user')return null;
  const stamp=Date.parse(user.date);
  if(!Number.isFinite(stamp)||stamp>now||now-stamp>30*60*1000)return null;
  return {user:withDarijaContext(stripGreeting(normalize(user.text))),assistant:normalize(assistant.text)};
 }
 const rules={
  work:/\b(lavoro|ufficio|turn[oi]|collegh[ei]|collega|capo|riunione)\b/,
  home:/\b(maniglia|pullman|pannell[oi]|paret[ei]|isolamento|cantiere|compensato)\b/,
  project:/\b(progett[oi]|uman os|human os|app|codice|sito|diario|piazza|animazion[ei])\b/,
  conflict:/\b(litig\w*|discuss\w*|contrasti|scontr\w*)\b/,
  tired:/\b(stanc[oa]|stanchissim[oa]|esaust[oa]|sfin[it]+[oa]|sono (?:a pezzi|cotto|cotta|distrutto|distrutta)|mi sento a pezzi|sono scaric[oa]|sono ko|sono k o|mi sento uno straccio|senza forze|non ho energie|poc[ah] energia|gestire la stanchezza)\b/,
  anxious:/\b(ansi\w*|agit\w*|preoccup\w*|nervos\w*|stress\w*)\b/,
  positive:/\b(felice|content[oa]|soddisfatt[oa]|orgoglios[oa]|ce l ho fatta|ho finito|sono riuscit[oa]|mi e riuscit[oa])\b/,
  practical:/\b(consigl\w*|idee pratiche|aiutami|cosa posso fare|che faccio|cosa faccio|da dove (?:inizio|parto)|come faccio|come inizio|dammi|mi dai|come posso|organizz\w*|secondo te)\b/
 };
 const has=(k,t)=>rules[k].test(t);
 function reply(input,conversations=[],now=Date.now()){
  const raw=normalize(input),rest=stripGreeting(raw),greeted=raw!==rest,turn=recentTurn(conversations,input,now);
  const t=withDarijaContext(rest||raw);
  if(!t)return 'Non riesco a leggere il messaggio. Puoi riscriverlo?';
  if(/\b(voglio (?:uccidermi|farmi del male)|mi (?:uccido|ammazzo)|voglio (?:ammazzare|uccidere|ferire) (?!il tempo)|come (?:uccidere|ammazzare|farsi del male))\b/.test(t))return 'Se tu o qualcun altro siete in pericolo immediato, contatta i servizi di emergenza e avvisa una persona di fiducia. Questa chat non può intervenire.';
  if(/^(?:no )?(?:non hai capito|non capisci|rispondi fuori tema|non c entra|non c entri|basta domande)\b/.test(t))return 'Hai ragione: mi fermo, senza cambiare discorso. Se vuoi riprendere, dimmi qual è il punto che ho frainteso.';
  if(/\b(?:non voglio consigli|voglio solo sfogarmi|(?:voglio che (?:tu )?mi ascolti)|(?:mi |ti )?basta ascoltarmi)\b/.test(t))return 'Ti ascolto. Non serve cercare subito una soluzione.';
  if(greeted&&(!rest||new RegExp('^(?:'+how+courtesyTail+'|'+courtesy+')$').test(rest)))return /^(?:s ?s?[ae]l|a[sl]|السلام|سلام|عليكم)/.test(raw)?'Salam! Come va oggi?':'Ciao! Come va oggi?';
  if(new RegExp('^'+how+courtesyTail+'$').test(t)&&(!/^(?:tutto (?:bene|ok|a posto))$/.test(t)||/[?؟]/.test(input)))return 'Tutto bene, grazie. Tu come stai?';
  if(new RegExp('^'+thanks+'$').test(t))return 'Figurati!';
  const quickDarija=literalDarija(t);if(quickDarija)return quickDarija;
  if(/^(?:tutto (?:ok|bene|a posto)|sto bene|bene dai|si dai|va tutto bene)$/.test(t))return 'Mi fa piacere. Com’è andata oggi?';
  if(/^(?:oggi |stasera )?(?:una giornataccia|che giornataccia|giornataccia|che giornata(?: di merda)?|giornata di merda|che botta|che palle|oggi e stata dura)$/.test(t))return 'Sembra una giornata pesante. Se ti va, partiamo da quello che è successo.';
  if(/^(?:ok|okay|va bene|perfetto|grazie(?: mille)?|ottimo|grande|capito|d accordo)$/.test(t))return /grazie/.test(t)?'Figurati.':'Va bene.';
  if(/^(ciao|ehi|hey|buongiorno|buonasera|salve)$/.test(t))return 'Ciao. Dimmi pure cosa hai in mente.';
  if(/^(?:si|esatto|si esatto|no|non proprio|bo|boh|non so)(?: grazie)?$/.test(t)){
   if(/^(?:no|non proprio)/.test(t))return 'Va bene, non insisto.';
   if(/^(?:bo|boh|non so)/.test(t))return 'Ci sta non saperlo. Non serve decidere adesso.';
   if(turn?.assistant.includes('passo da dieci minuti'))return 'Scegli una cosa che puoi iniziare e lasciare in ordine in dieci minuti. Parti da quella, senza dover finire tutto.';
   return turn?'Capito. Rimaniamo su questo.':'Capito.';
  }
  const wantsAdvice=has('practical',t);
  const followup=/^(?:e (?:ora|quindi) )?(?:(?:e )?(?:cosa|che) (?:posso )?faccio|cosa posso fare|da dove (?:inizio|parto)|come faccio|come posso fare|come|hai un consiglio|mi dai un consiglio|qualche consiglio|si dammi un consiglio)(?: adesso| ora)?$/.test(t);
  const subject=followup&&turn ? turn.user : t;
  const lastClause=subject.split(/\b(?:ma|per[oò])\b/).at(-1).trim();
  const clean=x=>x.replace(/\bnon (?:mi sento|sono|ero) \w+\b/g,'');
  const feelings=['tired','anxious','positive'].some(k=>has(k,clean(lastClause)))?clean(lastClause):clean(subject);
  if(turn&&/^(?:per (?:via d(?:el|ella) )?|soprattutto )?(?:il |la |del |della )?(?:capo|collega|riunione|turno)$/.test(t)&&has('work',turn.user)){
   if(/\bcapo\b/.test(t))return 'Quindi il punto è il capo. Vuoi partire da quello che ti ha detto o da quello che vorresti dirgli tu?';
   if(/\bturno\b/.test(t))return 'Quindi è il turno che ha fatto la differenza. C’è qualcosa che l’ha reso più pesante del solito?';
   return 'Capito, è questo il punto al lavoro. Due parole su cosa è successo mi aiutano a seguirti.';
  }
  const work=has('work',subject),home=has('home',subject),project=has('project',subject),tired=has('tired',feelings),conflict=has('conflict',subject),anxious=has('anxious',feelings),positive=has('positive',feelings);
  const projectName=/\bmaniglia\b/.test(subject)?'Maniglia':home?'il pullman':project?'il progetto':'';
  if((wantsAdvice||followup)&&subject!==t&&/\b(lasciar\w*|mollar\w*|cambiar\w*) (?:il )?lavoro\b/.test(subject))return 'Prima di decidere se lasciare il lavoro, separa due cose: quello che potresti cambiare lì e quello che cercheresti altrove. Parti scrivendo un requisito che non vuoi più negoziare.';
  if(wantsAdvice||followup){
   if(tired&&work&&projectName)return 'Dopo il lavoro, per '+projectName+' scegli un passo da dieci minuti: prepara quello che ti serve per domani e fermati lì. Se oggi non hai energie, rimandare il resto va bene.';
   if(conflict&&work)return 'Per la discussione al lavoro, scrivi prima il fatto concreto e cosa vorresti cambiasse. Se decidi di parlarne con la persona, parti da quello invece di tirare fuori tutti i problemi insieme.';
   if(anxious&&work)return 'Per la preoccupazione legata al lavoro, scrivi cosa temi che succeda e una cosa che puoi preparare prima del prossimo turno. Tieni il resto separato: non è tutto da risolvere oggi.';
   if(tired&&work)return 'Se il lavoro ti ha lasciato senza energie, tieni per oggi soltanto le cose non rimandabili. Per il resto scegli una pausa vera, invece di aggiungere un altro compito.';
   if(projectName&&/\b(inizi\w*|part\w*|rimand\w*|organizz\w*|blocc\w*|passo)\b/.test(subject))return 'Per '+projectName+' scegli un risultato piccolo e visibile, poi un passo da dieci minuti che ti avvicini. Per esempio, prepara il materiale o scrivi il primo passaggio, senza dover finire tutto.';
  }
  const asks=wantsAdvice||followup||/\?/.test(input)||/^(quanto|quando|perche|come|quale|cosa)\b/.test(t);
  if(asks){
   if(followup&&turn)return 'Non riesco a ricavare un consiglio affidabile da quello che ci siamo detti. Dimmi cosa vuoi che cambi nella situazione e provo a partire da lì.';
   if(projectName)return 'Per '+projectName+' non ho abbastanza elementi per rispondere a questa domanda senza tirare a indovinare. Qual è la decisione che devi prendere?';
   return 'A questa domanda non so rispondere in modo affidabile. Non voglio inventare una risposta o cambiare argomento.';
  }
  if(conflict&&work)return 'Partiamo dalla discussione al lavoro. Ti pesa quello che è stato detto o il modo in cui è andata?';
  if(tired&&work&&projectName)return 'Ti senti senza energie dopo il lavoro e c’è anche '+projectName+' a cui pensare. Ti va di scegliere un passo da dieci minuti?';
  if(tired&&work)return 'La stanchezza dopo il lavoro è il punto. Se vuoi parlarne, possiamo partire da cosa ti ha tolto più energie oggi.';
  if(tired)return 'Ti senti senza energie. Possiamo restare su questo senza dover trovare subito una soluzione.';
  if(anxious&&!work)return 'Sembra che ci sia qualcosa che ti mette in pensiero. Ti va di dire da dove è partito?';
  if(anxious&&work)return 'Vuoi parlare di cosa ti preoccupa al lavoro? Possiamo partire da un episodio preciso, senza cercare subito di risolvere tutto.';
  if(positive&&projectName)return 'È bello che ci sia qualcosa di positivo con '+projectName+'. Che cosa è andato meglio di quanto ti aspettassi?';
  if(positive&&!/\b(non sono|non mi sento)\b/.test(t))return 'Sono contento che sia andata bene. C’è un momento preciso che vorresti ricordare?';
  if(projectName)return 'Rimaniamo su '+projectName+'. Mi aiuti a capire se vuoi raccontarmi com’è andata o ragionare sulla prossima cosa da fare?';
  if(/\p{Script=Arabic}/u.test(raw)||/\b(?:ana|rani|wach|chno|shno|db|daba|bghit)\b/.test(raw))return 'Questa frase in darija non la capisco bene. Puoi riscriverla più semplice o dirmi il punto in italiano?';
  return 'Non sono sicuro di aver letto bene il punto. Se ti va, dimmi cosa conta di più di quello che hai appena scritto.';
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={reply};
 else window.humanBaglioreReply=reply;
})();
