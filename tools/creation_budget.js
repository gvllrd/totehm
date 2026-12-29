/* ══ Budgets artistiques ══ */
const CREATION_BUDGET=(()=>{
  // Cents. Contract checked against totehmization_minimum in the SQL tests.
  const minimum=Object.freeze({streetwear:30000,luxury:50000,artwork:150000});
  const euros=kind=>'€'+(minimum[kind]/100).toLocaleString('en');
  const from=kind=>'From '+euros(kind);
  const error=kind=>'Enter a budget of at least '+euros(kind)+'.';
  function parse(kind,raw){
    const m=/^(\d+)(?:[.,](\d{1,2}))?$/.exec(raw.trim());
    if(!m) return null;
    const cents=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'));
    return Number.isSafeInteger(cents)&&cents>=minimum[kind]?cents:null;
  }
  return {minimum,from,error,parse};
})();
document.querySelectorAll('[data-minimum]').forEach(el=>el.textContent=CREATION_BUDGET.from(el.dataset.minimum));
/* ══ fin Budgets artistiques ══ */
