'use strict';

const STORAGE_KEY = 'cuttrack-state-v1';
const bmrProfileControlsMarkup = document.getElementById('bmrProfileControls').innerHTML;
const dateKey = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const todayKey = () => dateKey(new Date());
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":"&#39;" }[c]));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const round1 = n => Math.round(n * 10) / 10;
const finite = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const sum = (items, key) => items.reduce((total, item) => total + finite(item[key]), 0);
const sumDisplayedFoods = (items,key='kcal') => items.reduce((total,item)=>total+Math.round(finite(item[key])),0);
const NUTRIENTS = ['kcal','protein','carbs','fat','fiber','sugar','sodium','potassium','calcium','iron','vitaminC'];
const FOOD_UNITS = ['g','oz','ml','tsp','tbsp','cup','handful','pinch','slice','scoop','tin','tin (drained)','item','item (small)','item (medium)','item (large)'];
const DEFAULT_UNIT_GRAMS = {tsp:5,tbsp:15,cup:240,handful:30,pinch:.3,slice:30,scoop:30,tin:200,'tin (drained)':140,item:100,'item (small)':50,'item (medium)':100,'item (large)':150};
const CANONICAL_FOODS = [
  {name:'banana',category:'Fruit',unitGrams:{item:118,'item (small)':101,'item (medium)':118,'item (large)':136},per100:{kcal:89,protein:1.1,carbs:22.8,fat:.3,fiber:2.6,sugar:12.2,potassium:358}},
  {name:'chicken breast, cooked',category:'Meat',aliases:['chicken breast','cooked chicken'],unitGrams:{slice:30},per100:{kcal:165,protein:31,carbs:0,fat:3.6,sodium:74,potassium:256,iron:1}},
  {name:'egg, whole',category:'Protein',aliases:['egg','eggs','whole egg'],unitGrams:{item:50,'item (small)':38,'item (medium)':50,'item (large)':56},per100:{kcal:143,protein:12.6,carbs:.7,fat:9.5,sugar:.4,sodium:142,potassium:138,calcium:56,iron:1.8,vitaminC:0}},
  {name:'oats, dry',category:'Grains',aliases:['oats','rolled oats'],unitGrams:{cup:80,tbsp:5},per100:{kcal:389,protein:16.9,carbs:66.3,fat:6.9,fiber:10.6,sugar:0.9,sodium:2,iron:4.7}},
  {name:'milk, whole',category:'Dairy',aliases:['whole milk','milk'],unitGrams:{ml:1,cup:244,tbsp:15},per100:{kcal:61,protein:3.2,carbs:4.8,fat:3.3,sugar:5,sodium:43,potassium:132,calcium:113}},
  {name:'whey protein powder',category:'Supplements',aliases:['protein powder','whey protein'],unitGrams:{scoop:30},per100:{kcal:400,protein:80,carbs:8,fat:5,sugar:4,sodium:300}},
  {name:'peanut butter',category:'Spreads',unitGrams:{tbsp:16,tsp:5},per100:{kcal:588,protein:25,carbs:20,fat:50,fiber:6,sugar:9,sodium:459,potassium:649,calcium:43,iron:1.9}},
  {name:'salmon, cooked',category:'Seafood',aliases:['salmon'],unitGrams:{slice:30},per100:{kcal:206,protein:22,carbs:0,fat:12.4,sodium:59,potassium:384,calcium:9,iron:.3}},
  {name:'white rice, cooked',category:'Grains',aliases:['rice','cooked rice'],unitGrams:{cup:158,tbsp:10},per100:{kcal:130,protein:2.7,carbs:28.2,fat:.3,fiber:.4,sugar:.1,sodium:1,potassium:35}},
  {name:'olive oil',category:'Oils',unitGrams:{tsp:4.5,tbsp:13.5},per100:{kcal:884,protein:0,carbs:0,fat:100}}
];

function initialState() {
  const date = todayKey();
  const foods = [
    { id:'seed1', name:'6 Eggs with Cheddar', grams:240, meal:'Breakfast', kcal:460, protein:34, carbs:4, fat:34, fiber:0, sugar:2, sodium:650, potassium:480, calcium:280, iron:5, vitaminC:0, iconKey:'6 eggs with cheddar' },
    { id:'seed2', name:'3 Protein Weetabix + Oat Milk', grams:300, meal:'Breakfast', kcal:420, protein:32, carbs:58, fat:7, fiber:12, sugar:9, sodium:420, potassium:580, calcium:350, iron:8, vitaminC:0, iconKey:'protein weetabix oat milk' },
    { id:'seed3', name:'Sweet Cocoa Cup', grams:180, meal:'Breakfast', kcal:190, protein:12, carbs:25, fat:4, fiber:5, sugar:10, sodium:180, potassium:260, calcium:220, iron:3, vitaminC:0, iconKey:'sweet cocoa cup' },
    { id:'seed4', name:'Canned Pink Salmon (200g)', grams:200, meal:'Lunch', kcal:262, protein:44, carbs:0, fat:8, fiber:0, sugar:0, sodium:670, potassium:700, calcium:70, iron:1, vitaminC:0, iconKey:'canned pink salmon' },
    { id:'seed5', name:'3 Haribo Goldbears', grams:25, meal:'Snacks', kcal:86, protein:2, carbs:21, fat:0, fiber:0, sugar:17, sodium:12, potassium:8, calcium:2, iron:0, vitaminC:0, iconKey:'haribo goldbears' }
  ];
  const weights = [];
  for (let i=6;i>=0;i--) {
    const d = new Date();
    d.setDate(d.getDate()-i);
    weights.push({ date:dateKey(d), kg:round1(91.4-i*0.1) });
  }
  return {
    selectedDate: date,
    sampleData:true,
    days:{ [date]:foods },
    activities:{ [date]:[
      { id:'act1', title:'Weights', category:'Weights', durationMinutes:50, distanceKm:null, metCode:'02050', met:6, gross:455, net:379, raw:'Weights • 50 min' },
      { id:'act2', title:'Ran 5km', category:'Run', durationMinutes:25, distanceKm:5, metCode:'12080', met:11.8, gross:447, net:410, raw:'ran 5km • 25 min' }
    ] },
    weights,
    library:{},
    iconHistory:{
      '6 eggs with cheddar':{key:'6 eggs with cheddar',displayName:'6 Eggs with Cheddar',emoji:'🍳',bgColor:'#f59e0b',svg:'',mode:'emoji',useCount:1,updatedAt:Date.now()},
      'protein weetabix oat milk':{key:'protein weetabix oat milk',displayName:'3 Protein Weetabix + Oat Milk',emoji:'🌾',bgColor:'#f59e0b',svg:'',mode:'emoji',useCount:1,updatedAt:Date.now()},
      'sweet cocoa cup':{key:'sweet cocoa cup',displayName:'Sweet Cocoa Cup',emoji:'☕',bgColor:'#8b5cf6',svg:'',mode:'emoji',useCount:1,updatedAt:Date.now()},
      'canned pink salmon':{key:'canned pink salmon',displayName:'Canned Pink Salmon',emoji:'🐟',bgColor:'#fb7185',svg:'',mode:'emoji',useCount:1,updatedAt:Date.now()},
      'haribo goldbears':{key:'haribo goldbears',displayName:'Haribo Goldbears',emoji:'🐻',bgColor:'#f43f5e',svg:'',mode:'emoji',useCount:1,updatedAt:Date.now()}
    },
    targets:{ weight:91, goalWeight:86, calories:2000, protein:170, carbs:180, fat:65, fiber:30, sugar:50, sodium:2300, potassium:3500, calcium:1000, iron:8, vitaminC:90 },
    profile:{ sex:'', age:'', heightCm:'', manualBmr:'' },
    settings:{ iconStyle:'emoji', textOnly:false, model:'gemini-3.8-flash', customModel:'', balanceMode:'target', burnDisplay:'adjusted', parsedFoods:{}, offCache:{} },
    apiKey:''
  };
}

let state;
try { state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || initialState(); }
catch (_) { state = initialState(); }
let activeTab='diary';
function ensureStateShape(){
  state.days=state.days&&typeof state.days==='object'?state.days:{};
  state.activities=state.activities&&typeof state.activities==='object'?state.activities:{};
  Object.keys(state.days).forEach(date=>{if(!Array.isArray(state.days[date]))state.days[date]=[];else state.days[date]=state.days[date].filter(item=>item&&typeof item==='object');});
  Object.keys(state.activities).forEach(date=>{if(!Array.isArray(state.activities[date]))state.activities[date]=[];else state.activities[date]=state.activities[date].filter(item=>item&&typeof item==='object');});
  state.library=state.library&&typeof state.library==='object'?state.library:{};
  Object.keys(state.library).forEach(key=>{if(!state.library[key]||typeof state.library[key]!=='object')delete state.library[key];});
  const starterFood=state.library['homemade cholent bowl'];
  if(starterFood&&normalizeName(starterFood.name)==='homemade cholent bowl'&&starterFood.source!=='Saved')delete state.library['homemade cholent bowl'];
  state.weights=Array.isArray(state.weights)?state.weights.filter(point=>point&&typeof point==='object'):[];
  state.iconHistory=state.iconHistory&&typeof state.iconHistory==='object'?state.iconHistory:{};
  state.settings=state.settings&&typeof state.settings==='object'?state.settings:{};
  state.settings={...initialState().settings,...state.settings};
  state.targets=state.targets||initialState().targets;
  state.targets={...initialState().targets,...state.targets};
  state.profile=state.profile&&typeof state.profile==='object'?state.profile:{};
  state.profile.sex=state.profile.sex||state.profile.gender||'';
  state.profile.age=state.profile.age??'';
  state.profile.heightCm=state.profile.heightCm||state.profile.height||'';
  if(state.profile.manualBmr===''||state.profile.manualBmr==null){
    state.profile.manualBmr=state.profile.bmr||state.profile.pmi||state.profile.PMI||state.targets.manualBmr||state.targets.pmi||'';
  }
  state.settings.parsedFoods=state.settings.parsedFoods&&typeof state.settings.parsedFoods==='object'?state.settings.parsedFoods:{};
  state.settings.offCache=state.settings.offCache&&typeof state.settings.offCache==='object'?state.settings.offCache:{};
  Object.values(state.days).forEach(items=>items.forEach(item=>{
    NUTRIENTS.forEach(key=>item[key]=finite(item[key]));
    item.grams=Math.max(0,finite(item.grams)||100);
    item.source=item.source||'Cached';
    item.reference=item.reference||{per100:Object.fromEntries(NUTRIENTS.map(key=>[key,finite(item[key])*100/item.grams])),unitGrams:item.unitGrams||{}};
    item.quantity=finite(item.quantity)||item.grams;
    item.unit=item.unit||'g';
  }));
  Object.values(state.activities).forEach(items=>items.forEach(activity=>calculateActivity(activity)));
}
ensureStateShape();
state.selectedDate=todayKey();
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function normalizeName(name) { return String(name || '').trim().toLowerCase().replace(/\s+/g,' ').replace(/[^\w\s-]/g,''); }
function canonicalFood(name){
  const key=normalizeName(name);
  return CANONICAL_FOODS.find(food=>[food.name,...(food.aliases||[])].some(value=>{
    const alias=normalizeName(value);
    return alias===key||key.startsWith(`${alias} `)||key.startsWith(`${alias},`)||key.startsWith(`${alias} (`);
  }));
}
function nutrientValues(per100,grams){const scale=Math.max(0,finite(grams))/100;return Object.fromEntries(NUTRIENTS.map(key=>[key,round1(finite(per100[key])*scale)]));}
function unitGrams(food,unit,quantity){
  const q=Math.max(0,finite(quantity)),unitKey=String(unit||'g').toLowerCase();
  if(unitKey==='g'||unitKey==='ml')return q;
  if(unitKey==='oz')return q*28.3495;
  const base=(food?.unitGrams||{})[unitKey]??(unitKey==='tin'||unitKey==='tin (drained)'?food?.packWeightG:unitKey.startsWith('item')?food?.unitGrams?.item:undefined)??DEFAULT_UNIT_GRAMS[unitKey]??100;
  return q*finite(base);
}
function foodReference(food){
  const values=food.per100||food.per100g||food.nutrientsPer100||{};
  if(Object.keys(values).length)return values;
  const grams=Math.max(1,finite(food.referenceGrams||food.grams||100));
  return Object.fromEntries(NUTRIENTS.map(key=>[key,finite(food[key])/grams*100]));
}
function scaledFoodValues(food,grams){
  const ref=foodReference(food),scale=Math.max(0,finite(grams))/100;
  return Object.fromEntries(NUTRIENTS.map(key=>[key,round1(finite(ref[key])*scale)]));
}
function refreshFoodItem(item,grams){
  if(item.locked)return;
  const values=scaledFoodValues(item.reference||state.library[item.foodKey]||canonicalFood(item.canonicalName||item.name)||item,grams);
  Object.assign(item,values,{grams:Math.max(0,finite(grams))});
}

function sanitizeSvg(input) {
  if (!input || typeof input !== 'string') return '';
  const doc = new DOMParser().parseFromString(input, 'image/svg+xml');
  if (doc.querySelector('parsererror')) return '';
  const root = doc.documentElement;
  if (!root || root.localName.toLowerCase() !== 'svg') return '';
  const allowed = new Set(['svg','g','path','circle','ellipse','rect','polygon','line','polyline']);
  [...root.querySelectorAll('*')].forEach(el => {
    if (!allowed.has(el.localName.toLowerCase())) el.remove();
  });
  const all = [root, ...root.querySelectorAll('*')];
  all.forEach(el => {
    [...el.attributes].forEach(attr => {
      const name = attr.name.toLowerCase();
      const value = attr.value;
      if (name.startsWith('on') || name === 'style' || name === 'href' || name === 'xlink:href' ||
          /javascript:|https?:|data:|url\(/i.test(value)) el.removeAttribute(attr.name);
    });
  });
  root.setAttribute('width','38');
  root.setAttribute('height','38');
  root.setAttribute('aria-hidden','true');
  root.setAttribute('viewBox','0 0 40 40');
  return new XMLSerializer().serializeToString(root);
}

function iconMarkup(foodName, emojiFallback = '') {
  const key = normalizeName(foodName);
  const cached = state.iconHistory[key];
  if (state.settings.textOnly) return `<div class="food-icon" style="background:#1e293b"><span>${escapeHtml((cached?.emoji || emojiFallback || '•').slice(0,2))}</span></div>`;
  if (state.settings.iconStyle === 'emoji') {
    const emoji = cached?.emoji || emojiFallback || '🍽';
    const color = cached?.bgColor || '#1e293b';
    return `<div class="food-icon" style="background:${escapeHtml(color)}"><span>${escapeHtml(emoji)}</span></div>`;
  }
  const svg = sanitizeSvg(cached?.svg);
  if (svg) return `<div class="food-icon" style="background:${escapeHtml(cached?.bgColor || '#1e293b')}">${svg}</div>`;
  return `<div class="food-icon" style="background:${escapeHtml(cached?.bgColor || '#1e293b')}"><span>${escapeHtml(cached?.emoji || emojiFallback || '🍽')}</span></div>`;
}

function ringSvg(value, target, color) {
  const pct = target > 0 ? clamp(value / target, 0, 1) : 0;
  const r=25;
  const dash=2*Math.PI*r;
  const offset=dash*(1-pct);
  return `<svg viewBox="0 0 68 68"><circle class="track" cx="34" cy="34" r="${r}"/><circle class="value" cx="34" cy="34" r="${r}" stroke="${color}" stroke-dasharray="${dash}" stroke-dashoffset="${offset}"/></svg>`;
}

function renderDiary() {
  const date=state.selectedDate;
  const foods=(state.days[date]||[]);
  const activities=(state.activities[date]||[]);
  const consumed=sumDisplayedFoods(foods);
  const rawActive=activities.reduce((total,a)=>total+finite(a.rawActive??a.net),0);
  const adjustedActive=activities.reduce((total,a)=>total+finite(a.adjustedActive??a.net),0);
  const exerciseBurned=state.settings.burnDisplay==='raw'?rawActive:adjustedActive;
  const bmr=getBmrKcal();
  const target=Math.max(0,finite(state.targets.calories));
  const remaining=Math.max(0,target-consumed);
  const intakeOver=Math.max(0,consumed-target);
  const balance=state.settings.balanceMode==='tdee'?consumed-(bmr+adjustedActive):consumed-target;
  const balanceText=state.settings.balanceMode==='tdee'
    ? `${Math.abs(Math.round(balance))} kcal ${balance>0?'surplus':'deficit'} vs. TDEE`
    : `${balance>0?'+':''}${Math.round(balance)} kcal ${balance>0?'over':'under'} target`;
  const macros=[
    ['Protein','protein','g',state.targets.protein,'#38bdf8'],
    ['Carbs','carbs','g',state.targets.carbs,'#f59e0b'],
    ['Fat','fat','g',state.targets.fat,'#f43f5e'],
    ['Fiber','fiber','g',state.targets.fiber,'#14b8a6'],
    ['Sugar','sugar','g',state.targets.sugar,'#fb7185'],
    ['Sodium','sodium','mg',state.targets.sodium,'#a78bfa'],
    ['Potassium','potassium','mg',state.targets.potassium,'#22c55e'],
    ['Calcium','calcium','mg',state.targets.calcium,'#38bdf8'],
    ['Iron','iron','mg',state.targets.iron,'#ef4444'],
    ['Vitamin C','vitaminC','mg',state.targets.vitaminC,'#eab308']
  ];
  const nutrientHtml=macros.map(([name,key,unit,targetV,color])=>{
    const value=foods.reduce((total,item)=>total+Math.round(finite(item[key])),0),goal=finite(targetV);
    const pct=goal>0?clamp(value/goal*100,0,100):0;
    const over=goal>0&&value>goal;
    return `<div class="nutrient-row${over?' nutrient-over':''}"><strong>${name}</strong><div class="progress"><div class="progress-fill" style="width:${pct}%;background:${over?'var(--danger)':color}"></div></div><span class="numbers">${Math.round(value)} / ${Math.round(goal)} ${unit}${over?` · ${Math.round(value-goal)} over`:''}</span></div>`;
  }).join('');

  const meals=['Breakfast','Lunch','Dinner','Snacks'];
  const mealHtml=meals.map(meal=>{
    const items=foods.filter(f=>f.meal===meal);
    const kcal=items.reduce((total,item)=>total+Math.round(finite(item.kcal)),0), protein=items.reduce((total,item)=>total+Math.round(finite(item.protein)),0);
    const rows=items.map(f=>`<div class="food-row" data-food-row="${escapeHtml(f.id)}">${iconMarkup(f.name)}<span class="food-info"><strong>${escapeHtml(f.name)} ${f.locked?'<span class="badge medium">Locked</span>':''}</strong><span>${round1(f.quantity??f.grams??100)} ${escapeHtml(f.unit||'g')} · <span class="badge source-badge">${escapeHtml(f.source||'AI Est.')}</span></span><span class="food-inline-controls"><button type="button" data-qty-step="-1" data-food-id="${escapeHtml(f.id)}" aria-label="Reduce quantity" ${f.locked?'disabled':''}>−</button><input type="number" min="0" step="1" value="${round1(f.quantity??f.grams??100)}" data-food-qty="${escapeHtml(f.id)}" aria-label="Food quantity" ${f.locked?'disabled':''}><select data-food-unit="${escapeHtml(f.id)}" aria-label="Food unit" ${f.locked?'disabled':''}>${FOOD_UNITS.map(u=>`<option ${u===(f.unit||'g')?'selected':''}>${escapeHtml(u)}</option>`).join('')}</select><button type="button" data-qty-step="1" data-food-id="${escapeHtml(f.id)}" aria-label="Increase quantity" ${f.locked?'disabled':''}>+</button><button type="button" data-lock-food="${escapeHtml(f.id)}">${f.locked?'Unlock':'Lock'}</button><button type="button" data-edit-food="${escapeHtml(f.id)}" aria-label="Edit food">Edit</button></span></span><span class="food-kcal"><strong>${Math.round(finite(f.kcal))} kcal</strong><span>P ${Math.round(finite(f.protein))} / C ${Math.round(finite(f.carbs))} / F ${Math.round(finite(f.fat))}</span></span></div>`).join('');
    return `<div class="meal"><button class="meal-head" data-meal="${meal}"><strong>${meal}</strong><span class="meal-subtotal">${Math.round(kcal)} kcal · ${Math.round(protein)}g P</span><span class="meal-add" data-add-meal="${meal}">+</span></button><div class="meal-body">${rows||'<div class="muted small" style="padding:12px">No entries</div>'}</div></div>`;
  }).join('');

  document.getElementById('diaryView').innerHTML=`
    <div class="card">
      <div class="energy-card energy-card-five">
        ${ringStat(target,target,'#10b981','Target')}
        ${ringStat(consumed,target,'#38bdf8','Eaten')}
        ${ringStat(exerciseBurned,Math.max(target,1),'#fb923c','Burned')}
        ${ringStat(remaining,target,remaining===0&&consumed>=target?'#ef4444':'#10b981',remaining===0&&consumed>=target?'0 left':`${Math.round(remaining)} left`)}
        <button id="balanceToggle" class="ring-stat balance-ring" type="button" aria-label="Toggle balance basis">
          ${ringSvg(Math.abs(balance),Math.max(target,1),balance>0?'#ef4444':'#38bdf8')}
          <strong>${Math.round(Math.abs(balance))}</strong><span>${state.settings.balanceMode==='tdee'?'vs TDEE':'vs Target'}</span>
        </button>
      </div>
      <div class="burn-breakdown small muted">Active ${Math.round(rawActive)} raw / ${Math.round(adjustedActive)} adjusted kcal · BMR ${Math.round(bmr)} kcal · Circle: ${state.settings.burnDisplay==='raw'?'Raw':'Adj.'} MET <button id="burnModeToggle" class="text-button" type="button">Switch</button></div>
      <div class="balance-caption ${balance>0?'remaining-over':''}">${escapeHtml(balanceText)} · tap circle to change basis</div>
      <div class="small muted" style="text-align:center;margin-top:4px">${intakeOver?`${Math.round(intakeOver)} kcal over target`:`${Math.round(remaining)} kcal left`}</div>
    </div>
    <div class="card"><div class="card-title"><h2>Macros & nutrients</h2></div><div class="nutrient-grid">${nutrientHtml}</div></div>
    ${mealHtml}`;
  bindDiaryEvents();
}
function ringStat(value,target,color,label){
  return `<div class="ring-stat">${ringSvg(value,target,color)}<strong>${Math.round(value)}</strong><span>${label}</span></div>`;
}
function getBmrKcal(){
  const profile=state.profile||{};
  const targetAliases=state.targets||{};
  const manualCandidates=[profile.manualBmr,profile.bmr,profile.pmi,profile.PMI,targetAliases.manualBmr,targetAliases.pmi];
  for(const candidate of manualCandidates){
    const manual=Number(candidate);
    if(candidate!==''&&candidate!=null&&Number.isFinite(manual)&&manual>0)return manual;
  }
  const sex=String(profile.sex||profile.gender||'').trim().toLowerCase();
  const age=finite(profile.age),height=finite(profile.heightCm||profile.height),weight=finite(targetAliases.weight);
  if((sex!=='male'&&sex!=='female')||age<=0||height<=0||weight<=0)return 0;
  return 10*weight+6.25*height-5*age+(sex==='male'?5:-161);
}
function bindDiaryEvents(){
  document.querySelectorAll('[data-edit-food]').forEach(b=>b.addEventListener('click',()=>openEditFood(b.dataset.editFood)));
  document.querySelectorAll('[data-food-qty]').forEach(input=>input.onchange=()=>updateFoodQuantity(input.dataset.foodQty,Number(input.value),input.closest('.food-info').querySelector('[data-food-unit]').value));
  document.querySelectorAll('[data-food-unit]').forEach(select=>select.onchange=()=>{const input=select.closest('.food-info').querySelector('[data-food-qty]');updateFoodQuantity(select.dataset.foodUnit,Number(input.value),select.value);});
  document.querySelectorAll('[data-qty-step]').forEach(button=>button.onclick=()=>{const id=button.dataset.foodId,row=button.closest('.food-info'),input=row.querySelector('[data-food-qty]'),unit=row.querySelector('[data-food-unit]').value;updateFoodQuantity(id,Math.max(0,Number(input.value)+Number(button.dataset.qtyStep)),unit);});
  document.querySelectorAll('[data-lock-food]').forEach(button=>button.onclick=()=>toggleFoodLock(button.dataset.lockFood));
  document.getElementById('balanceToggle').onclick=()=>{state.settings.balanceMode=state.settings.balanceMode==='tdee'?'target':'tdee';save();renderDiary();};
  document.getElementById('burnModeToggle').onclick=()=>{state.settings.burnDisplay=state.settings.burnDisplay==='raw'?'adjusted':'raw';save();renderDiary();};
  document.querySelectorAll('[data-meal]').forEach(b=>{
    b.addEventListener('click',e=>{
      if(e.target.dataset.addMeal){ openFoodModal(e.target.dataset.addMeal); return; }
      b.closest('.meal').classList.toggle('collapsed');
    });
  });
  document.querySelectorAll('[data-add-meal]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();openFoodModal(b.dataset.addMeal);}));
}

function renderTrain(){
  const activities=state.activities[state.selectedDate]||[];
  const rows=activities.map(a=>{
    const kcal=state.settings.burnDisplay==='raw'?finite(a.rawActive??a.net):finite(a.adjustedActive??a.net);
    const colors={Run:'#22c55e',Weights:'#6366f1',BJJ:'#a855f7',Walk:'#14b8a6',Cycling:'#38bdf8',Cardio:'#f59e0b',Garden:'#84cc16'};
    const codes={Run:'RUN',Weights:'GYM',BJJ:'BJJ',Walk:'WLK',Cycling:'CYC',Cardio:'CRD',Garden:'GRD'};
    const category=a.category||'Cardio',first=codes[category]||'ACT';
    const factor=finite(a.restFactor)||1;
    return `<div class="activity-row"><div class="category-dot" style="background:${colors[category]||'#94a3b8'}">${first}</div><div><strong>${escapeHtml(a.title)}</strong><div class="small muted">${finite(a.durationMinutes)} min · ${a.distanceKm?`${round1(a.distanceKm)} km · `:''}${escapeHtml(a.metCode||'')} · ${finite(a.met)} MET · ${factor<1?`Adj. ×${round1(factor)}`:'Adj.'}</div></div><div><strong>${Math.round(kcal)} kcal ${state.settings.burnDisplay==='raw'?'raw':'adjusted'}</strong><div class="activity-actions"><button data-edit-act="${escapeHtml(a.id)}" aria-label="Edit">✎</button><button data-del-act="${escapeHtml(a.id)}" aria-label="Delete">×</button></div></div></div>`;
  }).join('');
  document.getElementById('trainView').innerHTML=`
    <div class="card"><div class="card-title"><h2>Smart Activity Log</h2></div>
      <div class="form"><label class="field">Describe activity<textarea id="activityText" placeholder="ran 5km in 25 min"></textarea></label>
      <button id="analyzeActivity" class="primary">Preview burn</button><div id="activityPreview"></div></div>
    </div>
    <div class="card"><div class="card-title"><h2>Activity · ${escapeHtml(state.selectedDate===todayKey()?'Today':state.selectedDate)}</h2></div><div class="burn-breakdown small muted">Active ${Math.round(activities.reduce((total,a)=>total+finite(a.rawActive??a.net),0))} raw / ${Math.round(activities.reduce((total,a)=>total+finite(a.adjustedActive??a.net),0))} adjusted kcal · BMR ${Math.round(getBmrKcal())} kcal (separate)</div>${rows||'<div class="muted small">No logged workouts</div>'}</div>
    <div class="card"><div class="card-title"><h2>Quick Weights Session</h2></div>
      <div class="form"><label class="field">Exercise<input id="weightExercise" placeholder="Bench press"></label><div id="weightSets"></div><button id="addWeightSet" class="secondary">+ Add set</button><button id="saveWeightSession" class="primary">Save session</button></div>
    </div>`;
  document.getElementById('analyzeActivity').addEventListener('click',()=>{
    const raw=document.getElementById('activityText').value.trim();
    if(!raw)return;
    analyzeActivity(raw).then(result=>renderActivityPreview(result));
  });
  document.querySelectorAll('[data-del-act]').forEach(b=>b.addEventListener('click',()=>{state.activities[state.selectedDate]=state.activities[state.selectedDate].filter(a=>a.id!==b.dataset.delAct);save();renderTrain();}));
  document.querySelectorAll('[data-edit-act]').forEach(b=>b.addEventListener('click',()=>{const a=state.activities[state.selectedDate].find(x=>x.id===b.dataset.editAct);document.getElementById('activityText').value=a.raw||a.title;analyzeActivity(a.raw||a.title).then(renderActivityPreview);}));
  setupWeightSets();
}

async function analyzeActivity(raw){
  const fallback=parseActivityFallback(raw);
  if(!state.apiKey)return fallback;
  try{
    const prompt=`Classify this activity and return ONLY JSON: title, category (Run|Weights|BJJ|Walk|Cycling|Garden|Cardio), durationMinutes, distanceKm nullable, paceDescription, metCode, metValue, reasoning. Gardening, digging, excavation or yard work must be Garden; never infer driving unless explicitly stated. Text: ${raw}`;
    const data=await geminiGenerate(prompt,{responseMimeType:'application/json'});
    const obj=extractJson(data);
    const allowed=['Run','Weights','BJJ','Walk','Cycling','Garden','Cardio'];
    const category=fallback.category!=='Cardio'?fallback.category:(allowed.includes(obj.category)?obj.category:'Cardio');
    const met=fallback.category===category?fallback.met:({Run:8,Weights:5,BJJ:8,Walk:3.8,Cycling:6.5,Garden:4.5,Cardio:5}[category]||5);
    const result={
      title:fallback.category!=='Cardio'?fallback.title:(obj.title||fallback.title),
      category,
      durationMinutes:fallback.durationMinutes,
      distanceKm:fallback.distanceKm,
      metCode:fallback.category===category?fallback.metCode:`${category} default`,
      met,
      reasoning:fallback.reasoning,
      raw
    };
    return calculateActivity(result);
  }catch(e){fallback.error=e.message||'';return fallback;}
}

function parseActivityFallback(raw){
  const text=raw.toLowerCase();
  const weight=Number(state.targets.weight)||91;
  const durationMatch=text.match(/(\d+(?:\.\d+)?)\s*(min(?:ute)?s?|hr|hours?|h)\b/);
  let duration=durationMatch?Number(durationMatch[1])*(/^(hr|h|hour)/.test(durationMatch[2])?60:1):0;
  const distanceMatch=text.match(/(\d+(?:\.\d+)?)\s*(km|kilometers?|mi|mile|miles)\b/);
  let distance=distanceMatch?Number(distanceMatch[1]):null;
  if(distanceMatch&&/^mi/.test(distanceMatch[2]))distance=distance*1.609344;
  let category='Cardio', title=raw.trim(), met=5, metCode='Cardio', reasoning='Offline sensible default.';
  if(/\b(ran|run|running|jog|jogging)\b/.test(text)){
    category='Run'; title=distance?'Ran '+round1(distance)+'km':'Run';
    if(distance&&!duration){duration=Math.round(distance*5);}
    if(distance&&duration){
      const mph=(distance*.621371)/(duration/60);
      const table=[[4.3,'12028',6.5],[5.0,'12029',7.8],[5.5,'12030',8.5],[6.0,'12045',9],[6.5,'12050',9.3],[7.0,'12060',10.5],[7.4,'12070',11],[7.9,'12080',11.8],[8.4,'12090',12],[8.9,'12100',12.5],[Infinity,'12110',13]];
      let match=table.find(r=>mph<r[0]);
      if(!match){match=table[table.length-1];}
      metCode=match[1];met=match[2];
      if(mph>=4.3&&mph<5) {metCode='12029';met=7.8;}
    }else if(/\bjog/.test(text)&&!distance&&duration){metCode='12020';met=7.5;}
    else if(/\brun/.test(text)&&duration&&!distance){metCode='12145';met=10.5;}
    reasoning='2024 Adult Compendium running MET mapping.';
  }else if(/\b(bjj|jiu-?jitsu|jujitsu|grappling|judo|mma|muay thai|kickboxing)\b/.test(text)){
    category='BJJ';metCode='15430';met=10.3;title='BJJ / Grappling';
    if(/\b(drill|drilling|novice|slow)\b/.test(text)){metCode='BJJ Drill';met=5.3;}
    reasoning='Rolling/sparring default; drilling uses lower intensity.';
  }else if(/\b(weights|gym|lift|resistance|bench|squat|deadlift)\b/.test(text)){
    category='Weights';metCode='02050';met=6;title='Weights';
    if(/\b(squat|deadlift)\b/.test(text)&&/\b(slow|explosive)\b/.test(text)){met=5;metCode='Resistance 5.0';}
    else if(/\b(multiple|light)\b/.test(text)){metCode='02054';met=3.5;}
    reasoning='2024 Adult Compendium resistance training.';
  }else if(/\b(garden|gardening|digging|excavat|yard work|landscap)\w*\b/.test(text)){category='Garden';metCode='GRD';met=5.5;title='Gardening / Yard Work';reasoning='Moderate garden work; adjusted for pauses and task changes.';}
  else if(/\bwalk|hike\b/.test(text)){category='Walk';metCode='17190';met=3.8;title='Walk / Hike';reasoning='Moderate walking default.';}
  else if(/\b(cycle|bike|cycling)\b/.test(text)){category='Cycling';metCode='01010';met=7.5;title='Cycling';reasoning='Moderate cycling default.';}
  else if(/\bswim|swimming\b/.test(text)){category='Cardio';metCode='18300';met=6.0;title='Swimming';reasoning='Moderate swimming default.';}
  if(!duration)duration=30;
  return calculateActivity({title,category,durationMinutes:duration,distanceKm:distance,metCode,met,reasoning,raw});
}
function calculateActivity(a){
  const weight=clamp(finite(state.targets.weight)||91,1,500);
  const duration=clamp(finite(a.durationMinutes),0,1440),hours=duration/60,category=a.category;
  a.met=clamp(finite(a.met),1,20);
  const baseFactor={BJJ:.55,Garden:.62,Weights:.62,Run:.88,Walk:.9,Cycling:.85,Cardio:.8}[category]||.8;
  const durationFactor=duration>120?.75:duration>90?.85:duration>60?.92:1;
  a.restFactor=round1(baseFactor*durationFactor);
  a.gross=Math.round(a.met*weight*hours);
  a.rawActive=Math.round(Math.max(0,a.met-1)*weight*hours);
  a.adjustedMet=round1(Math.max(1,a.met*a.restFactor));
  a.adjustedActive=Math.round(Math.max(0,a.adjustedMet-1)*weight*hours);
  a.net=a.adjustedActive;
  a.id=a.id||('act-'+Date.now());
  return a;
}
function renderActivityPreview(a){
  document.getElementById('activityPreview').innerHTML=`<div class="preview-card" style="margin-top:8px"><div class="card-title"><strong>${escapeHtml(a.title)}</strong><span class="badge">${escapeHtml(a.category)}</span></div><div class="small muted">${finite(a.durationMinutes)} min · ${a.distanceKm?`${round1(a.distanceKm)} km · `:''}${escapeHtml(a.metCode)} · ${finite(a.met)} raw MET / ${finite(a.adjustedMet)} adjusted</div><div style="margin-top:8px"><strong>${Math.round(finite(a.adjustedActive))} kcal adjusted active</strong> · ${Math.round(finite(a.rawActive))} raw active</div><div class="small muted" style="margin-top:5px">BMR (${Math.round(getBmrKcal())} kcal/day) is shown separately and is not included in active burn. ${escapeHtml(a.reasoning||'')}</div>${a.error?`<div class="alert" style="margin-top:8px">${escapeHtml(a.error)}</div><button id="retryActivity" class="secondary" type="button">Retry analysis</button>`:''}<button id="saveActivity" class="primary" style="width:100%;margin-top:10px">Save activity</button></div>`;
  document.getElementById('retryActivity')?.addEventListener('click',()=>analyzeActivity(a.raw||a.title).then(renderActivityPreview));
  document.getElementById('saveActivity').onclick=()=>{state.activities[state.selectedDate]=state.activities[state.selectedDate]||[];state.activities[state.selectedDate].push(a);save();renderTrain();renderDiary();toast('Activity saved');};
}

function setupWeightSets(){
  const box=document.getElementById('weightSets');
  if(!box)return;
  for(let i=1;i<=3;i++)box.insertAdjacentHTML('beforeend',weightSetHtml(i));
  document.getElementById('addWeightSet').onclick=()=>{const n=box.querySelectorAll('.workout-set').length+1;box.insertAdjacentHTML('beforeend',weightSetHtml(n));};
  document.getElementById('saveWeightSession').onclick=()=>{const exercise=document.getElementById('weightExercise').value.trim();if(!exercise)return toast('Enter an exercise name');const sets=[...box.querySelectorAll('.workout-set')].map((el,i)=>{const inputs=el.querySelectorAll('input');return{set:i+1,reps:Number(inputs[0].value)||0,kg:Number(inputs[1].value)||0};}).filter(s=>s.reps||s.kg);state.weightSessions=state.weightSessions||{};state.weightSessions[state.selectedDate]=state.weightSessions[state.selectedDate]||[];state.weightSessions[state.selectedDate].push({exercise,sets,date:state.selectedDate});save();toast('Weights session saved');};
}
function weightSetHtml(n){
  return `<div class="workout-set"><strong>${n}</strong><input type="number" placeholder="reps" aria-label="Reps"><input type="number" step="0.5" placeholder="kg" aria-label="Weight"><input type="hidden"><button class="icon-button" aria-label="Remove">×</button><div class="previous-set">Previous: —</div></div>`;
}

function renderTrends(){
  document.getElementById('trendsView').innerHTML=`
    <div class="card"><div class="card-title"><h2>Weight logger</h2></div><div class="split"><label class="field">Date<input id="weightDate" type="date" value="${state.selectedDate}"></label><label class="field">Weight (kg)<input id="weightKg" type="number" step="0.1" placeholder="90.8"></label></div><button id="saveWeight" class="primary" style="width:100%;margin-top:8px">Save weight</button></div>
    <div class="card"><div class="card-title"><h2>Weight trend</h2></div>${weightChartSvg()}</div>
    <div class="card"><div class="card-title"><h2>7-day calories</h2></div>${calorieChartSvg()}</div>
    <div class="card"><div class="stat-grid">${trendStats()}</div></div>`;
  document.getElementById('saveWeight').onclick=()=>{
    const kg=Number(document.getElementById('weightKg').value),date=document.getElementById('weightDate').value;
    if(!kg||!date)return toast('Enter weight and date');
    state.weights=state.weights||[];
    const existing=state.weights.find(w=>w.date===date);
    if(existing)existing.kg=kg;else state.weights.push({date,kg});
    save();renderTrends();toast('Weight saved');
  };
}
function weightChartSvg(){
  const points=(state.weights||[]).filter(point=>point.kg!=null&&point.kg!==''&&Number.isFinite(Number(point.kg))&&/^\d{4}-\d{2}-\d{2}$/.test(point.date||'')).slice().sort((a,b)=>a.date.localeCompare(b.date));
  if(!points.length)return'<div class="muted small">No weight entries</div>';
  const w=430,h=220,p=28, xs=points.map((_,i)=>p+i*(w-p*2)/Math.max(1,points.length-1));
  const vals=points.map(p=>finite(p.kg)),goal=finite(state.targets.goalWeight),min=Math.min(...vals,goal)-1,max=Math.max(...vals,goal)+1;
  const y=v=>h-p-(v-min)/(max-min)*(h-p*2);
  const dots=points.map((v,i)=>`<circle cx="${xs[i]}" cy="${y(v.kg)}" r="4" fill="#10b981"/>`).join('');
  const ma=points.map((v,i)=>{
    const start=Math.max(0,i-6), slice=points.slice(start,i+1);
    return slice.reduce((t,x)=>t+finite(x.kg),0)/slice.length;
  });
  const line=ma.map((v,i)=>`${i?'L':'M'}${xs[i]} ${y(v)}`).join(' ');
  const goalY=y(goal);
  return `<svg class="weight-chart" viewBox="0 0 ${w} ${h}" aria-label="Weight trend"><line x1="${p}" y1="${goalY}" x2="${w-p}" y2="${goalY}" stroke="#f59e0b" stroke-dasharray="5 5"/><path d="${line}" fill="none" stroke="#38bdf8" stroke-width="3"/>${dots}<text x="${p}" y="${h-8}" fill="#94a3b8" font-size="10">${escapeHtml(points[0].date.slice(5))}</text><text x="${w-p-36}" y="${h-8}" fill="#94a3b8" font-size="10">${escapeHtml(points[points.length-1].date.slice(5))}</text></svg>`;
}
function calorieChartSvg(){
  const target=Math.max(1,finite(state.targets.calories)||2000), values=[];
  for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const date=dateKey(d),foods=state.days[date]||[];values.push({date,kcal:sumDisplayedFoods(foods)});}
  const w=430,h=220,p=28,bw=36,max=Math.max(1,target,...values.map(v=>v.kcal))*1.15;
  const bars=values.map((v,i)=>{
    const x=p+i*(w-p*2)/7+18,y=h-p-v.kcal/max*(h-p*2),bh=v.kcal/max*(h-p*2);
    const overLabel=v.kcal>target?`<text x="${x+bw/2}" y="${Math.max(12,y-5)}" fill="#fda4af" font-size="9" text-anchor="middle">+${Math.round(v.kcal-target)}</text>`:'';
    return `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="5" fill="${v.kcal>target?'#f43f5e':'#10b981'}"/>${overLabel}<text x="${x+bw/2}" y="${h-8}" fill="#94a3b8" font-size="9" text-anchor="middle">${escapeHtml(v.date.slice(8))}</text>`;
  }).join('');
  const targetY=h-p-target/max*(h-p*2);
  return `<svg class="calorie-chart" viewBox="0 0 ${w} ${h}" aria-label="Calories chart; red bars and labels show calories over the daily target"><line x1="${p}" y1="${targetY}" x2="${w-p}" y2="${targetY}" stroke="#f59e0b" stroke-dasharray="5 5"/>${bars}</svg>`;
}
function trendStats(){
  const weights=(state.weights||[]).filter(point=>point.kg!=null&&point.kg!==''&&Number.isFinite(Number(point.kg))&&/^\d{4}-\d{2}-\d{2}$/.test(point.date||'')).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const current=weights.length?finite(weights[weights.length-1].kg):finite(state.targets.weight);
  const recent=weights.slice(-7),avg=recent.length?recent.reduce((t,w)=>t+finite(w.kg),0)/recent.length:current;
  let hit=0;for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const date=dateKey(d),kcal=sumDisplayedFoods(state.days[date]||[]);if(kcal>0&&Math.abs(kcal-finite(state.targets.calories))<=250)hit++;}
  let workoutCount=0;for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);workoutCount+=(state.activities[dateKey(d)]||[]).length;}
  return `<div class="stat"><strong>${round1(finite(current))} kg</strong><span>Current weight</span></div><div class="stat"><strong>${round1(finite(state.targets.goalWeight))} kg</strong><span>Goal weight</span></div><div class="stat"><strong>${round1(finite(avg))} kg</strong><span>7-day average</span></div><div class="stat"><strong>${hit}/7</strong><span>Calories hit</span></div><div class="stat"><strong>${workoutCount}</strong><span>Workouts this week</span></div>`;
}

function renderSettings(){
  const key=state.apiKey||'', model=state.settings.model||'gemini-3.8-flash';
  document.getElementById('settingsView').innerHTML=`
    <div class="card settings-section"><h3>Install CutTrack (PWA)</h3><button id="settingsInstall" class="primary" style="width:100%">Install app</button><div class="small muted" style="margin-top:8px">Android Chrome: tap ⋮ → Install app (or Add to Home screen). iPhone/iPad Safari: tap Share → Add to Home Screen.</div></div>
    <div class="card settings-section"><h3>AI Brain (BYO Gemini API Key)</h3><div class="form">
      <label class="field">Gemini API key<div style="display:grid;grid-template-columns:1fr 56px;gap:6px"><input id="apiKey" type="password" value="${escapeHtml(key)}" autocomplete="off"><button id="toggleKey" class="secondary" type="button">Show</button></div></label>
      <label class="field">Model<select id="modelSelect"><option ${model==='gemini-3.8-flash'?'selected':''}>gemini-3.8-flash</option><option ${model==='gemini-3.5-flash-lite'?'selected':''}>gemini-3.5-flash-lite</option><option ${model==='gemini-3-flash-preview'?'selected':''}>gemini-3-flash-preview</option></select></label>
      <label class="field">Custom model override<input id="customModel" value="${escapeHtml(state.settings.customModel||'')}"></label>
      <button id="testKey" class="secondary">Test Key</button><div id="keyTest"></div>
      <div class="small muted">1. Open Google AI Studio. 2. Create a free API key. 3. Paste it above. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" style="color:#10b981">Get your free Gemini API key</a>. Newly created keys can take up to 1 minute to activate.</div>
    </div></div>
    <div class="card settings-section"><h3>Profile & Daily Targets</h3><div class="form">${targetFields()}</div>
      <div class="small muted">Daily calorie target stays fixed. Active exercise burn is adjusted for resting overlap and session intensity; switch between raw and adjusted values in Diary.</div>
      ${bmrProfileControlsMarkup}
    </div>
    <div class="card settings-section"><h3>Display & Compliance</h3><label class="toggle-row"><span>Icon Style</span><select id="iconStyle"><option value="emoji" ${state.settings.iconStyle==='emoji'?'selected':''}>AI Emoji Badge</option><option value="svg" ${state.settings.iconStyle==='svg'?'selected':''}>AI Custom SVG</option></select></label><label class="toggle-row"><span>TAG-Safe / Text-Only Mode</span><input id="textOnly" type="checkbox" ${state.settings.textOnly?'checked':''}></label></div>
    <div class="card settings-section"><h3>Icon Vault</h3><div class="vault-grid">${vaultHtml()}</div><div class="action-row" style="margin-top:12px"><button id="backfillIcons" class="secondary">Backfill Missing Icons</button><button id="clearIconCache" class="danger">Clear Icon Cache</button></div><div id="iconBackfillResult"></div></div>
    <div class="card settings-section"><h3>Data & Backup</h3><div class="form"><label class="toggle-row"><span>Include API key in export</span><input id="includeApiKey" type="checkbox"></label><button id="exportBackup" class="secondary">Export Full JSON Backup</button><input id="importBackup" type="file" accept="application/json" hidden><button id="importBackupBtn" class="secondary">Import JSON Backup</button><button id="exportCsv" class="secondary">Export Diary CSV</button><button id="clearSample" class="danger">Clear Sample Data</button><button id="resetAll" class="danger">Reset All Data</button></div></div>`;
  bindSettingsEvents();
  document.getElementById('profileSex').value=state.profile.sex||'';
  document.getElementById('profileAge').value=state.profile.age??'';
  document.getElementById('profileHeightCm').value=state.profile.heightCm??'';
  document.getElementById('manualBmr').value=state.profile.manualBmr??'';
}
function targetFields(){
  const fields=[['weight','Body weight','kg'],['goalWeight','Goal weight','kg'],['calories','Calories','kcal'],['protein','Protein','g'],['carbs','Carbs','g'],['fat','Fat','g'],['fiber','Fiber','g'],['sugar','Sugar','g'],['sodium','Sodium','mg'],['potassium','Potassium','mg'],['calcium','Calcium','mg'],['iron','Iron','mg'],['vitaminC','Vitamin C','mg']];
  return `<div class="split">${fields.map(([key,label,unit])=>`<label class="field">${label}<input data-target="${key}" type="number" step="0.1" value="${escapeHtml(state.targets[key])}" aria-label="${unit}"></label>`).join('')}</div>`;
}
function vaultHtml(){
  return Object.values(state.iconHistory||{}).map(i=>`<div class="vault-item">${iconMarkup(i.key,i.emoji)}<span class="vault-count">×${i.useCount||1}</span></div>`).join('')||'<div class="muted small">No cached icons</div>';
}
function bindSettingsEvents(){
  document.getElementById('toggleKey').onclick=()=>{const el=document.getElementById('apiKey');el.type=el.type==='password'?'text':'password';};
  document.getElementById('apiKey').onchange=e=>{state.apiKey=e.target.value.trim();save();};
  document.getElementById('modelSelect').onchange=e=>{state.settings.model=e.target.value;save();};
  document.getElementById('customModel').onchange=e=>{state.settings.customModel=e.target.value.trim();save();};
  document.getElementById('testKey').onclick=testKey;
  document.querySelectorAll('[data-target]').forEach(el=>el.onchange=()=>{state.targets[el.dataset.target]=Number(el.value)||0;save();renderDiary();});
  [['profileSex','sex'],['profileAge','age'],['profileHeightCm','heightCm'],['manualBmr','manualBmr']].forEach(([id,key])=>{
    const el=document.getElementById(id);
    el.onchange=()=>{state.profile[key]=el.value===''?'':(el.type==='number'?Number(el.value):el.value);save();renderDiary();};
  });
  document.getElementById('iconStyle').onchange=e=>{state.settings.iconStyle=e.target.value;save();renderDiary();renderSettings();};
  document.getElementById('textOnly').onchange=e=>{state.settings.textOnly=e.target.checked;save();renderDiary();renderSettings();};
  document.getElementById('clearIconCache').onclick=()=>{if(confirm('Clear all cached icons?')){state.iconHistory={};save();renderSettings();toast('Icon cache cleared');}};
  document.getElementById('backfillIcons').onclick=backfillIcons;
  document.getElementById('settingsInstall').onclick=()=>installApp();
  document.getElementById('exportBackup').onclick=exportBackup;
  document.getElementById('importBackupBtn').onclick=()=>document.getElementById('importBackup').click();
  document.getElementById('importBackup').onchange=e=>importBackup(e.target.files[0]);
  document.getElementById('exportCsv').onclick=exportCsv;
  document.getElementById('clearSample').onclick=()=>{if(!confirm('Clear sample food and workout entries?'))return;state.sampleData=false;const date=state.selectedDate;if(state.days[date])state.days[date]=state.days[date].filter(f=>!String(f.id).startsWith('seed'));if(state.activities[date])state.activities[date]=state.activities[date].filter(a=>!String(a.id).startsWith('act'));save();renderDiary();renderTrain();toast('Sample data cleared');};
  document.getElementById('resetAll').onclick=()=>{if(confirm('Reset every CutTrack setting and log?')){localStorage.removeItem(STORAGE_KEY);state=initialState();state.sampleData=false;state.days={};state.activities={};state.weights=[];state.library={};state.iconHistory={};save();location.reload();}};
}

let deferredPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;document.getElementById('installBanner').hidden=false;});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;document.getElementById('installBanner').hidden=true;toast('CutTrack installed');});
function installApp(){
  if(!deferredPrompt){toast('Use your browser menu to install CutTrack');return;}
  deferredPrompt.prompt();deferredPrompt.userChoice.finally(()=>{deferredPrompt=null;document.getElementById('installBanner').hidden=true;});
}

function openFoodModal(meal='Breakfast'){
  stopBarcodeScanner();
  labelPhotos={front:null,back:null};quickFoodPhoto=null;pendingBarcode='';
  state.modalMeal=meal;
  document.getElementById('modalBackdrop').hidden=false;
  document.getElementById('modalTitle').textContent='Add Food';
  switchFoodTab('search');
}
function switchFoodTab(tab){
  stopBarcodeScanner();
  document.querySelectorAll('[data-food-tab]').forEach(b=>b.classList.toggle('active',b.dataset.foodTab===tab));
  const box=document.getElementById('foodModalContent');
  if(tab==='search')box.innerHTML=`<div class="form"><label class="field">Search local foods and My Saved Foods<input id="foodSearch" type="search" placeholder="e.g. banana, whey protein"></label><div id="foodSearchResults">${renderFoodSearch('')}</div><div id="foodDraft"></div></div>`;
  if(tab==='saved')box.innerHTML=renderSavedFoods();
  if(tab==='label')box.innerHTML=`<div class="form"><strong>Nutrition label scan</strong><div class="small muted">Add at least one photo. Nutrition Label (recommended); front or packaging is optional.</div>${labelPhotoSlot('back','Nutrition Label (recommended)')}${labelPhotoSlot('front','Front / Packaging (optional)')}<div id="labelScanResult"></div><button id="analyzeLabel" class="primary">Read nutrition label</button><div id="labelFoodDraft"></div></div>`;
  if(tab==='barcode')box.innerHTML=`<div class="form"><label class="field">EAN / UPC barcode<input id="barcodeInput" inputmode="numeric" placeholder="012345678905"></label><div class="action-row"><button id="scanBarcode" class="secondary" type="button">Scan with camera</button><button id="lookupBarcode" class="primary" type="button">Look up barcode</button></div><div id="barcodeResult"></div></div>`;
  if(tab==='quick')box.innerHTML=`<div class="form"><label class="field">Describe your meal<textarea id="smartText" placeholder="A medium banana and a scoop of whey protein"></textarea></label><div class="action-row"><button id="quickPhotoChoose" class="secondary" type="button">Choose meal photo</button><button id="quickPhotoCamera" class="secondary" type="button">Take meal photo</button></div><input id="quickPhotoGallery" type="file" accept="image/*" hidden><input id="quickPhotoCameraInput" type="file" accept="image/*" capture="environment" hidden><div id="quickPhotoPreview" class="small muted"></div><button id="analyzeFood" class="primary">Parse into editable draft</button><div id="quickFoodDraft"></div></div>`;
  bindFoodTabEvents(tab);
}
function labelPhotoSlot(slot,title){
  return `<div class="preview-card"><strong>${title}</strong><div class="action-row" style="margin-top:8px"><button class="secondary" type="button" data-label-gallery="${slot}">Choose from photos</button><button class="secondary" type="button" data-label-camera="${slot}">Take photo</button></div><input id="label-${slot}-gallery" type="file" accept="image/*" hidden><input id="label-${slot}-camera" type="file" accept="image/*" capture="environment" hidden><div id="label-${slot}-preview" class="small muted"></div></div>`;
}
document.getElementById('closeModal').onclick=()=>{stopBarcodeScanner();document.getElementById('modalBackdrop').hidden=true;};
document.getElementById('modalBackdrop').addEventListener('click',event=>{if(event.target.id==='modalBackdrop'){stopBarcodeScanner();event.currentTarget.hidden=true;}});
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&!document.getElementById('modalBackdrop').hidden){stopBarcodeScanner();document.getElementById('modalBackdrop').hidden=true;}});
document.querySelectorAll('[data-food-tab]').forEach(b=>b.onclick=()=>switchFoodTab(b.dataset.foodTab));

function bindFoodTabEvents(tab){
  if(tab==='search'){
    document.getElementById('foodSearch').oninput=e=>{document.getElementById('foodSearchResults').innerHTML=renderFoodSearch(e.target.value);bindFoodSearchRows();};
    bindFoodSearchRows();
  }
  if(tab==='saved')bindSavedFoodRows();
  if(tab==='label'){
    ['front','back'].forEach(slot=>{
      const gallery=document.getElementById(`label-${slot}-gallery`),camera=document.getElementById(`label-${slot}-camera`);
      document.querySelector(`[data-label-gallery="${slot}"]`).onclick=()=>gallery.click();
      document.querySelector(`[data-label-camera="${slot}"]`).onclick=()=>camera.click();
      [gallery,camera].forEach(input=>input.onchange=()=>{if(input.files[0]){labelPhotos[slot]=input.files[0];document.getElementById(`label-${slot}-preview`).textContent=input.files[0].name;gallery.value='';camera.value='';}});
    });
    document.getElementById('analyzeLabel').onclick=analyzeNutritionLabel;
  }
  if(tab==='barcode'){
    document.getElementById('lookupBarcode').onclick=lookupBarcode;
    document.getElementById('scanBarcode').onclick=scanBarcode;
  }
  if(tab==='quick'){
    document.getElementById('quickPhotoChoose').onclick=()=>document.getElementById('quickPhotoGallery').click();
    document.getElementById('quickPhotoCamera').onclick=()=>document.getElementById('quickPhotoCameraInput').click();
    [document.getElementById('quickPhotoGallery'),document.getElementById('quickPhotoCameraInput')].forEach(input=>input.onchange=()=>{if(input.files[0]){quickFoodPhoto=input.files[0];document.getElementById('quickPhotoPreview').textContent=input.files[0].name;}});
    document.getElementById('analyzeFood').onclick=analyzeSmartFood;
  }
}

let labelPhotos={front:null,back:null},quickFoodPhoto=null,barcodeStream=null,barcodeScanFrame=0;
function savedFoodByName(name){
  const key=normalizeName(name);
  return Object.values(state.library).find(food=>normalizeName(food.name)===key||normalizeName(food.barcode||'')===key);
}
function asFoodDefinition(food,source){
  const rawPer100=food.per100||food.per100g||food.nutrientsPer100||foodReference(food);
  const per100=Object.fromEntries(NUTRIENTS.map(key=>[key,finite(rawPer100[key])]));
  return {name:food.name||food.canonicalName,canonicalName:food.canonicalName||food.name,per100,unitGrams:food.unitGrams||{},packWeightG:food.packWeightG||food.pack_weight_g,barcode:food.barcode||'',source:source||food.source||'Saved',key:food.key||normalizeName(food.name),confidence:food.confidence||'',aliases:food.aliases||[]};
}
function renderFoodSearch(query){
  const q=normalizeName(query),foods=[
    ...availableFoodDefinitions()
  ].filter(food=>!q||normalizeName(food.name).includes(q)||(food.aliases||[]).some(a=>normalizeName(a).includes(q)));
  if(!foods.length)return'<div class="muted small">No local match. Use Quick AI / Text to parse an item.</div>';
  return foods.map((food,index)=>`<button class="library-row food-search-row" type="button" data-food-pick="${index}"><span class="food-icon">${food.source==='DB'?'🍽':'⭐'}</span><span><strong>${escapeHtml(food.name)}</strong><span class="small muted">${food.source} · ${Math.round(finite(food.per100.kcal))} kcal / 100g</span></span><span class="meal-add">＋</span></button>`).join('');
}
function renderSavedFoods(){
  const foods=Object.entries(state.library);
  if(!foods.length)return'<div class="form"><h3>Saved Foods</h3><div class="muted small">Foods you save will appear here. Your food log and API settings are unchanged when you remove a saved food.</div></div>';
  return`<div class="form"><h3>Saved Foods</h3>${foods.map(([key,food])=>`<div class="preview-card saved-food-item"><div class="card-title"><strong>${escapeHtml(food.name)}</strong><span class="small muted">${Math.round(finite(food.per100?.kcal))} kcal / 100g</span></div><div class="action-row"><button type="button" class="secondary" data-saved-use="${escapeHtml(key)}">Use</button><button type="button" class="danger" data-saved-delete="${escapeHtml(key)}">Delete</button></div></div>`).join('')}<div id="savedFoodDraft"></div></div>`;
}
function bindSavedFoodRows(){
  document.querySelectorAll('[data-saved-use]').forEach(button=>button.onclick=()=>{
    const food=state.library[button.dataset.savedUse];
    if(!food)return;
    const definition=asFoodDefinition(food,'Saved'),unit=definition.packWeightG?'tin':definition.unitGrams?.item?'item (medium)':'g';
    renderFoodDraft([makeFoodItem(definition,unit==='g'?100:1,unit,'Saved')],document.getElementById('savedFoodDraft'));
  });
  document.querySelectorAll('[data-saved-delete]').forEach(button=>button.onclick=()=>{
    const key=button.dataset.savedDelete;
    if(!state.library[key])return;
    delete state.library[key];
    save();
    switchFoodTab('saved');
    toast('Saved food removed. Diary entries were kept.');
  });
}
function availableFoodDefinitions(){
  const saved=Object.values(state.library).map(food=>asFoodDefinition(food,'Saved'));
  const savedNames=new Set(saved.map(food=>normalizeName(food.name)));
  return [...CANONICAL_FOODS.filter(food=>!savedNames.has(normalizeName(food.name))).map(food=>asFoodDefinition(food,'DB')),...saved];
}
function bindFoodSearchRows(){
  const foods=availableFoodDefinitions().filter(food=>{const q=normalizeName(document.getElementById('foodSearch')?.value);return !q||normalizeName(food.name).includes(q)||(food.aliases||[]).some(a=>normalizeName(a).includes(q));});
  document.querySelectorAll('[data-food-pick]').forEach(button=>button.onclick=()=>{
    const food=foods[Number(button.dataset.foodPick)],unit=food.packWeightG?'tin':food.unitGrams?.item?'item (medium)':'g';
    const quantity=unit==='g'?100:1;
    renderFoodDraft([makeFoodItem(food,quantity,unit,food.source)],document.getElementById('foodDraft'));
  });
}
function makeFoodItem(food,quantity=100,unit='g',source){
  const ref=asFoodDefinition(food,source||food.source);
  const grams=unitGrams(ref,unit,quantity),values=nutrientValues(ref.per100,grams);
  return {id:`food-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,name:ref.name,canonicalName:ref.canonicalName,foodKey:ref.key,reference:ref,unitGrams:ref.unitGrams,packWeightG:ref.packWeightG,quantity:finite(quantity),unit,grams,...values,meal:state.modalMeal||'Breakfast',source:source||ref.source||'DB',locked:false,barcode:ref.barcode||''};
}
function renderFoodDraft(items,box){
  if(!box)return;
  box._draftItems=items;
  box.innerHTML=`<div class="preview-card food-draft"><strong>Review draft (${items.length})</strong>${items.map((item,index)=>`<div class="draft-food-row" data-draft-index="${index}"><div class="card-title"><strong>${escapeHtml(item.name)}</strong><span class="badge">${escapeHtml(item.source)}</span></div><div class="stepper"><button type="button" data-draft-step="-1">−</button><input type="number" min="0" step="1" value="${round1(item.quantity)}" data-draft-qty aria-label="Quantity of ${escapeHtml(item.name)}"><button type="button" data-draft-step="1">+</button></div><label class="field">Unit<select data-draft-unit>${FOOD_UNITS.map(unit=>`<option ${unit===item.unit?'selected':''}>${escapeHtml(unit)}</option>`).join('')}</select></label><div class="small muted">${Math.round(item.kcal)} kcal · P ${round1(item.protein)}g · C ${round1(item.carbs)}g · F ${round1(item.fat)}g · Fiber ${round1(item.fiber)}g · Sodium ${Math.round(item.sodium)}mg</div></div>`).join('')}<label class="field">Meal<select data-draft-meal>${['Breakfast','Lunch','Dinner','Snacks'].map(meal=>`<option ${meal===state.modalMeal?'selected':''}>${meal}</option>`).join('')}</select></label><div class="action-row"><button type="button" data-draft-save="library" class="secondary">Save to My Foods</button><button type="button" data-draft-save="log" class="primary">Log draft</button></div></div>`;
  box.querySelectorAll('.draft-food-row').forEach(row=>{
    const item=items[Number(row.dataset.draftIndex)];
    const update=()=>{
      const quantity=Math.max(0,finite(row.querySelector('[data-draft-qty]').value)),unit=row.querySelector('[data-draft-unit]').value;
      const grams=unitGrams(item.reference,unit,quantity);
      Object.assign(item,nutrientValues(item.reference.per100,grams),{quantity,unit,grams});
      renderFoodDraft(items,box);
    };
    row.querySelector('[data-draft-qty]').onchange=update;
    row.querySelector('[data-draft-unit]').onchange=update;
    row.querySelectorAll('[data-draft-step]').forEach(button=>button.onclick=()=>{row.querySelector('[data-draft-qty]').value=Math.max(0,finite(row.querySelector('[data-draft-qty]').value)+Number(button.dataset.draftStep));update();});
  });
  box.querySelectorAll('[data-draft-save]').forEach(button=>button.onclick=()=>{
    const saveToLibrary=button.dataset.draftSave==='library';
    const meal=box.querySelector('[data-draft-meal]').value;
    items.forEach(item=>{
      item.meal=meal;
      if(saveToLibrary)saveFoodReference(item);
      if(!saveToLibrary){state.days[state.selectedDate]=state.days[state.selectedDate]||[];state.days[state.selectedDate].push({...item,id:`food-${Date.now()}-${Math.random().toString(36).slice(2,7)}`});}
    });
    save();renderDiary();
    if(!saveToLibrary)document.getElementById('modalBackdrop').hidden=true;
    toast(saveToLibrary?'Saved food reference.':'Food logged.');
  });
}
function saveFoodReference(item){
  const key=item.barcode?`barcode:${item.barcode}`:normalizeName(item.canonicalName||item.name);
  state.library[key]={key,name:item.name,canonicalName:item.canonicalName,per100:item.reference.per100,unitGrams:item.reference.unitGrams||{},packWeightG:item.packWeightG||0,barcode:item.barcode||'',source:'Saved',locked:true,useCount:(state.library[key]?.useCount||0)+1,updatedAt:Date.now()};
}
function foodFromParsed(parsed,source){
  const name=String(parsed.canonical_name||parsed.name||'').trim()||'Unidentified food';
  const saved=savedFoodByName(name),canonical=canonicalFood(name),definition=saved?asFoodDefinition(saved,'Saved'):canonical?asFoodDefinition(canonical,'DB'):null;
  const prep=String(parsed.prep_state||'unspecified').trim().toLowerCase(),unit=FOOD_UNITS.includes(String(parsed.unit||'').toLowerCase())?String(parsed.unit).toLowerCase():'g';
  const cacheKey=`${normalizeName(name)}|${prep}|${unit}`,cached=state.settings.parsedFoods[cacheKey];
  if(definition){const item=makeFoodItem(definition,finite(parsed.quantity)||100,unit,source==='Cached'?'Cached':definition.source);item.prepState=prep;return item;}
  const estimate=cached?.per100||{kcal:150,protein:7,carbs:18,fat:5,fiber:2,sugar:3,sodium:120,potassium:180,calcium:40,iron:1,vitaminC:2};
  state.settings.parsedFoods[cacheKey]={...(cached||{}),name,prepState:prep,unit,per100:estimate,source:'AI Est.',confidence:parsed.confidence||'low'};
  const item=makeFoodItem({name,canonicalName:name,per100:estimate,unitGrams:{},source:'AI Est.',key:cacheKey},finite(parsed.quantity)||100,unit,'AI Est.');
  item.prepState=prep;
  return item;
}
function cachedParseKey(text){return `query:${normalizeName(text)}`;}
function cacheOffDefinition(definition){
  if(!definition?.barcode)return;
  state.settings.offCache=state.settings.offCache&&typeof state.settings.offCache==='object'?state.settings.offCache:{};
  state.settings.offCache[`barcode:${definition.barcode}`]=definition;
  state.settings.offCache[`name:${normalizeName(definition.canonicalName||definition.name)}`]=definition;
  save();
}
function findOffCacheByName(text){
  const query=normalizeName(text);
  if(!query)return null;
  const entries=Object.values(state.settings.offCache||{});
  const exact=entries.find(entry=>normalizeName(entry.canonicalName||entry.name)===query);
  if(exact)return exact;
  return entries.find(entry=>{
    const name=normalizeName(entry.canonicalName||entry.name);
    return name&&query.includes(name);
  })||null;
}
async function parseFoodText(text,imageFile){
  const queryKey=cachedParseKey(text);
  if(!imageFile&&state.settings.parsedFoods[queryKey])return state.settings.parsedFoods[queryKey].map(parsed=>foodFromParsed(parsed,'Cached'));
  if(!imageFile){
    const matched=[...CANONICAL_FOODS,...Object.values(state.library)].filter(food=>normalizeName(text).includes(normalizeName(food.name))||(food.aliases||[]).some(alias=>normalizeName(text).includes(normalizeName(alias))));
    if(matched.length){
      const items=matched.map(food=>{
        const definition=asFoodDefinition(food,state.library[food.key]?'Saved':'DB');
        const aliases=[food.name,...(food.aliases||[])].sort((a,b)=>b.length-a.length),mention=aliases.map(alias=>({alias,index:normalizeName(text).indexOf(normalizeName(alias))})).filter(match=>match.index>=0).sort((a,b)=>a.index-b.index)[0];
        const nearby=text.slice(Math.max(0,mention.index-28),mention.index),amountMatch=nearby.match(/(\d+(?:\.\d+)?)\s*(g|grams?|oz|ml|tsp|tbsp|cups?|scoops?|slices?|tins?|items?)?\s*(?:of\s*)?$/i);
        const quantity=amountMatch?finite(amountMatch[1]):food.unitGrams?.item?1:100;
        const unitRaw=amountMatch?.[2]|| (food.unitGrams?.scoop?'scoop':food.unitGrams?.item?'item':'g');
        const unit=/^g|gram/i.test(unitRaw)?'g':unitRaw.toLowerCase().replace(/s$/,'');
        const unitFix=FOOD_UNITS.includes(unit)?unit:unit==='cup'?'cup':unit==='item'?'item (medium)':'g';
        return makeFoodItem(definition,quantity,unitFix,definition.source);
      });
      return items;
    }
    const offMatch=findOffCacheByName(text);
    if(offMatch){
      const matchName=normalizeName(offMatch.canonicalName||offMatch.name);
      const nearby=text.slice(Math.max(0,normalizeName(text).indexOf(matchName)-28),normalizeName(text).indexOf(matchName));
      const amountMatch=nearby.match(/(\d+(?:\.\d+)?)\s*(g|grams?|oz|ml|tsp|tbsp|cups?|scoops?|slices?|items?|tins?)?\s*(?:of\s*)?$/i);
      const quantity=amountMatch?finite(amountMatch[1]):100;
      const unitRaw=amountMatch?.[2]||'g';
      const unit=/^g|gram/i.test(unitRaw)?'g':unitRaw.toLowerCase().replace(/s$/,'');
      const unitFix=FOOD_UNITS.includes(unit)?unit:unit==='cup'?'cup':unit==='item'?'item':'g';
      return [makeFoodItem(asFoodDefinition(offMatch,'Cached'),quantity,unitFix,'Cached')];
    }
  }
  if(!state.apiKey)throw new Error('No local match found. Add your Gemini API key in Settings to parse this food.');
  const parserInstructions='Return JSON only: {"items":[{"canonical_name":"food name","unit":"one unit from g, oz, ml, tsp, tbsp, cup, handful, pinch, slice, scoop, tin, tin (drained), item, item (small), item (medium), item (large)","quantity":number,"prep_state":"raw/cooked/drained/etc","confidence":"high|medium|low"}]}. Parse food identity and portions only. Never return or estimate any nutrition numbers.';
  let parts=[{text:`${parserInstructions}\nParse this food description: ${text||'Identify foods in this image.'}`}];
  if(imageFile){const dataUrl=await resizeImage(imageFile);parts.push({inline_data:{mime_type:'image/jpeg',data:dataUrl.split(',')[1]}});}
  const response=await geminiGenerateParts(parts,{responseMimeType:'application/json',temperature:0,responseSchema:{type:'OBJECT',required:['items'],properties:{items:{type:'ARRAY',items:{type:'OBJECT',required:['canonical_name','unit','quantity','prep_state','confidence'],properties:{canonical_name:{type:'STRING'},unit:{type:'STRING'},quantity:{type:'NUMBER'},prep_state:{type:'STRING'},confidence:{type:'STRING',enum:['high','medium','low']}}}}}}});
  const parsed=extractJson(response),items=Array.isArray(parsed.items)?parsed.items:[parsed];
  if(!items.length)throw new Error('No food items were identified. Add details and retry.');
  const serializable=items.map(item=>({canonical_name:String(item.canonical_name||item.name||'Unidentified food'),unit:String(item.unit||'g'),quantity:finite(item.quantity)||100,prep_state:String(item.prep_state||'unspecified'),confidence:item.confidence||'low'}));
  if(!imageFile)state.settings.parsedFoods[queryKey]=serializable;
  serializable.forEach(item=>{const name=String(item.canonical_name),unit=String(item.unit),prep=String(item.prep_state),key=`${normalizeName(name)}|${prep}|${unit}`;if(!state.settings.parsedFoods[key])state.settings.parsedFoods[key]={name,prepState:prep,unit,per100:{kcal:150,protein:7,carbs:18,fat:5,fiber:2,sugar:3,sodium:120,potassium:180,calcium:40,iron:1,vitaminC:2},source:'AI Est.',confidence:item.confidence};});
  save();
  return serializable.map(item=>foodFromParsed(item,'AI Est.'));
}
function geminiGenerateParts(parts,generationConfig){
  if(!state.apiKey)return Promise.reject(new Error('Missing key: paste your Gemini API key in Settings.'));
  const model=state.settings.customModel?.trim()||state.settings.model||'gemini-3.8-flash';
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':state.apiKey},
    body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:{temperature:0,...generationConfig}})
  }).then(async response=>{
    if(!response.ok)throw new Error(await apiError(response));
    const data=await response.json(),text=data.candidates?.[0]?.content?.parts?.map(part=>part.text||'').join('');
    if(!text)throw new Error('Gemini returned no structured result.');
    return text;
  });
}
async function analyzeNutritionLabel(){
  const box=document.getElementById('labelScanResult');
  const selectedSlots=['back','front'].filter(slot=>labelPhotos[slot]);
  if(!selectedSlots.length){box.innerHTML='<div class="alert">Add a nutrition label or packaging photo first.</div>';return;}
  if(!state.apiKey){box.innerHTML='<div class="alert">Add a Gemini API key in Settings to read the label.</div>';return;}
  box.innerHTML='<div class="muted small">Reading product and nutrition label…</div>';
  try{
    const images=[];
    for(const slot of selectedSlots){const data=await resizeImage(labelPhotos[slot]);images.push({inline_data:{mime_type:'image/jpeg',data:data.split(',')[1]}});}
    const imageDescription=selectedSlots.map(slot=>slot==='back'?'nutrition label':'front/packaging').join(' and ');
    const prompt=`Read the provided ${imageDescription} photo(s) and return JSON: {"canonical_name":"product name","brand":"","serving_size_g":number|null,"pack_weight_g":number|null,"drained_weight_g":number|null,"per_100g":{"kcal":number|null,"protein":number|null,"carbs":number|null,"fat":number|null,"fiber":number|null,"sugar":number|null,"sodium":number|null,"potassium":number|null,"calcium":number|null,"iron":number|null,"vitaminC":number|null},"per_serving":{same fields}|null,"unit_grams":{"scoop":number|null,"tin":number|null,"tin (drained)":number|null},"confidence":"high|medium|low"}. Do not infer unreadable label values; use null. Energy in kcal, sodium in mg. Use visible nutrition facts when provided; front/package imagery is for product identity only.`;
    const raw=await geminiGenerateParts([{text:prompt},...images],{responseMimeType:'application/json',temperature:0,responseSchema:{type:'OBJECT',required:['canonical_name','per_100g'],properties:{canonical_name:{type:'STRING'},brand:{type:'STRING'},serving_size_g:{type:'NUMBER',nullable:true},pack_weight_g:{type:'NUMBER',nullable:true},drained_weight_g:{type:'NUMBER',nullable:true},per_100g:{type:'OBJECT',properties:Object.fromEntries(NUTRIENTS.map(key=>[key,{type:'NUMBER',nullable:true}]))},per_serving:{type:'OBJECT',nullable:true,properties:Object.fromEntries(NUTRIENTS.map(key=>[key,{type:'NUMBER',nullable:true}]))},unit_grams:{type:'OBJECT',properties:{scoop:{type:'NUMBER',nullable:true},tin:{type:'NUMBER',nullable:true},'tin (drained)':{type:'NUMBER',nullable:true}}},confidence:{type:'STRING',enum:['high','medium','low']}}}});
    const parsed=extractJson(raw);
    renderLabelConfirmation(parsed,box);
  }catch(error){box.innerHTML=`<div class="alert">${escapeHtml(error.message)} <button id="retryLabel" class="secondary" type="button">Retry</button></div>`;document.getElementById('retryLabel').onclick=analyzeNutritionLabel;}
}
function renderLabelConfirmation(parsed,box){
  const name=String(parsed.canonical_name||parsed.name||'Product').trim(),serving=Math.max(1,finite(parsed.serving_size_g)||100);
  const provided=parsed.per_100g||{},fromServing=parsed.per_serving||{};
  const per100=Object.fromEntries(NUTRIENTS.map(key=>[key,provided[key]!=null?finite(provided[key]):fromServing[key]!=null?finite(fromServing[key])*100/serving:0]));
  const packWeight=Math.max(0,finite(parsed.drained_weight_g)||finite(parsed.pack_weight_g));
  const units={...parsed.unit_grams,tin:finite(parsed.drained_weight_g)||finite(parsed.pack_weight_g)||finite(parsed.unit_grams?.tin)||0,'tin (drained)':finite(parsed.drained_weight_g)||finite(parsed.unit_grams?.['tin (drained)'])||0};
  box.innerHTML=`<div class="form preview-card"><strong>Confirm product details</strong><label class="field">Product name<input id="labelName" value="${escapeHtml(name)}"></label><div class="split"><label class="field">Serving size (g)<input id="labelServing" type="number" min="1" value="${serving}"></label><label class="field">Pack / drained weight (g)<input id="labelPack" type="number" min="0" value="${packWeight}"></label></div><div class="split3">${NUTRIENTS.map(key=>`<label class="field">${key}<input data-label-nutrient="${key}" type="number" min="0" step="any" value="${round1(per100[key])}" aria-label="${key} per 100g"></label>`).join('')}</div><div class="small muted">Nutrition values are per 100g. Review missing or misread label values before saving.</div><div id="labelConfirmDraft"></div><button id="labelSaveLog" class="primary">Save to My Foods & Log</button></div>`;
  document.getElementById('labelSaveLog').onclick=()=>{
    const nameValue=document.getElementById('labelName').value.trim(),values={};
    NUTRIENTS.forEach(key=>values[key]=finite(document.querySelector(`[data-label-nutrient="${key}"]`).value));
    if(!nameValue){box.querySelector('.form').insertAdjacentHTML('afterbegin','<div class="alert">Product name is required.</div>');return;}
    const confirmedPack=Math.max(0,finite(document.getElementById('labelPack').value));
    const definition={name:nameValue,canonicalName:nameValue,per100:values,unitGrams:{...units,serving:finite(document.getElementById('labelServing').value)||serving,tin:finite(units.tin)||confirmedPack,'tin (drained)':finite(units['tin (drained)'])||finite(parsed.drained_weight_g)},packWeightG:confirmedPack,barcode:pendingBarcode,source:'Saved'};
    saveFoodReference({...makeFoodItem(definition,100,'g','Saved'),reference:definition});
    const logUnit=confirmedPack?'tin':'g',quantity=confirmedPack?1:finite(document.getElementById('labelServing').value)||serving;
    const item=makeFoodItem(definition,quantity,logUnit,'Saved');
    state.days[state.selectedDate]=state.days[state.selectedDate]||[];state.days[state.selectedDate].push(item);
    save();renderDiary();stopBarcodeScanner();document.getElementById('modalBackdrop').hidden=true;toast('Saved product and logged.');
  };
}
async function geminiGenerate(prompt, generationConfig={}){
  if(!state.apiKey)throw new Error('Missing key: paste your Gemini API key in Settings.');
  const model=state.settings.customModel?.trim()||state.settings.model||'gemini-3.8-flash';
  const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':state.apiKey},
    body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig})
  });
  if(!response.ok){
    if(response.status===401)throw new Error('401: Invalid key or newly created key still activating. Wait about 1 minute and retry.');
    if(response.status===402)throw new Error('402: Billing balance issue.');
    if(response.status===403)throw new Error('403: Key rejected/restricted or project lacks model access.');
    if(response.status===429)throw new Error('429: Rate limit reached. Try again shortly.');
    throw new Error(`${response.status}: Gemini request failed.`);
  }
  const data=await response.json();
  const text=data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('');
  if(!text)throw new Error('Gemini returned no text.');
  return text;
}
function extractJson(text){
  let cleaned=String(text).replace(/^```(?:json)?\s*/i,'').replace(/```$/,'').trim();
  try{return JSON.parse(cleaned);}catch(e){throw new Error('Could not parse Gemini JSON response.');}
}
async function testKey(){
  const box=document.getElementById('keyTest');
  box.innerHTML='<div class="small muted">Testing…</div>';
  try{await geminiGenerate('Reply with only this JSON: {"ok":true}',{responseMimeType:'application/json'});box.innerHTML='<div class="success">Key test passed.</div>';save();}
  catch(e){box.innerHTML=`<div class="alert">${escapeHtml(e.message)}</div>`;}
}
async function analyzeSmartFood(){
  const text=document.getElementById('smartText').value.trim();
  const image=quickFoodPhoto;
  if(!text&&!image)return toast('Describe the food or choose a photo first');
  const box=document.getElementById('quickFoodDraft');box.innerHTML='<div class="muted small">Parsing food identity…</div>';
  try{const items=await parseFoodText(text,image);renderFoodDraft(items,box);}
  catch(error){box.innerHTML=`<div class="alert">${escapeHtml(error.message)} <button id="retryQuickFood" class="secondary" type="button">Retry</button></div>`;document.getElementById('retryQuickFood').onclick=analyzeSmartFood;}
}

async function resizeImage(file){
  if(!file)throw new Error('Select an image first.');
  let drawable,width,height,close;
  if('createImageBitmap' in window){
    const bitmap=await createImageBitmap(file);drawable=bitmap;width=bitmap.width;height=bitmap.height;close=()=>bitmap.close?.();
  }else{
    const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('Could not read the selected image.'));reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file);});
    const image=await new Promise((resolve,reject)=>{const element=new Image();element.onload=()=>resolve(element);element.onerror=()=>reject(new Error('The selected file is not a readable image.'));element.src=dataUrl;});
    drawable=image;width=image.naturalWidth;height=image.naturalHeight;close=()=>{};
  }
  const maxEdge=1024,scale=Math.min(1,maxEdge/Math.max(width,height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  const context=canvas.getContext('2d');if(!context)throw new Error('This browser could not process the image.');
  context.drawImage(drawable,0,0,canvas.width,canvas.height);close();
  return canvas.toDataURL('image/jpeg',0.8);
}
async function apiError(response){
  const status=response.status;
  if(status===401)return '401: Invalid key or newly created key still activating. Wait about 1 minute and retry.';
  if(status===402)return '402: Billing balance issue.';
  if(status===403)return '403: Key rejected/restricted or project lacks model access.';
  if(status===429)return '429: Rate limit reached.';
  return `${status}: Gemini request failed.`;
}

async function lookupBarcode(){
  const code=document.getElementById('barcodeInput').value.trim();
  const box=document.getElementById('barcodeResult');
  if(!/^[0-9]+$/.test(code)){box.innerHTML='<div class="alert">Enter a numeric EAN or UPC barcode.</div>';return;}
  pendingBarcode=code;
  const saved=state.library[`barcode:${code}`];
  if(saved){renderFoodDraft([makeFoodItem(asFoodDefinition(saved,'Saved'),1,'tin','Saved')],box);return;}
  const cached=state.settings.offCache?.[`barcode:${code}`];
  if(cached){renderFoodDraft([makeFoodItem(asFoodDefinition(cached,'Cached'),100,'g','Cached')],box);return;}
  box.innerHTML='<div class="muted small">Looking up product…</div>';
  try{
    const response=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`);
    if(!response.ok)throw new Error(`Open Food Facts returned ${response.status}.`);
    const data=await response.json();
    if(!data.product){box.innerHTML=`<div class="alert">Product not found in Open Food Facts.</div><button id="barcodeToLabel" class="secondary" type="button" style="width:100%;margin-top:8px">Capture front + nutrition label</button>`;document.getElementById('barcodeToLabel').onclick=()=>switchFoodTab('label');return;}
    const p=data.product,n=p.nutriments||{};
    const name=p.product_name||code,brand=p.brands||'',serving=p.serving_size||'100g';
    const per100={kcal:kcal100(n),protein:n.proteins_100g||0,carbs:n.carbohydrates_100g||0,fat:n.fat_100g||0,fiber:n.fiber_100g||0,sugar:n.sugars_100g||0,sodium:(n.sodium_100g||0)*1000,potassium:n.potassium_100g||0,calcium:n.calcium_100g||0,iron:n.iron_100g||0,vitaminC:n['vitamin-c_100g']||n.vitamin_c_100g||0};
    const definition={name:brand?`${brand} ${name}`:name,canonicalName:name,per100,unitGrams:{g:1,ml:1},packWeightG:finite(p.product_quantity),barcode:code,source:'DB'};
    const perServing={
      kcal:Number(n['energy-kcal_serving']||n.energy_kcal_serving)||0,
      protein:n.proteins_serving||0,
      carbs:n.carbohydrates_serving||0,
      fat:n.fat_serving||0,
      fiber:n.fiber_serving||0,
      sugar:n.sugars_serving||0,
      sodium:(n.sodium_serving||0)*1000,
      potassium:n.potassium_serving||0,
      calcium:n.calcium_serving||0,
      iron:n.iron_serving||0,
      vitaminC:n['vitamin-c_serving']||n.vitamin_c_serving||0
    };
    cacheOffDefinition({...definition,source:'Cached',perServing,offServing:serving});
    const item=makeFoodItem(definition,100,'g','DB');renderFoodDraft([item],box);
  }catch(e){if(!navigator.onLine)box.innerHTML=`<div class="alert">Offline. Barcode lookup needs a connection. ${escapeHtml(e.message)}</div><button id="retryBarcode" class="secondary" type="button">Retry lookup</button>`;else box.innerHTML=`<div class="alert">${escapeHtml(e.message)}</div><button id="retryBarcode" class="secondary" type="button">Retry lookup</button>`;document.getElementById('retryBarcode').onclick=lookupBarcode;}
}
let pendingBarcode='';
function kcal100(n){return Number(n['energy-kcal_100g']||n.energy_kcal_100g)||Math.round(Number(n.energy_100g||0)/4.184)||0;}
async function scanBarcode(){
  const box=document.getElementById('barcodeResult');
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){box.innerHTML='<div class="alert">Camera scanning requires HTTPS (or localhost) and camera permission. Use the manual barcode field instead.</div>';return;}
  if(!('BarcodeDetector' in window)){box.innerHTML='<div class="alert">This browser does not support live barcode detection. Enter the barcode manually above.</div>';return;}
  try{
    stopBarcodeScanner();
    barcodeStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    box.innerHTML='<video id="barcodeVideo" autoplay muted playsinline style="width:100%;border-radius:10px"></video><div class="muted small">Point the camera at the barcode.</div><button id="stopBarcode" class="secondary" type="button">Stop camera</button>';
    const video=document.getElementById('barcodeVideo');video.srcObject=barcodeStream;
    const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});
    document.getElementById('stopBarcode').onclick=stopBarcodeScanner;
    await video.play();
    const scan=async()=>{if(!barcodeStream)return;try{const codes=await detector.detect(video);if(codes[0]){document.getElementById('barcodeInput').value=codes[0].rawValue;stopBarcodeScanner();lookupBarcode();return;}barcodeScanFrame=requestAnimationFrame(scan);}catch(error){stopBarcodeScanner();box.innerHTML=`<div class="alert">Barcode scan failed: ${escapeHtml(error.message)}. Enter it manually.</div>`;}};
    barcodeScanFrame=requestAnimationFrame(scan);
  }catch(e){stopBarcodeScanner();box.innerHTML=`<div class="alert">Camera unavailable (${escapeHtml(e.message)}). Check permission or enter barcode manually.</div>`;}
}
function stopBarcodeScanner(){if(barcodeScanFrame)cancelAnimationFrame(barcodeScanFrame);barcodeScanFrame=0;if(barcodeStream){barcodeStream.getTracks().forEach(track=>track.stop());barcodeStream=null;}const video=document.getElementById('barcodeVideo');if(video)video.srcObject=null;}

async function backfillIcons(){
  if(!state.apiKey){toast('Add a Gemini key in Settings first');return;}
  const names=[...new Set([...Object.values(state.library||{}).map(i=>normalizeName(i.name)),...Object.keys(state.iconHistory||{}).filter(k=>!state.iconHistory[k]?.svg)])];
  const failures=[];
  for(const key of names){
    if(state.iconHistory[key]?.svg)continue;
    const name=state.library[key]?.name||state.iconHistory[key]?.displayName||key;
    try{
      const text=await geminiGenerate(`Return ONLY JSON {emoji,bgColor,svg} for a recognizable flat icon for "${name}". Use a 40 viewBox and allowed primitives only.`,{responseMimeType:'application/json'});
      const obj=extractJson(text);
      state.iconHistory[key]={key,displayName:name,emoji:obj.emoji||'🍽',bgColor:obj.bgColor||'#1e293b',svg:sanitizeSvg(obj.svg||''),mode:'svg',useCount:state.iconHistory[key]?.useCount||1,updatedAt:Date.now()};
      save();await new Promise(r=>setTimeout(r,350));
    }catch(e){failures.push(`${name}: ${e.message}`);}
  }
  renderSettings();
  if(failures.length){document.getElementById('iconBackfillResult').innerHTML=`<div class="alert">${failures.length} icon(s) could not be generated: ${escapeHtml(failures[0])}</div>`;toast(`${failures.length} icon(s) failed. Check the key and retry.`);}
  else toast('Icon backfill complete');
}

function openEditFood(id){
  const item=(state.days[state.selectedDate]||[]).find(f=>f.id===id);
  if(!item)return;
  document.getElementById('modalTitle').textContent='Edit Food';
  document.getElementById('modalBackdrop').hidden=false;
  document.querySelectorAll('[data-food-tab]').forEach(b=>b.classList.remove('active'));
  document.getElementById('foodModalContent').innerHTML=`<div class="form"><label class="field">Name<input id="editName" value="${escapeHtml(item.name)}"></label><div class="split"><label class="field">Quantity<input id="editQuantity" type="number" min="0" value="${round1(item.quantity??item.grams??100)}"></label><label class="field">Unit<select id="editUnit">${FOOD_UNITS.map(u=>`<option ${u===(item.unit||'g')?'selected':''}>${escapeHtml(u)}</option>`).join('')}</select></label></div><label class="field">Meal<select id="editMeal">${['Breakfast','Lunch','Dinner','Snacks'].map(m=>`<option ${item.meal===m?'selected':''}>${m}</option>`).join('')}</select></label><div class="split3">${NUTRIENTS.map(k=>`<label class="field">${k}<input id="edit-${k}" type="number" min="0" step="any" value="${round1(item[k])}"></label>`).join('')}</div><label class="toggle-row"><span>Lock these exact nutrition values</span><input id="editLock" type="checkbox" ${item.locked?'checked':''}></label><div id="editError"></div><div class="action-row"><button id="editDelete" class="danger" type="button">Delete</button><button id="editDuplicate" class="secondary" type="button">Duplicate</button><button id="editSave" class="primary" type="button">Save</button></div></div>`;
  const nutritionFields=NUTRIENTS.map(k=>document.getElementById(`edit-${k}`));
  nutritionFields.forEach(input=>input.oninput=()=>{document.getElementById('editLock').checked=true;});
  document.getElementById('editSave').onclick=()=>{
    const name=document.getElementById('editName').value.trim(),quantity=Math.max(0,finite(document.getElementById('editQuantity').value)),unit=document.getElementById('editUnit').value;
    if(!name){document.getElementById('editError').innerHTML='<div class="alert">Food name is required.</div>';return;}
    item.name=name;item.meal=document.getElementById('editMeal').value;item.unit=unit;item.quantity=quantity;item.locked=document.getElementById('editLock').checked;
    item.grams=unitGrams(item.reference,unit,quantity);
    if(item.locked)NUTRIENTS.forEach(k=>item[k]=finite(document.getElementById(`edit-${k}`).value));
    else refreshFoodItem(item,item.grams);
    item.source=item.locked?'Saved':item.source||'DB';
    save();renderDiary();document.getElementById('modalBackdrop').hidden=true;
  };
  document.getElementById('editDuplicate').onclick=()=>{state.days[state.selectedDate].push({...item,id:'food-'+Date.now()});save();renderDiary();document.getElementById('modalBackdrop').hidden=true;};
  document.getElementById('editDelete').onclick=()=>{if(confirm('Delete this food entry?')){state.days[state.selectedDate]=state.days[state.selectedDate].filter(f=>f.id!==id);save();renderDiary();document.getElementById('modalBackdrop').hidden=true;}};
}

function exportBackup(){
  const includeKey=document.getElementById('includeApiKey')?.checked;
  const backup=JSON.parse(JSON.stringify(state));
  if(!includeKey)delete backup.apiKey;
  downloadBlob(JSON.stringify(backup,null,2),'cuttrack-backup.json','application/json');
}
function importBackup(file){
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const incoming=JSON.parse(String(reader.result));
      const mode=confirm('OK = replace all data. Cancel = merge with existing data.');
      if(mode){state=incoming; if(!state.apiKey)state.apiKey='';}
      else{
        state.days={...(state.days||{}),...(incoming.days||{})};
        state.activities={...(state.activities||{}),...(incoming.activities||{})};
        state.weights=[...(state.weights||[]),...(incoming.weights||[])];
        state.library={...(state.library||{}),...(incoming.library||{})};
        state.iconHistory={...(state.iconHistory||{}),...(incoming.iconHistory||{})};
        state.targets={...(state.targets||{}),...(incoming.targets||{})};
        state.profile={...(state.profile||{}),...(incoming.profile||{})};
        state.settings={...(state.settings||{}),...(incoming.settings||{})};
      }
      ensureStateShape();
      save();renderAll();toast('Backup imported');
    }catch(e){toast(`Backup import failed: ${e.message}`);}
  };
  reader.onerror=()=>toast('Backup file could not be read.');
  reader.readAsText(file);
}
function exportCsv(){
  const rows=[['Date','Type','Name','Meal/Category','Minutes','Distance km','Kcal','Protein g','Carbs g','Fat g','MET']];
  Object.keys(state.days||{}).sort().forEach(date=>{
    (state.days[date]||[]).forEach(f=>rows.push([date,'Food',f.name,f.meal||'', '', '', f.kcal||0,f.protein||0,f.carbs||0,f.fat||0,'']));
  });
  Object.keys(state.activities||{}).sort().forEach(date=>{
    (state.activities[date]||[]).forEach(a=>rows.push([date,'Workout',a.title,a.category||'',a.durationMinutes||0,a.distanceKm||'',a.gross||0,'','','',a.met||'']));
  });
  const csv=rows.map(row=>row.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n');
  downloadBlob(csv,'cuttrack-diary.csv','text/csv');
}
function downloadBlob(content,name,type){
  const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function toast(message){
  const el=document.getElementById('toast');el.textContent=message;el.classList.add('show');
  clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2800);
}

function renderAll(){
  renderDiary();renderTrain();renderTrends();renderSettings();
  const dateLabel=document.getElementById('todayDate');
  dateLabel.textContent=state.selectedDate===todayKey()?'Today':new Date(state.selectedDate+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
  dateLabel.title=`Today is ${todayKey()}`;
  dateLabel.setAttribute('aria-label',`Viewing ${state.selectedDate}; today is ${todayKey()}`);
  document.getElementById('dateInput').value=state.selectedDate;
}
let lastObservedDate=todayKey();
function syncCurrentDate(){
  const currentDate=todayKey();
  if(currentDate!==lastObservedDate){
    const wasFollowingToday=state.selectedDate===lastObservedDate;
    lastObservedDate=currentDate;
    if(wasFollowingToday)state.selectedDate=currentDate;
    save();
    renderAll();
    return true;
  }
  return false;
}
function switchTab(tab){
  activeTab=tab;
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===tab+'View'));
  document.querySelectorAll('.nav-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  document.querySelectorAll('.brand').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
  document.querySelector('.top-header').classList.toggle('diary-header',tab==='diary');
  if(tab==='diary')renderDiary();
  if(tab==='train')renderTrain();
  if(tab==='trends')renderTrends();
  if(tab==='settings')renderSettings();
}
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
document.getElementById('headerAddFood').onclick=()=>openFoodModal('Breakfast');
document.getElementById('prevDate').onclick=e=>{e.stopPropagation();shiftDate(-1);};
document.getElementById('nextDate').onclick=e=>{e.stopPropagation();shiftDate(1);};
document.getElementById('todayDate').onclick=()=>{state.selectedDate=todayKey();save();renderAll();};
document.getElementById('dateInput').onchange=e=>{if(e.target.value){state.selectedDate=e.target.value;save();renderAll();}};
function shiftDate(delta){const d=new Date(state.selectedDate+'T12:00:00');d.setDate(d.getDate()+delta);state.selectedDate=dateKey(d);save();renderAll();}
document.getElementById('dismissInstall').onclick=()=>document.getElementById('installBanner').hidden=true;
document.getElementById('installNow').onclick=installApp;
save();
let midnightTimer;
function scheduleMidnightRollover(){
  clearTimeout(midnightTimer);
  const now=new Date(),nextMidnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,0,0,50);
  midnightTimer=setTimeout(()=>{syncCurrentDate();scheduleMidnightRollover();},Math.max(1,nextMidnight.getTime()-now.getTime()));
}
scheduleMidnightRollover();
setInterval(()=>{if(!syncCurrentDate()&&activeTab==='diary')renderDiary();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){syncCurrentDate();scheduleMidnightRollover();}});
window.addEventListener('focus',()=>{syncCurrentDate();scheduleMidnightRollover();});
window.addEventListener('pageshow',()=>{syncCurrentDate();scheduleMidnightRollover();});

if('serviceWorker' in navigator){
  let waitingWorker=null,reloadOnControllerChange=false;
  const updateBanner=document.getElementById('updateBanner');
  const showUpdate=worker=>{waitingWorker=worker;updateBanner.hidden=false;};
  window.addEventListener('load',()=>{
    const version=window.CUTTRACK_BUILD_VERSION||'dev';
    navigator.serviceWorker.register(`./sw.js?v=${encodeURIComponent(version)}`).then(registration=>{
      if(registration.waiting&&navigator.serviceWorker.controller)showUpdate(registration.waiting);
      registration.addEventListener('updatefound',()=>{
        const worker=registration.installing;if(!worker)return;
        worker.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)showUpdate(worker);});
      });
      setInterval(()=>registration.update().catch(error=>console.warn('PWA update check failed',error)),60*60*1000);
    }).catch(error=>console.warn('Service worker registration failed',error));
  });
  document.getElementById('applyUpdate').onclick=()=>{
    if(!waitingWorker)return;
    reloadOnControllerChange=true;
    waitingWorker.postMessage({type:'SKIP_WAITING'});
  };
  document.getElementById('dismissUpdate').onclick=()=>{updateBanner.hidden=true;};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(reloadOnControllerChange)location.reload();
  });
}
function updateFoodQuantity(id,quantity,unit){
  const item=(state.days[state.selectedDate]||[]).find(food=>String(food.id)===String(id));
  if(!item||item.locked)return;
  const definition=item.reference||state.library[item.foodKey]||canonicalFood(item.canonicalName||item.name);
  const grams=unitGrams(definition,unit,quantity);
  item.unit=unit;item.quantity=Math.max(0,finite(quantity));item.reference=definition||item.reference;
  refreshFoodItem(item,grams);
  save();renderDiary();
}
function toggleFoodLock(id){
  const item=(state.days[state.selectedDate]||[]).find(food=>String(food.id)===String(id));
  if(!item)return;
  item.locked=!item.locked;
  if(!item.locked)refreshFoodItem(item,item.grams);
  else item.source=item.source||'Saved';
  save();renderDiary();
}
if(navigator.storage?.persist)navigator.storage.persist().catch(error=>console.warn('Persistent storage request failed',error));

renderAll();
