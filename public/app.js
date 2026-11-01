const message=document.querySelector('#message');
let slots=[];let catalog={};let materialLimits={plasticShareMax:50};
async function api(path,method='GET',body) {
  const response=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json();if(!response.ok)throw Error(result.error||'Request failed');return result;
}
function value(id) {return document.querySelector('#'+id).value;}
function blockSpec() {return {arrangement:value('block-arrangement'),displacement:value('block-displacement'),cylinders:Number(value('block-cylinders'))};}
function inductionSpec() {return {id:value('part-induction'),psi:Number(value('part-induction-psi'))};}
function transmissionSpec() {return {finalDrive:Number(value('part-final-drive'))};}
function materialsSpec() {return {metal:value('part-metal'),plastic:value('part-plastic'),plasticShare:Number(value('part-plastic-share'))};}
function spec() {
  return Object.fromEntries(slots.map(slot=>[slot.key,
    slot.key==='block'?blockSpec()
    :slot.key==='induction'?inductionSpec()
    :slot.key==='transmission'?transmissionSpec()
    :slot.key==='materials'?materialsSpec()
    :value('part-'+slot.key)]));
}
function debounce(fn,ms) {let timer;return(...args)=>{clearTimeout(timer);timer=setTimeout(()=>fn(...args),ms);};}
const retune=debounce(()=>simulate(),120);
function stat(label,value) {
  const item=document.createElement('li');const name=document.createElement('span');name.textContent=label;
  const out=document.createElement('strong');out.textContent=value;item.append(name,out);return item;
}
function renderReliability(percent) {
  const gauge=document.querySelector('#reliability-gauge');gauge.hidden=false;
  gauge.setAttribute('aria-valuenow',percent);
  gauge.classList.remove('warn','bad');
  if(percent<70)gauge.classList.add(percent<45?'bad':'warn');
  document.querySelector('#reliability-value').textContent=percent+'%';
  document.querySelector('#reliability-fill').style.height=Math.max(0,Math.min(100,percent))+'%';
}
function renderStats(result) {
  const stats=result.stats;const box=document.querySelector('#stats');box.hidden=false;
  const list=document.querySelector('#stat-list');list.replaceChildren();
  list.append(
    stat('Power',stats.power+' hp @ '+stats.peakRpm+' rpm'),
    stat('Torque',stats.torque+' Nm'),
    stat('Rev ceiling',stats.maxRpm+' rpm'),
    stat('Displacement',stats.displacement+' L'),
    stat('Effective compression',stats.effectiveCompression+':1'),
    stat('Airflow',stats.airflow+(stats.boost?' ('+stats.boost+' bar / '+stats.boostPsi+' psi boost)':' (naturally aspirated)')),
    stat('Fuel needs',stats.requiredOctane+' octane'),
    stat('Drivetrain',stats.drivetrain),
    stat('0–100 km/h',stats.zeroToHundred+' s (est.)'),
    stat('Top speed',stats.topSpeed+' km/h (est.)'),
    stat('Weight',stats.weight+' kg'),
    stat('Cost','$'+stats.cost.toLocaleString()),
    stat('Economy',stats.economy+' L/100km'),
    stat('Reliability',stats.reliability+'%'),
    stat('Score',stats.score)
  );
  const warnings=document.querySelector('#warnings');warnings.replaceChildren();
  for(const warning of result.warnings) {
    const item=document.createElement('li');item.className='warning';item.textContent=warning;warnings.append(item);
  }
  renderReliability(stats.reliability);
}
async function simulate() {
  try {renderStats(await api('/simulate','POST',spec()));} catch(error) {message.textContent=error.message;}
}
async function loadBuilds() {
  const list=document.querySelector('#builds');list.replaceChildren();
  for(const build of await api('/builds')) {
    const item=document.createElement('li');
    const text=document.createElement('span');text.textContent=build.name+' — '+build.power+' hp, '+build.torque+' Nm, '+build.weight+' kg, reliability '+build.reliability+'%, score '+build.score;
    const remove=document.createElement('button');remove.textContent='Delete';remove.className='secondary';remove.onclick=()=>action(()=>api('/builds/'+build.id,'DELETE'));
    item.append(text,remove);list.append(item);
  }
  if(!list.children.length){const empty=document.createElement('li');empty.textContent='No saved builds yet. Build one above.';list.append(empty);}
}
function partOption(part) {const option=document.createElement('option');option.value=part.id;option.textContent=part.name;return option;}
function selectControl(id,parts,hint,defaultValue) {
  const select=document.createElement('select');select.id=id;select.onchange=simulate;
  for(const part of parts){const option=partOption(part);option.title=hint;select.append(option);}
  if(defaultValue)select.value=defaultValue;
  return select;
}
function numberControl(id,min,max,step,value) {
  const input=document.createElement('input');input.type='number';input.id=id;
  input.min=min;input.max=max;input.step=step;input.value=value;input.oninput=retune;
  return input;
}
function sliderControl(id,min,max,value) {
  const input=document.createElement('input');input.type='range';input.className='slider';input.id=id;
  input.min=min;input.max=max;input.step=1;input.value=value;input.oninput=()=>{updateShareLabel();retune();};
  return input;
}
function field(labelText,control) {const label=document.createElement('label');label.textContent=labelText+' ';label.append(control);return label;}
function updateShareLabel() {
  const share=Number(value('part-plastic-share'));
  document.querySelector('#plastic-share-label').textContent=share+'% plastic (per 1%: −0.15% reliability, −0.20% price)';
}
function syncInduction() {
  const part=catalog.induction.find(entry=>entry.id===value('part-induction'));
  const psi=document.querySelector('#part-induction-psi');
  if(part.boostPsiMax){psi.disabled=false;psi.max=part.boostPsiMax;psi.value=part.boostPsi;}
  else {psi.disabled=true;psi.value=0;}
}
async function loadCatalog() {
  const data=await api('/catalog');slots=data.slots;catalog=data.catalog;
  materialLimits=data.materialLimits||{plasticShareMax:50};
  const arrangements=data.arrangements||[];const displacements=data.displacements||[];const limits=data.blockLimits||{min:3,max:16};
  const gearing=data.transmissionLimits||{minFinalDrive:2.2,maxFinalDrive:5.6,defaultFinalDrive:3.9};
  const form=document.querySelector('#part-form');
  for(const slot of slots) {
    if(slot.key==='block') {
      form.append(field('Arrangement',selectControl('block-arrangement',arrangements,'Engine layout: inline, VR, flat, V, W, X, or radial.','inline')));
      form.append(field('Displacement',selectControl('block-displacement',displacements,'How big each cylinder is, up to 1.0 L. Total displacement is cylinders times this size.','standard')));
      form.append(field('Cylinders',numberControl('block-cylinders',limits.min,limits.max,1,4)));
      continue;
    }
    if(slot.key==='induction') {
      const label=document.createElement('label');label.textContent=slot.label+' ';
      const select=selectControl('part-induction',catalog.induction,slot.hint);
      const psi=numberControl('part-induction-psi',0,1,1,0);
      const boost=document.createElement('span');boost.textContent='Boost (psi) ';
      label.append(select,boost,psi);form.append(label);
      select.onchange=()=>{syncInduction();simulate();};
      continue;
    }
    if(slot.key==='transmission') {
      form.append(field('Final drive',numberControl('part-final-drive',gearing.minFinalDrive,gearing.maxFinalDrive,0.05,gearing.defaultFinalDrive)));
      continue;
    }
    if(slot.key==='materials') {
      form.append(field('Metal castings',selectControl('part-metal',data.metals||[],slot.hint,'aluminum')));
      form.append(field('Plastic composite',selectControl('part-plastic',data.plastics||[],slot.hint)));
      form.append(field('Plastic share',sliderControl('part-plastic-share',0,materialLimits.plasticShareMax,0)));
      const shareLabel=document.createElement('span');shareLabel.id='plastic-share-label';shareLabel.className='share-label';
      form.append(shareLabel);updateShareLabel();
      continue;
    }
    const label=document.createElement('label');label.textContent=slot.label+' ';
    const select=selectControl('part-'+slot.key,catalog[slot.key]||[],slot.hint,slot.key==='drivetrain'?'rwd':undefined);
    label.append(select);form.append(label);
  }
  syncInduction();
  await simulate();
}
async function action(fn) {message.textContent='';try{await fn();await loadBuilds();}catch(error){message.textContent=error.message;}}
document.querySelector('#save-form').onsubmit=event=>{
  event.preventDefault();const input=event.currentTarget.elements.name;
  action(async()=>{await api('/builds','POST',{name:input.value,spec:spec()});input.value='';});
};
action(async()=>{await loadCatalog();await loadBuilds();});
