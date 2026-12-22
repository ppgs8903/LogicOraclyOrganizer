
const $=id=>document.getElementById(id);
const titles={chart:'排盘控制台',trend:'运势趋势',compat:'双人合盘',zodiac:'十二生肖',settings:'设置与协议'};
document.querySelectorAll('.side-btn').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('.side-btn').forEach(b=>b.classList.toggle('active',b===btn));
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+btn.dataset.view));
  $('page-title').textContent=titles[btn.dataset.view];
  history.replaceState(null,'','#'+btn.dataset.view);
}));
const startView=location.hash.replace('#','');
if(titles[startView])document.querySelector(`[data-view="${startView}"]`)?.click();
let selfChart=null;
function parseInput(prefix){
  const date=$(prefix+'date').value,time=$(prefix+'time').value;
  if(!date||!time)return null;
  const[y,m,d]=date.split('-').map(Number),[hh,mm]=time.split(':').map(Number);
  return{y,m,d,hh,mm};
}
function showError(id,msg){const el=$(id);el.textContent=msg;el.style.display=msg?'block':'none'}
$('btn-chart').addEventListener('click',()=>{
  const p=parseInput('f-');
  if(!p)return showError('form-error','请先把出生日期和时间填完整。');
  if(new Date(p.y,p.m-1,p.d,p.hh,p.mm)>new Date())return showError('form-error','出生日期不能晚于今天，请核对后再排盘。');
  showError('form-error','');
  const input={name:$('f-name').value.trim()||'命主',gender:$('f-gender').value,mode:$('f-mode').value,
    year:p.y,month:p.m,day:p.d,hour:p.hh,minute:p.mm,isLeapMonth:$('f-leap').checked,
    longitude:Number($('f-lon').value)||116.4,trueSolar:true,deductDst:true,ziRule:$('f-zi').value};
  try{selfChart=window.XuanzhiEngine.computeChart(input)}catch(e){return showError('form-error','这个日期排不出盘，请核对后再试。')}
  localStorage.setItem('xuanzhi.profile.v1',JSON.stringify({self:input,entered:true}));
  $('profile-pill').textContent=input.name+' · '+selfChart.dayMaster.stem+selfChart.dayMaster.element;
  renderChart();renderTrend();
});
function renderChart(){
  const c=selfChart;
  $('chart-result').innerHTML=`
   <div class="kpis">
    <div class="kpi"><b>${c.dayMaster.stem}${c.dayMaster.element}</b><span>日主</span></div>
    <div class="kpi"><b>${c.strength.label}</b><span>身强弱 · ${c.strength.score} 分</span></div>
    <div class="kpi"><b>喜${c.favored.yong}${c.favored.joy}</b><span>忌${c.favored.avoid} · ${c.favored.basis}取用</span></div>
    <div class="kpi"><b>${c.qiyun.years}岁${c.qiyun.months}月</b><span>起运</span></div>
   </div>
   <h3>四柱</h3><div class="pillars">${c.pillars.map(p=>`<div class="pillar"><div class="name">${p.name}</div><div class="gz">${p.gz}</div><div class="god">${p.god}</div><div class="sub">藏干 ${p.hidden}<br>${p.nayin} · ${p.dishi}<br>${p.shensha.join(' ')||'—'}</div></div>`).join('')}</div>
   <h3>五行占比</h3><div class="bars">${c.energy.map(e=>`<div class="bar"><span>${e.name}</span><div class="track"><div class="fill" style="width:${e.value}%"></div></div><span>${e.value}%</span></div>`).join('')}</div>
   <h3>喜用说明</h3><p class="empty">${c.favored.reason}</p>
   <p class="empty">公历 ${c.solarText} · 农历 ${c.lunarText}${c.solarOffset?` · 真太阳时偏移 ${c.solarOffset} 分钟`:''}${c.dstApplied?' · 已扣历史夏令时':''}<br>胎元 ${c.palaces.taiyuan} · 命宫 ${c.palaces.minggong} · 身宫 ${c.palaces.shengong} · 旬空 ${c.palaces.kongwang} · 星宿 ${c.xiu.name}${c.xiu.luck}</p>`;
  $('luck-card').hidden=false;
  $('luck-result').innerHTML=`<table><tr><th>大运</th><th>十神</th><th>年份</th><th>年龄</th><th>规则模型分</th></tr>${c.cycles.map(x=>`<tr${x.current?' style="color:var(--gold)"':''}><td>${x.gz}${x.current?' · 当前':''}</td><td>${x.ganGod}</td><td>${x.startYear}–${x.endYear}</td><td>${x.startAge} 岁起</td><td>${x.score}</td></tr>`).join('')}</table>`;
}
function renderTrend(){
  const c=selfChart;if(!c)return;
  $('trend-result').innerHTML=`<h3>流年（规则模型分，非预测）</h3><table><tr><th>年份</th><th>干支</th><th>十神</th><th>年龄</th><th>分数</th></tr>${c.liunian.map(x=>`<tr><td>${x.year}</td><td>${x.gz}</td><td>${x.ganGod}</td><td>${x.age}</td><td>${x.score}</td></tr>`).join('')}</table>
  <h3>当年流月</h3><table><tr><th>月份</th><th>干支</th><th>十神</th><th>分数</th></tr>${c.liuyue.map(x=>`<tr><td>${x.label||x.month||''}</td><td>${x.gz}</td><td>${x.ganGod||''}</td><td>${x.score}</td></tr>`).join('')}</table>`;
}
$('btn-compat').addEventListener('click',()=>{
  if(!selfChart)return showError('compat-error','请先在排盘控制台生成自己的命盘。');
  const p=parseInput('p-');if(!p)return showError('compat-error','请先选对方的出生日期和时间。');
  showError('compat-error','');
  const partner=window.XuanzhiEngine.computeChart({name:$('p-name').value.trim()||'对方',gender:$('p-gender').value,mode:'solar',year:p.y,month:p.m,day:p.d,hour:p.hh,minute:p.mm,longitude:116.4,trueSolar:true,deductDst:true});
  const r=window.XuanzhiEngine.computeCompat(selfChart,partner);
  $('compat-result').innerHTML=`<div class="score">${r.score}<small style="font-size:18px"> 分 · 规则模型</small></div>
   <p class="empty">${selfChart.input.name} ${selfChart.pillars.map(x=>x.gz).join(' ')}<br>${partner.input.name} ${partner.pillars.map(x=>x.gz).join(' ')}</p>
   <h3>${r.advantage.tag}</h3><p class="empty">${r.advantage.body}</p>
   <h3>${r.conflict.tag}</h3><p class="empty">${r.conflict.body}</p>
   <div class="bars">${r.elements.map(e=>`<div class="bar"><span>${e.name}</span><div class="track"><div class="fill" style="width:${Math.max(e.a,e.b)}%"></div></div><span>${e.a}% / ${e.b}%</span></div>`).join('')}</div>`;
});
document.querySelectorAll('.zcell').forEach(cell=>{
  const now=new Date();const zy=(now.getMonth()===0||(now.getMonth()===1&&now.getDate()<4))?now.getFullYear()-1:now.getFullYear();
  const currentKey=['rat','ox','tiger','rabbit','dragon','snake','horse','goat','monkey','rooster','dog','pig'][((zy-4)%12+12)%12];
  const chosen=localStorage.getItem('xuanzhi.zodiac.v1')||currentKey;
  if(chosen===cell.dataset.zodiac){cell.classList.add('selected');document.getElementById('zodiac-note').textContent='当前显示：'+cell.textContent.trim()+(chosen===currentKey?'（今年生肖）':'（你的选择）');}
  cell.addEventListener('click',()=>{
    document.querySelectorAll('.zcell').forEach(c=>c.classList.toggle('selected',c===cell));
    localStorage.setItem('xuanzhi.zodiac.v1',cell.dataset.zodiac);
    $('zodiac-note').textContent='已选择：'+cell.textContent.trim()+'（只存本机）';
  });
});
$('btn-clear').addEventListener('click',()=>{
  localStorage.removeItem('xuanzhi.profile.v1');localStorage.removeItem('xuanzhi.zodiac.v1');
  selfChart=null;$('profile-pill').textContent='未填写生辰';$('clear-note').textContent='本机档案已清除。';
});
try{
  const saved=JSON.parse(localStorage.getItem('xuanzhi.profile.v1')||'null');
  if(saved?.entered&&saved.self){
    const s=saved.self;
    $('f-name').value=s.name||'';$('f-gender').value=s.gender;$('f-mode').value=s.mode;
    $('f-date').value=`${s.year}-${String(s.month).padStart(2,'0')}-${String(s.day).padStart(2,'0')}`;
    $('f-time').value=`${String(s.hour).padStart(2,'0')}:${String(s.minute).padStart(2,'0')}`;
    if(s.longitude)$('f-lon').value=s.longitude;
    selfChart=window.XuanzhiEngine.computeChart(s);
    $('profile-pill').textContent=s.name+' · '+selfChart.dayMaster.stem+selfChart.dayMaster.element;
    renderChart();renderTrend();
  }
}catch(e){/* 本地档案损坏时保持空状态 */}
