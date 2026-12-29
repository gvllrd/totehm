/* ══ Corps natif de l’élément artistique ══ */
const TOTEHM_ELEMENT=(()=>{
const marks={fight:['Fight','#E24B4A','BODY'],flow:['Flow','#e48b31','BODY'],enrich:['Enrich','#fcbe21','MENTAL'],love:['Love','#639922','SPIRIT'],
  express:['Express','#1D9E75','SOUL'],focus:['Focus','#378ADD','MENTAL'],celebrate:['Celebrate','#7F77DD','SOUL']};
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function render(o){
  const ints=(o.is||[]).filter(i=>marks[i]);
  const tick=ints.map(i=>'<i style="background:'+marks[i][1]+'"></i>').join('');
  const i0=ints[0];
  return (tick?'<span class="tick">'+tick+'</span>':'')+'<div class="nm">'+esc(o.text)+'</div>'
    +(i0?'<div class="sb"><span style="color:'+marks[i0][1]+';font-weight:700">'+marks[i0][0]+'</span><span>'+marks[i0][2]+'</span></div>':'');
}
const DC_MI={habits:'',objectives:'o',repulsions:'r',stories:'w',visions:'v'};
const DC_MW={habits:'action',objectives:'objective',repulsions:'repulsion',stories:'learned from',visions:'vision'};
function groups(matter){
  return Object.entries(matter||{}).filter(([,items])=>Array.isArray(items)&&items.length).map(([key,items])=>{
    const view=key==='wisdom'?'stories':key;
    if(!Object.hasOwn(DC_MW,view))return '';
    return '<div class="dc-grp"><span class="grp-label">'+DC_MW[view]+'</span>'
      +items.map(item=>'<span class="dc-mi '+DC_MI[view]+'">'+esc(item?.text)+'</span>').join('')+'</div>';
  }).join('');
}
function selected(items){
  const matter=Object.create(null);
  for(const item of items)(matter[item.kind]??=[]).push(item);
  return groups(matter);
}
return {render,groups,selected};
})();
/* ══ fin Corps natif de l’élément artistique ══ */
