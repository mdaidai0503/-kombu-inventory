/* Reversible cancellation for manual inventory in/out records. */
(function(){
  'use strict';

  const configs = [
    { key:'kushiro', state:()=>state, save:()=>save(), logs:()=>logs(), home:()=>home(), shipment:id=>shipmentDetail(id), matrix:'matrix', totals:['total','available','stockAvailableForShipment'] },
    { key:'hidaka', state:()=>hState, save:()=>hSave(), logs:()=>hLogs(), home:()=>hHome(), shipment:id=>hShipDetail(id), matrix:'hMatrix', totals:['hTotal','hAvail'] },
    { key:'nemuro', state:()=>nState, save:()=>nSave(), logs:()=>nLogs(), home:()=>nHome(), shipment:id=>nShipDetail(id), matrix:'nMatrix', totals:['nTotal','nAvail'] },
    { key:'sanmae', state:()=>smState, save:()=>smSave(), logs:()=>smLogs(), home:()=>smHome(), shipment:id=>smShipDetail(id), matrix:'smMatrix', totals:['smTotal','smAvail'] }
  ];

  for(const c of configs){
    for(const name of [c.matrix,...c.totals]){
      if(typeof window[name]!=='function')continue;
      const original=window[name];
      window[name]=function(){
        const s=c.state(), records=s.records;
        s.records=records.filter(r=>!r._inventoryCancelledAt);
        try{return original.apply(this,arguments)}finally{s.records=records}
      };
    }
  }

  function escText(v){return typeof esc==='function'?esc(v??''):String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function eligible(r){return !r._shipment&&!String(r.memo||'').startsWith('\u51fa\u8377\u6307\u793a ')}
  function render(c){
    const s=c.state();
    const shipmentRows=c.key==='kushiro'?v112ShipmentHistoryRowsKushiro():c.key==='hidaka'?v112ShipmentHistoryRowsHidaka():c.key==='nemuro'?v112ShipmentHistoryRowsNemuro():v112ShipmentHistoryRowsSanmae();
    const all=[...s.records,...shipmentRows];
    all.sort((a,b)=>Number(!!a._inventoryCancelledAt)-Number(!!b._inventoryCancelledAt)||String(b.date||'').localeCompare(String(a.date||'')));
    const headers=c.key==='hidaka'?['\u65e5\u4ed8','\u533a\u5206','\u5e74\u7523','\u7523\u5730','\u533a\u5206','\u7b49\u7d1a','\u6570\u91cf','\u5099\u8003','\u72b6\u614b','\u64cd\u4f5c']:['\u65e5\u4ed8','\u533a\u5206','\u5e74\u7523','\u6f01\u5354','\u533a\u5206','\u7b49\u7d1a','\u7d30\u5206\u985e','\u6570\u91cf','\u5099\u8003','\u72b6\u614b','\u64cd\u4f5c'];
    const fields=c.key==='hidaka'?['date','type','year','location','section','grade','qty','memo']:['date','type','year','coop','season','group','item','qty','memo'];
    const rows=all.map(r=>{
      const cancelled=!!r._inventoryCancelledAt;
      const values=fields.map(f=>f==='type'?(r.type==='in'?'\u5165\u5eab':r._shipment?'\u51fa\u5eab\uff08\u51fa\u8377\u6307\u793a\uff09':'\u51fa\u5eab'):f==='year'?escText(r.year||''):f==='qty'?(typeof fmt==='function'?fmt(r.qty):escText(r.qty)):escText(r[f]||'')).map((v,i)=>`<td>${i===1&&cancelled?`${v}<br><span class="irc-cancelled-label">\u53d6\u6d88\u6e08</span>`:v}</td>`).join('');
      let action='';
      if(r._shipment)action=`<button type="button" class="mini" data-irc-open="${escText(r.shipmentId)}">\u51fa\u8377\u6307\u793a\u3092\u958b\u304f</button>`;
      else if(eligible(r))action=cancelled?`<button type="button" class="mini" data-irc-restore="${escText(r.id)}">\u53d6\u6d88\u3092\u623b\u3059</button>`:`<button type="button" class="mini danger" data-irc-cancel="${escText(r.id)}">\u53d6\u6d88</button>`;
      return `<tr${cancelled?' class="irc-cancelled-row"':''}>${values}<td>${cancelled?`\u53d6\u6d88\u6e08\uff08${escText(String(r._inventoryCancelledAt).slice(0,10))}\uff09`:''}</td><td>${action}</td></tr>`;
    }).join('');
    const product=c.key==='kushiro'?'\u91e7\u8def\u7523\u6606\u5e03':c.key==='hidaka'?'\u65e5\u9ad8\u6606\u5e03':c.key==='nemuro'?'\u6839\u5ba4\u7523\u6606\u5e03':'\u91e7\u8def\u68f9\u524d\u6606\u5e03';
    app.innerHTML=`<section class="card"><h2>${product} \u5165\u51fa\u5eab\u5c65\u6b74</h2><input class="search" id="ircSearch" placeholder="\u5e74\u7523\u30fb\u65e5\u4ed8\u30fb\u7523\u5730\u30fb\u533a\u5206\u30fb\u54c1\u76ee\u30fb\u5099\u8003\u3067\u691c\u7d22"><div class="tablewrap"><table class="irc-table"><thead><tr>${headers.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="empty">\u5c65\u6b74\u306f\u3042\u308a\u307e\u305b\u3093</td></tr>`}</tbody></table></div><div class="note" style="margin-top:10px">\u53d6\u6d88\u3057\u305f\u8a18\u9332\u306f\u5c65\u6b74\u306b\u6b8b\u308a\u3001\u5728\u5eab\u8a08\u7b97\u304b\u3089\u9664\u5916\u3055\u308c\u307e\u3059\u3002\u53d6\u6d88\u6e08\u306e\u8a18\u9332\u306f\u300c\u53d6\u6d88\u3092\u623b\u3059\u300d\u3067\u5fa9\u5143\u3067\u304d\u307e\u3059\u3002</div><button class="btn secondary" id="ircBack" style="margin-top:12px">\u623b\u308b</button></section>`;
    const q=document.getElementById('ircSearch');
    q.oninput=()=>{const t=q.value.trim().toLowerCase();app.querySelectorAll('.irc-table tbody tr').forEach(tr=>tr.style.display=tr.textContent.toLowerCase().includes(t)?'':'none')};
    document.getElementById('ircBack').onclick=c.home;
    app.querySelector('.irc-table tbody').onclick=e=>{
      const open=e.target.closest('[data-irc-open]'),cancel=e.target.closest('[data-irc-cancel]'),restore=e.target.closest('[data-irc-restore]');
      if(open)return c.shipment(open.dataset.ircOpen);
      if(cancel){
        const r=s.records.find(x=>String(x.id)===cancel.dataset.ircCancel);
        if(!r||!eligible(r)||r._inventoryCancelledAt)return;
        if(!confirm(`${r.type==='in'?'\u5165\u5eab':'\u51fa\u5eab'} ${fmt(r.qty)} \u306e\u8a18\u9332\u3092\u53d6\u308a\u6d88\u3057\u307e\u3059\u304b\uff1f\n\u53d6\u6d88\u8a18\u9332\u306f\u5c65\u6b74\u306b\u6b8b\u308a\u3001\u5728\u5eab\u304b\u3089\u5dee\u3057\u5f15\u304b\u308c\u307e\u3059\u3002`))return;
        r._inventoryCancelledAt=new Date().toISOString();c.save();c.logs();return;
      }
      if(restore){
        const r=s.records.find(x=>String(x.id)===restore.dataset.ircRestore);
        if(!r||!r._inventoryCancelledAt)return;
        if(!confirm('\u3053\u306e\u8a18\u9332\u306e\u53d6\u6d88\u3092\u623b\u3057\u3001\u5728\u5eab\u306b\u518d\u53cd\u6620\u3057\u307e\u3059\u304b\uff1f'))return;
        delete r._inventoryCancelledAt;c.save();c.logs();
      }
    };
  }

  for(const c of configs)window[c.key==='kushiro'?'logs':c.key==='hidaka'?'hLogs':c.key==='nemuro'?'nLogs':'smLogs']=()=>render(c);
  const style=document.createElement('style');
  style.textContent='.irc-table{min-width:1000px}.irc-table th,.irc-table td{vertical-align:middle}.irc-cancelled-row{background:#fff5f4;color:#687386}.irc-cancelled-label{display:inline-block;padding:2px 6px;border-radius:999px;background:#fee4e2;color:#b42318;font-size:11px;font-weight:800}';
  document.head.appendChild(style);
})();

