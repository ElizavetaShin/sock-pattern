const $=id=>document.getElementById(id);
const ids=['base','extra','heel','total','mark','toe'],presets={mine:[70,0,10,65,30,3],adult:[74,10,10,59,36,3],child:[42,0,6,35,25,2],child60:[50,0,6,35,25,2]};
const key='sock-chart-v2',checkpointKey='sock-chart-checkpoint-v1';
let state,done=new Set(),selected=1,zoom=14,fitMode=true,checkpoint=null,storageOK=true;
function snapshot(){return {values:[...state.values],done:[...done].sort((a,b)=>a-b),selected,zoom,fitMode}}
function validSnapshot(data){if(!data||!Array.isArray(data.values)||data.values.length!==6)return null;try{generate(...data.values)}catch{return null}return {values:[...data.values],done:Array.isArray(data.done)?data.done.filter(Number.isInteger):[],selected:Number.isInteger(data.selected)?data.selected:1,zoom:Number.isFinite(data.zoom)?data.zoom:14,fitMode:data.fitMode!==false}}
function loadLocal(k){try{return validSnapshot(JSON.parse(localStorage.getItem(k)))}catch{return null}}
function loadHash(){try{const m=location.hash.match(/^#sock=(.+)$/);return m?validSnapshot(JSON.parse(decodeURIComponent(m[1]))):null}catch{return null}}
function snapshotUrl(){const url=new URL(location.href);url.hash='sock='+encodeURIComponent(JSON.stringify(snapshot()));return url.href}
function save(){if(!state)return false;const data=snapshot();try{localStorage.setItem(key,JSON.stringify(data));storageOK=true;return true}catch{storageOK=false;try{history.replaceState(null,'',snapshotUrl())}catch{};$('saveStatus').textContent='Хранилище недоступно. Скопируйте ссылку с настройками для сохранения.';return false}}
function setInputs(values){ids.forEach((id,i)=>$(id).value=values[i]);}
function readInputs(){return ids.map(id=>+$(id).value)}
function update(reset=false){let values=readInputs(), model;try{model=generate(...values)}catch(e){$('error').hidden=false;$('error').textContent=e.message;return false}if(reset&&state&&values.some((v,i)=>v!==state.values[i])){
 const sameRow=(a,b)=>a&&b&&['count','cut','prevCut','delta','marker','beforeMark','recover'].every(k=>a[k]===b[k]);
 let firstDifferent=model.rows.findIndex((r,i)=>!sameRow(r,state.rows[i]));if(firstDifferent===-1)firstDifferent=model.rows.length;
 const remaining=new Set([...done].filter(n=>n<=firstDifferent));
 if(remaining.size!==done.size&&!confirm('Новые параметры изменят уже провязанные ряды. Сбросить отметки только для изменённых рядов?')){setInputs(state.values);$('error').hidden=true;return false;}
 done=remaining;selected=Math.min(selected,Math.max(1,firstDifferent+1));}
 $('error').hidden=true;state={...model,values};selected=Math.max(1,Math.min(selected,state.T));done=new Set([...done].filter(n=>n>=1&&n<=state.T));
 for(const [id,p] of Object.entries(presets))$(id).classList.toggle('selected',p.every((v,i)=>v===values[i]));
 $('cast').textContent=state.N+' ВП';$('rowTotal').textContent=state.T;$('marker').textContent=state.M+' → '+(state.M-state.D);$('foot').textContent=state.foot;$('central').textContent=state.C+' СС';draw();selectRow(selected,false);if(fitMode)fit(false);else applyZoom(zoom);save();return true}
function restoreSnapshot(data){setInputs(data.values);done=new Set(data.done);selected=data.selected;zoom=data.zoom;fitMode=data.fitMode;if(update()){jump();return true}return false}
function cell(r,j){let p=j-r.offset;let cl='outside',symbol='',detail='Вне контура полотна';if(p>=1&&p<=r.total){if(p>r.count){cl='skip';detail='Не провязывать в этом ряду';symbol='·'}else{cl=p<=state.E?'extra':'normal';detail='СС за заднюю полупетлю';if(p===1&&r.n%2===0){symbol='·';detail='Крайняя петля за обе стенки'}if(r.recover&&p>r.count-r.recover){cl='back';detail='Вернуть петлю по перемычке';symbol='↧'}if(r.n>=3&&r.n<=state.T-2&&p===r.marker){cl='marker';symbol='М';detail='Маркер пятки'}if(r.delta<0&&p===r.marker){cl='dec';symbol='∧';detail='3 петли вместе (убавка −2), здесь новый маркер'}if(r.delta>0&&Math.abs(p-r.marker)<=1){cl='inc';symbol='V';detail='Один из трёх СС в отмеченную петлю'+(p===r.marker?' · перенести сюда маркер':'')}}}return {p,cl,symbol,detail}}
function draw(){
 const {N,M,rows}=state;let s='<colgroup><col style="width:54px">'+('<col style="width:var(--cell)">'.repeat(N))+'<col style="width:54px"></colgroup><thead><tr class="axis"><th>Ряд</th><th colspan="'+(M-1)+'" class="axis-left">ВЕРХ НОСКА</th><th class="heel-title" style="position:relative" colspan="1"><span style="position:absolute;left:50%;transform:translateX(-50%);top:4px;white-space:nowrap">ПЯТКА</span></th><th colspan="'+(N-M)+'" class="axis-right">МЫСОК</th><th>СС</th></tr><tr class="ticks"><th>№</th>';
 for(let j=1;j<=N;j++)s+='<th class="'+(j===M?'heel-title':'')+'">'+((j===1||j===N||j===M||j%5===0)?j:'')+'</th>';
 s+='<th>п.</th></tr></thead><tbody>';
 for(const r of [...rows].reverse()){
 s+='<tr data-row="'+r.n+'"><td class="edge left"><input type="checkbox" aria-label="Ряд '+r.n+' готов" '+(done.has(r.n)?'checked':'')+'><button type="button" aria-label="Выбрать ряд '+r.n+'">'+r.n+' '+(r.n%2?'→':'←')+'</button></td>';
 for(let j=1;j<=N;j++){let c=cell(r,j);s+='<td class="cell '+c.cl+'" data-p="'+c.p+'" data-type="'+c.cl+'" data-desc="'+c.detail+'">'+c.symbol+'</td>'}
 s+='<td class="edge right">'+r.count+'</td></tr>';}
 $('grid').innerHTML=s+'</tbody>';$('loading').hidden=true;refreshRows();
}
function refreshRows(){for(const tr of $('grid').querySelectorAll('tbody tr')){const n=+tr.dataset.row;tr.classList.toggle('selected',n===selected);tr.classList.toggle('completed',done.has(n));tr.querySelector('input').checked=done.has(n);}}
function selectRow(n,scroll=true){selected=Math.max(1,Math.min(state.T,n));let r=state.rows[selected-1];refreshRows();$('phase').textContent=r.phase;$('rowTitle').textContent='Ряд '+r.n;$('rowCount').textContent=r.count+' СС';$('direction').textContent=r.n%2?'Верх → мысок':'Мысок → верх';let steps=[];
 if(r.n===1)steps.push('Наберите <strong>'+state.N+' ВП + 1 ВП подъёма</strong>. Начните со второй петли от крючка.');
 else steps.push('1 ВП подъёма, повернуть. Вязать СС за заднюю стенку.');
 if(r.delta<0){
 const pre=r.n%2?r.beforeMark-2:r.before-r.prevCut-r.beforeMark-1;
 steps.push('Провяжите <strong>'+pre+' СС</strong> до трёх петель вокруг маркера. Соедините 3 в 1 (−2).');
 steps.push('Переставьте маркер на новую петлю: <strong>'+r.marker+'-я от верха</strong>.');
 }else if(r.delta>0){
 const pre=r.n%2?r.beforeMark-1:r.before-r.prevCut-r.beforeMark;
 steps.push('Провяжите <strong>'+pre+' СС</strong> до маркера. В отмеченную петлю сделайте 3 СС (+2), за обе стенки. Маркер в среднюю из трёх.');
 }else steps.push('Провязать ряд по схеме: <strong>'+r.count+' СС</strong>.');
 if(r.cut>r.prevCut)steps.push('У мыска оставить ещё <strong>'+(r.cut-r.prevCut)+' п.</strong> непровязанными.');
 if(r.recover)steps.push('У мыска спуститься по перемычке и вернуть <strong>'+r.recover+' п.</strong>'+(r.recover===2*state.S&&r.prevCut===2*state.S?' (две ступеньки, если они образованы отдельно).':''));
 if(r.cut)steps.push('Всего у мыска не провязано '+r.cut+' п.');
 if(r.n===3||r.n===3+state.D+state.mid)steps.push('Поставить маркер: <strong>'+r.marker+'-я петля от верха</strong>.');
 if(r.n===3+state.D)steps.push('Уберите маркер до начала прибавок, запомнив '+r.marker+'-ю петлю.');
 if(r.n%2===0)steps.push('Крайнюю петлю у верха провязать за обе стенки.');
 if(r.n===state.T)steps.push('Сложите полотно, соедините первый и последний ряд, стяните мысок.');
 $('steps').innerHTML=steps.map(s=>'<li>'+s+'</li>').join('');
 $('prev').disabled=r.n===1;$('next').disabled=r.n===state.T;$('complete').textContent=done.has(r.n)?'Снять отметку':'Отметить ряд готовым';$('progress').textContent='Готово '+done.size+' / '+state.T;$('bar').style.width=(done.size/state.T*100)+'%';if(scroll)jump();save();}
function jump(){const tr=$('grid').querySelector('tr[data-row="'+selected+'"]');if(!tr)return;const box=$('scroll');box.scrollTop+=tr.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight/2+tr.offsetHeight/2}
function applyZoom(z){if(!state)return;zoom=Math.max(4,Math.min(28,Math.round(z*10)/10));document.documentElement.style.setProperty('--cell',zoom+'px');$('grid').style.width=(state.N*zoom+108)+'px';$('zoom').textContent=(Math.round(zoom*10)/10)+' px';$('fit').setAttribute('aria-pressed',String(fitMode));}
function setZoom(z){fitMode=false;applyZoom(Math.max(7,z));save()}
function fit(move=true){if(!state)return;fitMode=true;const w=$('scroll').clientWidth;if(w>120)applyZoom((w-110)/state.N);if(move)jump();save()}

$('grid').addEventListener('click',e=>{const tr=e.target.closest('tbody tr');if(!tr)return;let n=+tr.dataset.row;if(e.target.matches('input')){if(e.target.checked)done.add(n);else done.delete(n)}selectRow(n,false);let td=e.target.closest('.cell');if(td){$('cellinfo').textContent=cellText(td,n)}});
function cellText(td,n){return 'Ряд '+n+(td.dataset.type==='outside'?'':' · петля '+td.dataset.p+' от верха')+' · '+td.dataset.desc}
$('grid').addEventListener('pointermove',e=>{const td=e.target.closest('.cell');if(e.pointerType==='touch'||!td){$('tip').style.display='none';return}const tip=$('tip');tip.textContent=cellText(td,+td.closest('tr').dataset.row);tip.style.display='block';tip.style.left=Math.min(e.clientX+12,window.innerWidth-230)+'px';tip.style.top=Math.max(4,e.clientY-39)+'px'});
$('grid').addEventListener('pointerleave',()=>{$('tip').style.display='none'});
ids.forEach(id=>$(id).addEventListener('change',()=>{if(update(true))jump()}));
for(const [id,p] of Object.entries(presets))$(id).addEventListener('click',()=>{setInputs(p);if(update(true))fit()});
$('prev').onclick=()=>selectRow(selected-1);$('next').onclick=()=>selectRow(selected+1);$('complete').onclick=()=>{if(done.has(selected)){done.delete(selected);selectRow(selected,false)}else{done.add(selected);selectRow(Math.min(selected+1,state.T))}};
$('reset').onclick=()=>{if(done.size&&!confirm('Сбросить все отмеченные ряды?'))return;done.clear();selectRow(1)};
$('plus').onclick=()=>setZoom(zoom+2);$('minus').onclick=()=>setZoom(zoom-2);$('fit').onclick=()=>fit();$('jump').onclick=jump;$('print').onclick=()=>window.print();
$('saveSettings').onclick=()=>{
 if(!update(true))return;
 checkpoint=snapshot();$('restoreSettings').disabled=false;
 try{localStorage.setItem(checkpointKey,JSON.stringify(checkpoint));save();$('saveStatus').textContent='Настройки и прогресс сохранены в этом браузере.'}
 catch{save();$('saveStatus').textContent='Для сохранения скопируйте ссылку с настройками.';$('shareSettings').click()}
};
$('restoreSettings').onclick=()=>{if(!checkpoint)return;if(!confirm('Вернуть сохранённые настройки и отметки рядов?'))return;restoreSnapshot(checkpoint);$('saveStatus').textContent='Сохранённые настройки восстановлены.';};
$('shareSettings').onclick=async()=>{if(!update(true))return;const url=snapshotUrl();$('shareUrl').value=url;$('shareBox').hidden=false;try{await navigator.clipboard.writeText(url);$('saveStatus').textContent='Ссылка скопирована. Откройте её на другом устройстве.'}catch{$('shareUrl').focus();$('shareUrl').select();$('saveStatus').textContent='Скопируйте ссылку из поля ниже.'}};
$('closeShare').onclick=()=>{$('shareBox').hidden=true};
checkpoint=loadLocal(checkpointKey);$('restoreSettings').disabled=!checkpoint;
const initial=loadHash()||loadLocal(key)||{values:presets.mine,done:[1,2,3,4,5,6],selected:7,zoom:14,fitMode:true};
if(!restoreSnapshot(initial)){restoreSnapshot({values:presets.mine,done:[],selected:1,zoom:14,fitMode:true})}
if(checkpoint)$('saveStatus').textContent='Настройки и прогресс автоматически сохраняются в этом браузере.';
if(loadHash()&&storageOK){try{history.replaceState(null,'',location.pathname+location.search)}catch{}}
let resizeTimer;function resized(){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(fitMode)fit(false)},100)}
window.addEventListener('resize',resized);if(typeof ResizeObserver!=='undefined'){let lastWidth=0;new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(Math.abs(width-lastWidth)>1){lastWidth=width;resized()}}).observe($('scroll'))}
requestAnimationFrame(jump);
