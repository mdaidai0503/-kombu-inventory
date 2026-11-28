/* Reversible cancellation for manual inventory in/out records. */
(function(){
  'use strict';

  const configs = [
    { key:'kushiro', state:()=>state, save:()=>save(), logs:()=>logs(), home:()=>home(), shipment:(id)=>shipmentDetail(id), matrix:'matrix', totals:['total','available','stockAvailableForShipment'], fields:['year','coop','season','group','item'] },
    { key:'hidaka', state:()=>hState, save:()=>hSave(), logs:()=>hLogs(), home:()=>hHome(), shipment:(id)=>hShipDetail(id), matrix:'hMatrix', totals:['hTotal','hAvail'], fields:['year','location','section','grade'] },
    { key:'nemuro', state:()=>nState, save:()=>nSave(), logs:()=>nLogs(), home:()=>nHome(), shipment:(id)=>nShipDetail(id), matrix:'nMatrix', totals:['nTotal','nAvail'], fields:['year','coop','season','group','item'] },
    { key:'sanmae', state:()=>smState, save:()=>smSave(), logs:()=>smLogs(), home:()=>smHome(), shipment:(id)=>smShipDetail(id), matrix:'smMatrix', totals:['smTotal','smAvail'], fields:['year','coop','season','group','item'] }
  ];

  for(const c of configs){
    for(const name of [c.matrix,...c.totals]){
      if(typeof window[name]!=='function')continue;
      const original=window[name];
      window[name]=function(){
        const args=arguments;
        const s=c.state(), records=s.records;
        s.records=records.filter(r=>!r._inventoryCancelledAt);
        try{return original.apply(this,args)}finally{s.records=records}
      };
    }
  }

  function escText(v){return typeof esc==='function'?esc(v??''):String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function eligible(r){return !r._shipment&&!String(r.memo||'').startsWith('�o�׎w�� ')}
  function render(c){
    const s=c.state(), all=[...s.records,...(c.key==='kushiro'?v112ShipmentHistoryRowsKushiro():c.key==='hidaka'?v112ShipmentHistoryRowsHidaka():c.key==='nemuro'?v112ShipmentHistoryRowsNemuro():v112ShipmentHistoryRowsSanmae())];
    all.sort((a,b)=>Number(!!a._inventoryCancelledAt)-Number(!!b._inventoryCancelledAt)||String(b.date||'').localeCompare(String(a.date||'')));
    const headers=c.key==='hidaka'?['���t','�敪','�N�Y','�Y�n','�敪','����','����','���l','���','����']:['���t','�敪','�N�Y','����','�敪','����','�ו���','����','���l','���','����'];
    const fields=c.key==='hidaka'?['date','type','year','location','section','grade','qty','memo']:['date','type','year','coop','season','group','item','qty','memo'];
    const rows=all.map(r=>{
      const cancelled=!!r._inventoryCancelledAt;
      const values=fields.map(f=>f==='type'?(r.type==='in'?'����':r._shipment?'�o�Ɂi�o�׎w���j':'�o��'):f==='year'?escText(r.year||''):f==='qty'?(typeof fmt==='function'?fmt(r.qty):escText(r.qty)):escText(r[f]||'')).map((v,i)=>`<td>${i===1&&cancelled?`${v}<br><span class="irc-cancelled-label">�����</span>`:v}</td>`).join('');
      let action='';
      if(r._shipment) action=`<button type="button" class="mini" data-irc-open="${escText(r.shipmentId)}">�o�׎w�����J��</button>`;
      else if(eligible(r)) action=cancelled?`<button type="button" class="mini" data-irc-restore="${escText(r.id)}">�����߂�</button>`:`<button type="button" class="mini danger" data-irc-cancel="${escText(r.id)}">���</button>`;
      return `<tr${cancelled?' class="irc-cancelled-row"':''}>${values}<td>${cancelled?`����ρi${escText(String(r._inventoryCancelledAt).slice(0,10))}�j`:''}</td><td>${action}</td></tr>`;
    }).join('');
    app.innerHTML=`<section class="card"><h2>${c.key==='kushiro'?'���H�Y���z':c.key==='hidaka'?'�������z':c.key==='nemuro'?'�����Y���z':'���H���O���z'} ���o�ɗ���</h2><input class="search" id="ircSearch" placeholder="�N�Y�E���t�E�Y�n�E�敪�E�i�ځE���l�Ō���"><div class="tablewrap"><table class="irc-table"><thead><tr>${headers.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${headers.length}" class="empty">�����͂���܂���</td></tr>`}</tbody></table></div><div class="note" style="margin-top:10px">��������L�^�͗����Ɏc��A�݌Ɍv�Z���珜�O����܂��B����ς̋L�^�́u�����߂��v�ŕ����ł��܂��B</div><button class="btn secondary" id="ircBack" style="margin-top:12px">�߂�</button></section>`;
    const q=document.getElementById('ircSearch');
    q.oninput=()=>{const t=q.value.trim().toLowerCase();app.querySelectorAll('.irc-table tbody tr').forEach(tr=>tr.style.display=tr.textContent.toLowerCase().includes(t)?'':'none')};
    document.getElementById('ircBack').onclick=c.home;
    app.querySelector('.irc-table tbody').onclick=e=>{
      const open=e.target.closest('[data-irc-open]');
      const cancel=e.target.closest('[data-irc-cancel]');
      const restore=e.target.closest('[data-irc-restore]');
      if(open)return c.shipment(open.dataset.ircOpen);
      if(cancel){
        const r=s.records.find(x=>String(x.id)===cancel.dataset.ircCancel);
        if(!r||!eligible(r)||r._inventoryCancelledAt)return;
        if(!confirm(`${r.type==='in'?'����':'�o��'} ${fmt(r.qty)} �̋L�^���������܂����H\n����L�^�͗����Ɏc��A�݌ɂ��獷��������܂��B`))return;
        r._inventoryCancelledAt=new Date().toISOString();c.save();c.logs();return;
      }
      if(restore){
        const r=s.records.find(x=>String(x.id)===restore.dataset.ircRestore);
        if(!r||!r._inventoryCancelledAt)return;
        if(!confirm('���̋L�^�̎����߂��A�݌ɂɍĔ��f���܂����H'))return;
        delete r._inventoryCancelledAt;c.save();c.logs();
      }
    };
  }

  for(const c of configs)window[c.key==='kushiro'?'logs':c.key==='hidaka'?'hLogs':c.key==='nemuro'?'nLogs':'smLogs']=()=>render(c);
  const style=document.createElement('style');style.textContent='.irc-table{min-width:1000px}.irc-table th,.irc-table td{vertical-align:middle}.irc-cancelled-row{background:#fff5f4;color:#687386}.irc-cancelled-label{display:inline-block;padding:2px 6px;border-radius:999px;background:#fee4e2;color:#b42318;font-size:11px;font-weight:800}.irc-cancelled-row td{text-decoration-color:#cbd5e1}';document.head.appendChild(style);
})();

