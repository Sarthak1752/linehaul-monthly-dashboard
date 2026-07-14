const DATA = JSON.parse(document.getElementById('prepared-data').textContent);

const fmt = {
  usd: n => '$' + Number(n).toLocaleString('en-US', {minimumFractionDigits:0, maximumFractionDigits:0}),
  usd2: n => '$' + Number(n).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2}),
  usdK: n => '$' + (n/1000).toFixed(1) + 'K',
  num: n => Number(n).toLocaleString('en-US'),
  pct: n => Number(n).toFixed(1) + '%'
};

/* -------------------- Sidebar menu (mobile) -------------------- */
function openSidebar(){
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('backdrop').classList.add('show');
}
function closeSidebar(){
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('backdrop').classList.remove('show');
}
document.querySelectorAll('.nav-link').forEach(a=>a.addEventListener('click', closeSidebar));

/* -------------------- Fleet health gauge -------------------- */
(function gauge(){
  const score = DATA.health_score;
  const circumference = 2 * Math.PI * 40;
  const offset = circumference * (1 - score/100);
  const arc = document.getElementById('gaugeArc');
  arc.style.strokeDasharray = circumference;
  arc.style.strokeDashoffset = circumference;
  requestAnimationFrame(()=>{
    arc.style.transition = 'stroke-dashoffset 1s ease';
    arc.style.strokeDashoffset = offset;
  });
  document.getElementById('gaugeNum').textContent = score;
  const statusEl = document.getElementById('healthStatus');
  statusEl.textContent = DATA.health_label;
  const colorMap = {Excellent:'#22b573', Good:'#6a4cf0', Fair:'#f2994a', 'Needs Attention':'#e5586a'};
  statusEl.style.color = colorMap[DATA.health_label] || '#a9a3bd';
})();

/* -------------------- Mini sparkline helper -------------------- */
function drawSpark(canvas, values, color){
  new Chart(canvas, {
    type:'line',
    data:{
      labels: values.map((_,i)=>i),
      datasets:[{
        data: values, borderColor: color, borderWidth:2, pointRadius:0, tension:.35,
        fill:true, backgroundColor: hexToRgba(color,.10)
      }]
    },
    options:{
      responsive:true, maintainAspectRatio:false, animation:{duration:600},
      plugins:{legend:{display:false}, tooltip:{enabled:false}},
      scales:{x:{display:false}, y:{display:false}},
      elements:{point:{radius:0}}
    }
  });
}
function hexToRgba(hex, a){
  const c = hex.replace('#','');
  const r = parseInt(c.substring(0,2),16), g = parseInt(c.substring(2,4),16), b = parseInt(c.substring(4,6),16);
  return `rgba(${r},${g},${b},${a})`;
}

/* -------------------- KPI cards -------------------- */
const k = DATA.kpis;
const dailyGross = DATA.daily.map(d=>d.gross);
const dailyNet = DATA.daily.map(d=>d.net);

const kpiIcon = {
  dollar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
  settlement:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4M4 6v12c0 1.1.9 2 2 2h14v-4M18 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
  mile:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h4l3 8 4-16 3 8h4"/></svg>',
  margin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 5 5 19M9 6.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM20 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z"/></svg>',
  truck:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 3h13v13H1zM14 8h4l4 4v4h-8V8ZM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/></svg>',
  bank:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10h18M5 10v9M19 10v9M9 10v9M15 10v9M2 21h20M2 10l10-6 10 6"/></svg>'
};

const kpiCards = [
  {
    name:'Gross Revenue', icon:kpiIcon.dollar, colorClass:'ic-violet', color:'#6a4cf0',
    value: fmt.usd2(k.gross_revenue), caption:'7-day total', spark: dailyGross,
    badgeHtml: `<span class="kpi-badge up">▲ ${DATA.insights.half_delta_pct}% <span style="color:var(--text-faint);font-weight:500;">Thu–Sun vs Mon–Wed</span></span>`
  },
  {
    name:'Net Settlement', icon:kpiIcon.settlement, colorClass:'ic-orange', color:'#f2994a',
    value: fmt.usd2(k.net_settlement), caption:'After fuel & repair chargebacks', spark: dailyNet,
    badgeHtml: `<span class="kpi-badge up">▲ Net margin ${fmt.pct(k.net_margin_pct)}</span>`
  },
  {
    name:'Avg Revenue / Mile', icon:kpiIcon.mile, colorClass:'ic-blue', color:'#3f8ef0',
    value: '$' + k.rev_per_mile.toFixed(2), caption:'Fleet-wide average, 79,665 mi', spark:null,
    badgeHtml: `<span class="kpi-badge flat">Full-period metric</span>`
  },
  {
    name:'Net Margin', icon:kpiIcon.margin, colorClass:'ic-pink', color:'#ef5b8c',
    value: fmt.pct(k.net_margin_pct), caption:'Net settlement ÷ gross revenue', spark:null,
    badgeHtml: `<span class="kpi-badge flat">Fuel ${fmt.pct(k.fuel_pct_of_revenue)} · Repairs ${fmt.pct(k.repair_pct_of_revenue)}</span>`
  },
  {
    name:'Fleet Utilization', icon:kpiIcon.truck, colorClass:'ic-green', color:'#22b573',
    value: fmt.pct(DATA.fleet.utilization_pct), caption:`${DATA.fleet.active} of ${DATA.fleet.total_touched} trucks active`, spark:null,
    badgeHtml: `<span class="kpi-badge up">▲ ${DATA.fleet.active} active / ${DATA.fleet.nonrevenue} idle</span>`
  },
  {
    name:'Cash Balance', icon:kpiIcon.bank, colorClass:'ic-violet', color:'#6a4cf0',
    value:'—', caption:'Not captured in settlement CSVs', spark:null, placeholder:true,
    badgeHtml: `<span class="na-tag">Placeholder</span>`
  }
];

const kpiGrid = document.getElementById('kpiGrid');
kpiCards.forEach((c,i)=>{
  const div = document.createElement('div');
  div.className = 'kpi-card' + (c.placeholder ? ' placeholder' : '');
  div.innerHTML = `
    <div class="kpi-top">
      <div class="kpi-icon ${c.colorClass}">${c.icon}</div>
      <div class="kpi-name">${c.name}</div>
    </div>
    <div class="kpi-value">${c.value}</div>
    <div class="kpi-caption">${c.caption}</div>
    ${c.badgeHtml}
    ${c.spark ? `<canvas class="spark" id="spark${i}"></canvas>` : ''}
  `;
  kpiGrid.appendChild(div);
  if(c.spark) drawSpark(document.getElementById('spark'+i), c.spark, c.color);
});

/* -------------------- Revenue & Miles Trend (combo chart) -------------------- */
new Chart(document.getElementById('trendChart'), {
  data:{
    labels: DATA.daily.map(d=>d.date.slice(0,5)),
    datasets:[
      {
        type:'bar', label:'Gross Revenue', data: DATA.daily.map(d=>d.gross),
        backgroundColor:'#6a4cf0', borderRadius:6, maxBarThickness:30, yAxisID:'y'
      },
      {
        type:'line', label:'Miles', data: DATA.daily.map(d=>d.miles),
        borderColor:'#f2994a', backgroundColor:'#f2994a', borderWidth:2.5, pointRadius:3,
        pointBackgroundColor:'#f2994a', tension:.35, yAxisID:'y1'
      }
    ]
  },
  options:{
    responsive:true, maintainAspectRatio:false,
    interaction:{mode:'index', intersect:false},
    plugins:{
      legend:{position:'top', align:'end', labels:{boxWidth:8, boxHeight:8, usePointStyle:true, font:{size:11}}},
      tooltip:{
        callbacks:{
          label: ctx => ctx.dataset.label === 'Gross Revenue'
            ? ' Gross: ' + fmt.usd2(ctx.parsed.y)
            : ' Miles: ' + fmt.num(ctx.parsed.y)
        }
      }
    },
    scales:{
      x:{grid:{display:false}, ticks:{font:{size:10.5}, color:'#9698a8'}},
      y:{position:'left', grid:{color:'#f0f0f6'}, ticks:{font:{size:10}, color:'#9698a8', callback:v=>'$'+(v/1000)+'K'}},
      y1:{position:'right', grid:{display:false}, ticks:{font:{size:10}, color:'#9698a8', callback:v=>(v/1000)+'K'}}
    }
  }
});

/* -------------------- Revenue Composition (lane donut) -------------------- */
const laneColors = ['#6a4cf0','#3f8ef0','#22b573','#f2994a','#ef5b8c','#a996f7','#d7d5e8'];
const laneLabels = DATA.lanes.top.map(r=>r.lane).concat(['Other lanes']);
const laneValues = DATA.lanes.top.map(r=>r.revenue).concat([DATA.lanes.other]);
new Chart(document.getElementById('laneDonut'), {
  type:'doughnut',
  data:{ labels: laneLabels, datasets:[{data: laneValues, backgroundColor: laneColors, borderWidth:0, cutout:'72%'}] },
  options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false},
    tooltip:{callbacks:{label: ctx => ` ${ctx.label}: ${fmt.usd2(ctx.parsed)}`}} } }
});
const laneLegend = document.getElementById('laneLegend');
laneLabels.forEach((l,i)=>{
  const pct = (laneValues[i]/k.gross_revenue*100).toFixed(1);
  laneLegend.innerHTML += `<div class="legend-row">
    <span class="legend-dot" style="background:${laneColors[i]}"></span>
    <span class="legend-label">${l}</span>
    <span class="legend-pct">${pct}%</span>
  </div>`;
});

/* -------------------- Chargeback Breakdown (expense donut) -------------------- */
const expColors = ['#f2994a','#e5586a'];
const expLabels = ['Fuel','Repairs'];
const expValues = [DATA.chargebacks.fuel, DATA.chargebacks.repair];
new Chart(document.getElementById('expenseDonut'), {
  type:'doughnut',
  data:{ labels: expLabels, datasets:[{data: expValues, backgroundColor: expColors, borderWidth:0, cutout:'72%'}] },
  options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false},
    tooltip:{callbacks:{label: ctx => ` ${ctx.label}: ${fmt.usd2(ctx.parsed)}`}} } }
});
const expenseLegend = document.getElementById('expenseLegend');
expLabels.forEach((l,i)=>{
  const pct = (expValues[i]/DATA.chargebacks.total*100).toFixed(1);
  expenseLegend.innerHTML += `<div class="legend-row">
    <span class="legend-dot" style="background:${expColors[i]}"></span>
    <span class="legend-label">${l}</span>
    <span class="legend-val">${fmt.usd(expValues[i])}</span>
    <span class="legend-pct">${pct}%</span>
  </div>`;
});
expenseLegend.innerHTML += `<div class="legend-row" style="border-top:1px dashed var(--border);padding-top:8px;margin-top:2px;align-items:flex-start;">
    <span class="legend-dot" style="background:#d7d5e8;margin-top:4px;"></span>
    <span class="legend-label" style="white-space:normal;overflow:visible;text-overflow:clip;line-height:1.4;">Tolls / D&amp;H are a revenue add-on, not a chargeback — excluded here</span>
  </div>`;

/* -------------------- Financial Summary list -------------------- */
const finList = document.getElementById('finList');
const finRows = [
  {lbl:'Gross Revenue', val: fmt.usd2(k.gross_revenue), delta:'▲ 7-day total', dcls:'flat'},
  {lbl:'Net Settlement', val: fmt.usd2(k.net_settlement), delta:`▲ ${fmt.pct(k.net_margin_pct)} margin`, dcls:'up'},
  {lbl:'Fuel Cost', val: fmt.usd2(k.fuel_cost_total), delta:`${fmt.pct(k.fuel_pct_of_revenue)} of revenue`, dcls:'flat'},
  {lbl:'Repair Cost', val: fmt.usd2(k.repair_cost_total), delta:`${fmt.pct(k.repair_pct_of_revenue)} of revenue`, dcls:'flat'},
  {lbl:'Avg Revenue / Mile', val: '$'+k.rev_per_mile.toFixed(2), delta:'fleet avg', dcls:'flat'},
  {lbl:'Avg Fuel Price / Gal', val: '$'+k.avg_fuel_price_per_gal.toFixed(2), delta:'', dcls:'flat'},
  {lbl:'Cash Balance', val:'—', delta:'Placeholder', dcls:'flat', section:true},
  {lbl:'DSCR', val:'—', delta:'Placeholder', dcls:'flat'},
  {lbl:'Accounts Receivable', val:'—', delta:'Placeholder', dcls:'flat'}
];
finRows.forEach(r=>{
  finList.innerHTML += `<div class="fin-row${r.section?' section-break':''}">
    <span class="lbl">${r.lbl}</span>
    <span class="val-wrap"><span class="val">${r.val}</span>
    ${r.delta ? `<span class="delta" style="color:${r.dcls==='up'?'#22b573':r.dcls==='down'?'#e5586a':'#9698a8'}">${r.delta}</span>` : ''}
    </span>
  </div>`;
});

/* -------------------- Gross-to-Net Waterfall -------------------- */
(function waterfall(){
  const gross = k.gross_revenue;
  const fuel = k.fuel_cost_total;
  const repair = k.repair_cost_total;
  const net = k.net_settlement;
  const afterFuel = gross - fuel;
  const afterRepair = afterFuel - repair;

  const labels = ['Gross Revenue','Fuel','Repairs','Net Settlement'];
  // stacked bars: [invisible base, visible segment]
  const base = [0, afterFuel, afterRepair, 0];
  const seg  = [gross, fuel, repair, net];
  const colors = ['#6a4cf0','#f2994a','#e5586a','#22b573'];

  new Chart(document.getElementById('waterfallChart'), {
    type:'bar',
    data:{
      labels,
      datasets:[
        {label:'base', data:base, backgroundColor:'rgba(0,0,0,0)', stack:'s'},
        {label:'value', data:seg, backgroundColor:colors, borderRadius:6, stack:'s', maxBarThickness:60}
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{
        legend:{display:false},
        tooltip:{
          callbacks:{
            title: items => items[0].label,
            label: ctx => ctx.dataset.label==='value' ? ' ' + fmt.usd2(ctx.parsed.y) : null,
            filter: item => item.dataset.label === 'value'
          }
        }
      },
      scales:{
        x:{grid:{display:false}, ticks:{font:{size:10.5}, color:'#9698a8'}},
        y:{grid:{color:'#f0f0f6'}, ticks:{font:{size:10}, color:'#9698a8', callback:v=>'$'+(v/1000)+'K'}}
      }
    }
  });
})();

/* -------------------- Fleet Overview donut -------------------- */
const fleetColors = ['#22b573','#e5586a'];
new Chart(document.getElementById('fleetDonut'), {
  type:'doughnut',
  data:{ labels:['Active','Non-Revenue'], datasets:[{data:[DATA.fleet.active, DATA.fleet.nonrevenue], backgroundColor: fleetColors, borderWidth:0, cutout:'72%'}] },
  options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{display:false} } }
});
document.getElementById('fleetTotalTxt').textContent = DATA.fleet.total_touched;
const fleetLegend = document.getElementById('fleetLegend');
fleetLegend.innerHTML = `
  <div class="legend-row"><span class="legend-dot" style="background:${fleetColors[0]}"></span>
    <span class="legend-label">Active (ran trips)</span><span class="legend-val">${DATA.fleet.active}</span></div>
  <div class="legend-row"><span class="legend-dot" style="background:${fleetColors[1]}"></span>
    <span class="legend-label">Non-revenue (0 trips)</span><span class="legend-val">${DATA.fleet.nonrevenue}</span></div>
`;

/* -------------------- Operational Efficiency -------------------- */
const effList = document.getElementById('effList');
const effItems = [
  {lbl:'Fleet Utilization', val: DATA.fleet.utilization_pct, max:100, unit:'%', color:'#22b573'},
  {lbl:'Net Margin', val: k.net_margin_pct, max:100, unit:'%', color:'#6a4cf0'},
  {lbl:'On-Time Performance', val:null, unit:'%', color:'#3f8ef0', placeholder:true},
  {lbl:'Empty Miles %', val:null, unit:'%', color:'#f2994a', placeholder:true},
];
effItems.forEach(it=>{
  const pctWidth = it.placeholder ? 0 : Math.min(100, (it.val/it.max*100));
  effList.innerHTML += `<div class="eff-item">
    <div class="eff-top"><span class="lbl">${it.lbl}</span>
      <span class="val">${it.placeholder ? 'No data' : it.val.toFixed(1)+it.unit}</span></div>
    <div class="eff-bar"><div style="width:${pctWidth}%;background:${it.placeholder ? '#e7e8f1' : it.color};"></div></div>
  </div>`;
});
effList.innerHTML += `
  <div class="eff-item"><div class="eff-top"><span class="lbl">Runs Completed</span><span class="val">${fmt.num(DATA.ops.total_trips)}</span></div></div>
  <div class="eff-item" style="margin-bottom:0;"><div class="eff-top"><span class="lbl">Cost per Run</span><span class="val">$${DATA.ops.cost_per_run.toFixed(2)}</span></div></div>
  <div class="eff-score">
    <div class="eff-score-badge">${DATA.health_score}</div>
    <div class="eff-score-text"><b>Efficiency Score</b><span>Illustrative composite, based on margin &amp; utilization</span></div>
  </div>
`;

/* -------------------- Highlights & Outlook -------------------- */
const hiList = document.getElementById('hiList');
const ins = DATA.insights;
const highlights = [
  `Gross revenue reached ${fmt.usd2(k.gross_revenue)} across ${fmt.num(k.total_trips)} trips and ${fmt.num(k.total_miles)} miles.`,
  `Revenue accelerated through the week — Thu–Sun averaged ${ins.half_delta_pct}% more gross revenue per day than Mon–Wed.`,
  `Truck ${ins.top_vehicle.id} was the top-earning vehicle at ${fmt.usd2(ins.top_vehicle.revenue)}, driven by ${ins.top_driver.name.split(',')[0]}.`,
  `Lane ${ins.top_lane.lane} was the busiest corridor, generating ${fmt.usd2(ins.top_lane.revenue)}.`,
  `Fuel averaged $${ins.fuel_price_per_gal.toFixed(2)}/gal across ${fmt.num(k.total_gallons)} gallons purchased.`
];
highlights.forEach(h=>{ hiList.innerHTML += `<li>${h}</li>`; });

document.getElementById('outlookText').textContent =
  `Momentum built steadily through the settlement week, with the back half outperforming the front half by ` +
  `${ins.half_delta_pct}%. Net margin held at ${fmt.pct(k.net_margin_pct)} with fuel as the dominant cost driver ` +
  `(${fmt.pct(k.fuel_pct_of_revenue)} of revenue). Only one of ${DATA.fleet.total_touched} trucks logged zero trips ` +
  `this period — worth a quick check on vehicle ${DATA.fleet.nonrevenue_ids[0]}. Connect a live settlement feed to ` +
  `extend this view beyond a single week and unlock month-over-month trending.`;
