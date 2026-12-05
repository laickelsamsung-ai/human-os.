'use strict';
(function(){
 function normalize(s){
  return String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\b(?:xche|xke|ke|perke)\b/g,'perche').replace(/\b(?:cmq|comq)\b/g,'comunque')
    .replace(/\b(nn)\b/g,'non').replace(/\b(?:lavoro[o]+|lavro|lavroo)\b/g,'lavoro')
    .replace(/\b(?:ancke|ancje|anke)\b/g,'anche');
 }
 function recentTurn(conversations,input,now){
  const messages=Array.isArray(conversations)?conversations.slice(-5):[];
  if(messages.at(-1)?.role==='user'&&normalize(messages.at(-1).text)===normalize(input))messages.pop();
  const assistant=messages.at(-1);
  const user=messages.at(-2);
  if(assistant?.role!=='assistant'||user?.role!=='user')return null;
  const stamp=Date.parse(user.date);
  if(!Number.isFinite(stamp)||stamp>now||now-stamp>30*60*1000)return null;
  return {user:normalize(user.text),assistant:normalize(assistant.text)};
 }
 const rules={
  work:/\b(lavoro|ufficio|turn[oi]|collegh[ei]|collega|capo|riunione)\b/,
  home:/\b(maniglia|pullman|pannell[oi]|paret[ei]|isolamento|cantiere|compensato)\b/,
  project:/\b(progett[oi]|uman os|human os|app|codice|sito|diario|piazza|animazion[ei])\b/,
  conflict:/\b(litig\w*|discuss\w*|contrasti|scontr\w*)\b/,
  tired:/\b(stanc[oa]|stanchissim[oa]|esaust[oa]|sfin[it]+[oa]|senza forze|non ho energie|poc[ah] energia|gestire la stanchezza)\b/,
  anxious:/\b(ansi\w*|agit\w*|preoccup\w*|nervos\w*|stress\w*)\b/,
  positive:/\b(felice|content[oa]|soddisfatt[oa]|orgoglios[oa]|ce l ho fatta|ho finito|sono riuscit[oa]|mi e riuscit[oa])\b/,
  practical:/\b(consigl\w*|idee pratiche|aiutami|cosa posso fare|che faccio|cosa faccio|da dove (?:inizio|parto)|come faccio|come inizio|dammi|mi dai|come posso|organizz\w*|secondo te)\b/
 };
 const has=(k,t)=>rules[k].test(t);
 // Match stated events rather than treating a whole reply as a mood label.
 function socialEvent(t){
  if(/\b(?:non|mai|forse|vorrei|dovrei|domani|stasera|se|pensavo|avrei|pero|purtroppo)\b/.test(t))return '';
  const person=/\b(?:amico|amica|amici|amiche|fratello|sorella|cugino|cugina|mamma|papa|famiglia|ragazzo|ragazza|parenti)\b/.test(t);
  if(!person)return '';
  if(/\b(?:sono (?:andat[oa]|stat[oa]) (?:a )?(?:mangiare|magiare|pranzo|cena)|ho (?:mangiato|pranzato|cenato)|siamo (?:andati|andate) a (?:mangiare|magiare|pranzo|cena)|(?:sono (?:andat[oa]|stat[oa])|siamo stat[ie]) a (?:bere|prendere) (?:un |una )?(?:caffe|aperitivo|birra))\b/.test(t))return 'meal';
  if(/\b(?:ho (?:visto|incontrato|rivisto)|sono andat[oa] a trovare|ho fatto (?:un giro|una passeggiata)|sono uscit[oa])\b/.test(t))return 'visit';
  return '';
 }
 function everydayReply(t,turn){
  const best=t.match(/\bmiglior(?:e)? (amic[oa])\b/);
  const event=socialEvent(t);
  if(event==='meal')return best&&/\b(?:mangiare|magiare|pranzo|cena|mangiato|pranzato|cenato)\b/.test(t)?'Un pasto '+(best[1]==='amica'?'con la tua migliore amica':'col tuo migliore amico')+'. Com’è andata?':'Com’è andata in compagnia?';
  if(event==='visit')return 'Com’è stato passare del tempo insieme?';
  if(turn&&/^(?:(?:si|no|dai|eh) )?(?:(?:abbiamo|ci siamo) (?:parlato|riso|divertit[ie])(?: (?:un sacco|tanto|molto|un po|a lungo))?|(?:e stat[oa] |mi ha fatto )?(?:bene|bellissim[oa])|(?:e |mi )?(?:era|e stato) (?:da tanto|da un po)(?: che non ci vedevamo)?|non ci vedevamo da (?:un po|tanto|un sacco))$/.test(t)&&socialEvent(turn.user)&&/\b(?:com e (?:andata|stato)|come e (?:andata|stato))\b/.test(turn.assistant)){
   if(/\briso\b/.test(t))return 'Avete riso insieme. C’è un momento che ti è rimasto?';
   if(/\bparlato\b/.test(t))return 'Avete avuto tempo per parlare. C’è qualcosa che ti è rimasto di quella conversazione?';
   if(/\b(?:non ci vedevamo|da tanto|da un po)\b/.test(t))return 'Era da un po’ che non vi vedevate. Com’è stato ritrovarvi?';
   return 'Mi fa piacere che sia stato un bel momento insieme.';
  }
  return '';
 }

 function reply(input,conversations=[],now=Date.now()){
  const t=normalize(input),turn=recentTurn(conversations,input,now);
  if(!t)return 'Non riesco a leggere il messaggio. Puoi riscriverlo?';
  if(/\b(voglio (?:uccidermi|farmi del male)|mi (?:uccido|ammazzo)|voglio (?:ammazzare|uccidere|ferire) (?!il tempo)|come (?:uccidere|ammazzare|farsi del male))\b/.test(t))return 'Se tu o qualcun altro siete in pericolo immediato, contatta i servizi di emergenza e avvisa una persona di fiducia. Questa chat non può intervenire.';
  if(/^(?:no )?(?:non hai capito|non capisci|rispondi fuori tema|non c entra|non c entri|basta domande)\b/.test(t))return 'Hai ragione: mi fermo, senza cambiare discorso. Se vuoi riprendere, dimmi qual è il punto che ho frainteso.';
  if(/\b(?:non voglio consigli|voglio solo sfogarmi|(?:voglio che (?:tu )?mi ascolti)|(?:mi |ti )?basta ascoltarmi)\b/.test(t))return 'Ti ascolto. Non serve cercare subito una soluzione.';
  // Recognize a clear sign-off, not a question or a complaint about sleep.
  if(/^(?:(?:ok|va bene|grazie(?: mille)?|ciao) )?(?:buona ?notte|notte(?: notte)?|sogni d oro)(?: a domani| ci sentiamo domani)?$/.test(t))return 'Buonanotte! Riposa bene.';
  if(!/\?/.test(input)&&/^(?:(?:ok|va bene|dai|vabbe|allora|comunque|boh|bo) )*(?:(?:mi sa che|penso che|credo che) )?(?:(?:ora|adesso) )?(?:vado(?: a (?:letto|dormire|nanna)| a mettermi a letto)|(?:me ne )?vado a nanna|mi (?:metto a letto|butto a letto)|me ne vado a letto|vado a farmi una dormita|(?:mi sa che )?mi corico)(?: ora| adesso| dai| va| buona ?notte| notte| a domani| ci sentiamo domani)*$/.test(t))return 'Buonanotte! Riposa bene.';
  if(/^(?:(?:ok|va bene|dai|ciao|grazie(?: mille)?) )*(?:a domani|ci sentiamo domani|a dopo|ci sentiamo dopo|a presto|alla prossima)(?: ciao)?$/.test(t))return /domani/.test(t)?'A domani!':'A presto!';
  if(/^(?:ok|okay|va bene|perfetto|grazie(?: mille)?|ottimo|grande|capito|d accordo)$/.test(t))return /grazie/.test(t)?'Figurati.':'Va bene.';
  if(/^(?:si|esatto|si esatto|no|non proprio)(?: grazie)?$/.test(t)){
   if(/^(?:no|non proprio)/.test(t))return 'Va bene, non insisto.';
   if(turn?.assistant.includes('passo da dieci minuti'))return 'Scegli una cosa che puoi iniziare e lasciare in ordine in dieci minuti. Parti da quella, senza dover finire tutto.';
   return turn?'Capito. Rimaniamo su questo.':'Capito.';
  }
  const greeting='(?:ciao|ehi|ehy|he+i|he+y|hei|hey|ei|oh|salve|buongiorno|buonasera|bella)';
  const casual=new RegExp('^(?:'+greeting+'(?: )?){1,3}(?:come va|come stai|tutto bene|che si dice|come butta)?$');
  if(t==='tutto bene'&&!/\?/.test(input)&&turn&&/\b(?:come va|come stai|come ti senti|come butta)\b/.test(turn.assistant))return 'Mi fa piacere sentirlo.';
  if(casual.test(t)||/^(?:come va|come stai|tutto bene|che si dice|come butta)$/.test(t))return 'Ciao! Come va oggi?';
  if(/^(?:ci sta|ci puo stare|mi sa di si|va bene dai|dai ok|ok dai|va beh|vabbe|amen|a posto|apposto)$/.test(t))return 'Ci sta.';
  const checkin=turn&&/\b(?:come va|come stai|come ti senti|come butta)\b/.test(turn.assistant);
  const courtesy='(?:(?:tutto|sto|va|oggi|direi|dai|mah) )*';
  const tail='(?: dai| comunque| oggi| insomma| per ora)*(?: grazie(?: mille| davvero| di cuore| tante)?)?(?: e tu| e a te| tu come stai| e tu come stai)?';
  const exchange=t.replace(/^(?:beh|be|boh|bo) /,'');
  const positiveCheck=new RegExp('^'+courtesy+'(?:benissimo|benone|molto bene|abbastanza bene|tutto bene|bene|alla grande|tutto a posto|tutto ok)'+tail+'$');
  const negativeCheck=new RegExp('^'+courtesy+'(?:molto male|malissimo|male|non bene|non benissimo|non troppo bene|non tanto bene|non va tanto bene|una schifezza|da schifo)'+tail+'$');
  const neutralCheck=new RegExp('^'+courtesy+'(?:cosi cosi|si tira avanti|non c e male|niente male|non mi lamento|potrebbe andare meglio|me la cavo|si va avanti|una giornata normale)'+tail+'$');
  const asksBack=/\b(?:e tu|e a te|tu come stai)\b/.test(exchange);
  if(positiveCheck.test(exchange))return asksBack?'Mi fa piacere che tu stia bene! Io ci sono.':'Mi fa piacere sentirlo.'+(!/\bgrazie\b/.test(exchange)&&checkin?' È successo qualcosa di bello oggi?':'');
  if(negativeCheck.test(exchange))return 'Mi spiace. Ti va di raccontarmi cosa non è andato?';
  if(neutralCheck.test(exchange))return checkin?'Capito. C’è qualcosa in particolare che ti è rimasto della giornata?':'Capito, una giornata così così.';
  if(checkin&&/^(?:e tu|e a te|tu come stai|tu come va)$/.test(exchange))return 'Io ci sono, grazie! E tu come stai?';
  if(/^(?:bella grazie|grazie zio|grazie davvero|grande grazie|grazie fra|grazie fratello)$/.test(t))return 'Figurati!';
  if(/^(?:e )?(?:infatti|figurati|appunto|gia|esattamente|proprio cosi)$/.test(t))return 'Capito.';
  if(/^(?:ho fatto|fatto|ci sono riuscito|ci sono riuscita|alla fine l ho fatto)$/.test(t))return turn?'Com’è andata?':'Com’è andata? Se vuoi, dimmi cosa hai fatto.';
  if(/\b(?:oggi non ne ho|non ne ho|non ho)(?: proprio)? (?:lo )?sbatt(?:i|imento)\b|\bnon (?:me )?la sento\b|\b(?:non ho|senza) (?:un briciolo di )?voglia\b/.test(t)){
   if(has('work',t))return 'Dopo il lavoro non te la senti. Lasciamo stare i piani per un attimo: vuoi sfogarti o pensare a una cosa davvero piccola?';
   return 'Oggi non te la senti. Non serve forzarti a fare tutto: se vuoi, partiamo da cosa ti pesa di più.';
  }
  if(/\b(?:che palle|che sbatti|mi girano|mi rode|mi ha fatto girare|sono stufo|sono stufa|mi sono rott[oa])\b/.test(t)){
   if(has('work',t))return 'Sembra che al lavoro qualcosa ti abbia proprio fatto innervosire. Che cosa è successo?';
   return 'Che rottura. È successo qualcosa di preciso?';
  }
  if(/\b(?:sono a pezzi|mi ha distrutto|mi trascino|mi sento cott[oa])\b/.test(t)&&!has('practical',t)){
   return has('work',t)?'Il lavoro ti ha lasciato a pezzi. Vuoi raccontarmi qual è stato il momento più pesante?':'Sembra una di quelle giornate che ti svuotano. Vuoi raccontarmi com’è andata?';
  }
  if(/^(?:bo+h?|mah|mha|non so|non saprei|bella domanda|e chi lo sa)(?: raga| zio| fra)?$/.test(t)){
   if(turn?.assistant.includes('discussione al lavoro'))return 'Non devi saperlo subito. Possiamo partire da una sola cosa: qual è la frase che ti è rimasta in testa?';
   return 'Ci sta non saperlo. Non serve decidere adesso.';
  }
  if(turn&&/^(?:e |ma )?(?:poi|adesso|ora|quindi|mo) (?:che|cosa) faccio(?: ora)?$/.test(t)){
   if(has('work',turn.user)&&has('conflict',turn.user))return 'Prima riprendi la discussione con calma: scrivi la frase o il fatto preciso e cosa vorresti cambiasse.';
   if(has('home',turn.user)||has('project',turn.user))return 'Parti da una cosa sola che ti faccia avanzare: scrivi il prossimo passaggio e prepara quello che ti serve per cominciarlo.';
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
  if(anxious&&work)return 'Vuoi parlare di cosa ti preoccupa al lavoro? Possiamo partire da un episodio preciso, senza cercare subito di risolvere tutto.';
  if(positive&&projectName)return 'È bello che ci sia qualcosa di positivo con '+projectName+'. Che cosa è andato meglio di quanto ti aspettassi?';
  if(positive&&!/\b(non sono|non mi sento)\b/.test(t))return 'Sono contento che sia andata bene. C’è un momento preciso che vorresti ricordare?';
  if(projectName)return 'Rimaniamo su '+projectName+'. Mi aiuti a capire se vuoi raccontarmi com’è andata o ragionare sulla prossima cosa da fare?';
  const everyday=everydayReply(t,turn);
  if(everyday)return everyday;
  return 'Non sono sicuro di aver letto bene il punto. Se ti va, dimmi cosa conta di più di quello che hai appena scritto.';
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={reply};
 else window.humanBaglioreReply=reply;
})();
