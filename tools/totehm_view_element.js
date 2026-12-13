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
return {render};
})();
/* ══ fin Corps natif de l’élément artistique ══ */
