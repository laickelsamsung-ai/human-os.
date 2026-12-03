'use strict';
(function(){
 function key(date){
  const n=x=>String(x).padStart(2,'0');
  return date.getFullYear()+'-'+n(date.getMonth()+1)+'-'+n(date.getDate());
 }
 function report(data, now){
  const end=key(now), weekStart=new Date(now);
  weekStart.setDate(weekStart.getDate()-6);
  const start=key(weekStart), inWeek=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&start<=day&&day<=end;
  const lines=[];
  const days=(Array.isArray(data.days)?data.days:[]).filter(d=>d&&inWeek(d.date));
  for(const d of days){
   const text=typeof d.notes==='string'?d.notes.trim():'';
   const hasEnergy=typeof d.energy==='number'&&Number.isFinite(d.energy)&&d.energy>=0&&d.energy<=10;
   if(text||hasEnergy)lines.push({day:d.date,text,energy:hasEnergy?d.energy:null,kind:'Diario'});
  }
  for(const t of Array.isArray(data.thoughts)?data.thoughts:[]){
   if(!t||typeof t.text!=='string'||!t.text.trim()||typeof t.createdAt!=='string')continue;
   const at=new Date(t.createdAt);
   if(!Number.isFinite(at.getTime()))continue;
   const day=key(at);
   if(inWeek(day))lines.push({day,text:t.text.trim(),energy:null,kind:'Nota rapida'});
  }
  const measurements=new Map();
  for(const entry of lines) if(entry.energy!==null)measurements.set(entry.day,entry.energy);
  const energies=[...measurements.values()];
  const checkIns=energies.length;
  const lower=energies.filter(n=>n<=5).length;
  return {days:new Set(lines.map(l=>l.day)).size,checkIns,lower,sources:lines.sort((a,b)=>b.day.localeCompare(a.day))};
 }
 function recall(data){
  const validDate=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day);
  const validText=text=>typeof text==='string'&&text.trim();
  const diary=(Array.isArray(data.days)?data.days:[]).filter(n=>n&&validDate(n.date)&&validText(n.notes)).map(n=>({ms:new Date(n.date+'T00:00:00').getTime(),text:n.notes.trim(),where:'Diario'}));
  const thoughts=(Array.isArray(data.thoughts)?data.thoughts:[]).filter(n=>n&&typeof n.createdAt==='string'&&validText(n.text)).map(n=>({ms:new Date(n.createdAt).getTime(),text:n.text.trim(),where:'Pensieri'}));
  const latest=[...diary,...thoughts].filter(n=>Number.isFinite(n.ms)).sort((a,b)=>b.ms-a.ms)[0];
  if(!latest)return 'Non trovo ancora note nel Diario o nei Pensieri.';
  const date=new Intl.DateTimeFormat('it-IT',{dateStyle:'long'}).format(latest.ms);
  const excerpt=latest.text.length>260?latest.text.slice(0,259)+'…':latest.text;
  return 'La nota più recente che trovo è in '+latest.where+', del '+date+': «'+excerpt+'».';
 }
 if(typeof document==='undefined'){module.exports={report,recall};return;}
 window.humanJournalRecall=recall;
 const get=id=>document.getElementById(id);
 const input=get('quickDiaryText'), save=get('quickDiarySave'), status=get('quickDiaryStatus'), dialog=get('journalWeekDialog');
 if(!input||!save||!status||!dialog)return;
 save.addEventListener('click',()=>{
  const text=input.value.trim();
  if(!text){status.textContent='Scrivi una frase prima di salvarla.';return;}
  if(text.length>4000){status.textContent='La nota può contenere al massimo 4.000 caratteri.';return;}
  const previous=state.thoughts;
  state.thoughts=[...previous,{id:crypto.randomUUID?.()||String(Date.now()),text,createdAt:new Date().toISOString()}];
  try{persist()}catch{state.thoughts=previous;status.textContent='Nota non salvata. Il testo è ancora qui.';return;}
  input.value='';status.textContent='Nota salvata ✓';renderThoughts();
 });
 const weekHome=get('journalWeekHome');
 const home=get('home');
 function suggestReview(){
  if(!weekHome)return;
  const {days}=report(state,new Date());
  weekHome.hidden=days<2;
  weekHome.textContent=days>=2?'Riepilogo pronto · '+days+' giorni':'Riepilogo pronto';
 }
 if(weekHome&&home){
  new MutationObserver(suggestReview).observe(home,{attributes:true,attributeFilter:['class']});
  weekHome.addEventListener('click',()=>{tab('chat');get('journalWeekOpen').click()});
  suggestReview();
 }
 get('journalWeekOpen').addEventListener('click',()=>{
  const {days,checkIns,lower,sources}=report(state,new Date());
  const text=!sources.length?'Non trovo note o registrazioni di energia negli ultimi 7 giorni. Scrivi una nota nel Diario e riprova.':days===1?'Ho ritrovato appunti di una sola giornata. È troppo presto per individuare una ricorrenza.':'Ho ritrovato appunti in '+days+' giorni diversi.'+(checkIns?' Hai indicato l’energia in '+checkIns+(checkIns===1?' giorno.':' giorni.'):'')+' Puoi rileggere le fonti qui sotto: non deduco come stavi dal solo testo.';
  const pattern=checkIns>=3&&lower>=2?' Hai segnato energia a 5/10 o meno in '+lower+' giorni su '+checkIns+'. Nei prossimi giorni potresti annotare cosa ti ha fatto recuperare un po’ di energia.':'';
  get('journalWeekSummary').textContent=text+pattern;
  const list=get('journalWeekSources');
  list.replaceChildren();
  const format=new Intl.DateTimeFormat('it-IT',{dateStyle:'medium'});
  for(const row of sources.slice(0,40)){
   const li=document.createElement('li');
   const d=new Date(row.day+'T12:00:00');
   const title=document.createElement('strong');
   const label=Number.isFinite(d.getTime())?format.format(d):row.day;
   title.textContent=label+' · '+row.kind+(row.energy!==null?' · Energia '+row.energy+'/10':'');
   li.append(title);
   if(row.text){const p=document.createElement('p');p.style.overflowWrap='anywhere';p.style.whiteSpace='pre-wrap';p.textContent=row.text;li.append(p);}
   list.append(li);
  }
  if(sources.length>40){const li=document.createElement('li');li.textContent='Mostro 40 fonti su '+sources.length+'. Le altre restano nel Diario e in Pensieri.';list.append(li);}
  dialog.showModal();
 });
})();
