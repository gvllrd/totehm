/* ══ LA TUILE D’AJOUT ET LA POSITION — tools/spot_front.js ══ */
function toucheAjoutSpot(){
  return '<button type="button" class="tl tl-add" data-nspot="" aria-label="Add a spot to grind">'
    +'<span class="tl-add-plus" aria-hidden="true">+</span><span class="tl-add-title">Add a spot<br>to grind</span></button>';
}
function geometrieSpot(w,h,bas){
  const haut=118, place=(h-haut-bas)/2;
  return {cx:w/2,cy:haut+place,R0:Math.max(60,Math.min(w*.43,place*.94))};
}
function positionToucheSpot({cx,cy,R0},w,h){
  return {x:Math.round(Math.min(w-30,cx+R0*.74+12)),y:Math.round(Math.min(h-30,cy+R0*.74+12))};
}
/* ══ fin LA TUILE D’AJOUT ET LA POSITION ══ */
