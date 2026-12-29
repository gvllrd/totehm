// The physical volume, its enlargement and the reader share this exact cover.
export const ORIGINS_COVER=Object.freeze({
 width:.7,height:.98,ratio:5/7,title:'ORIGINS',series:'wahigher',
 font:"Futura,'Futura PT',Jost,sans-serif",weight:400,ink:'#f2f2f5',intentions:0,neon:false
});
export function createOriginsCoverCanvas({onChange=()=>{}}={}){
 const canvas=document.createElement('canvas');
 canvas.width=1000;canvas.height=1400;
 const c=canvas.getContext('2d');
 const {title,series,font,weight,ink}=ORIGINS_COVER;
 const titleFont=`${weight} 128px ${font}`;
 let disposed=false;
 function draw(){
  if(disposed)return;
  const binding=c.createLinearGradient(0,0,canvas.width,0);
  binding.addColorStop(0,'#000');
  binding.addColorStop(.043,'#030303');
  binding.addColorStop(.18,'#0b0b0b');
  binding.addColorStop(.74,'#070707');
  binding.addColorStop(1,'#020202');
  c.fillStyle=binding;c.fillRect(0,0,canvas.width,canvas.height);
  const shade=c.createRadialGradient(520,580,180,520,580,840);
  shade.addColorStop(0,'#0000');shade.addColorStop(1,'#000b');
  c.fillStyle=shade;c.fillRect(0,0,canvas.width,canvas.height);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;
  c.font=titleFont;c.fillText(title,515,655);
  c.font=`${weight} 40px ${font}`;c.fillText(series,515,766);
  onChange(canvas);
 }
 draw();
 // Futura sur Apple, Jost ailleurs : la page qui porte la couverture déclare Jost.
 document.fonts?.load(titleFont,title+' '+series).then(draw,()=>{});
 return{canvas,diagnostics:()=>({sharedOriginal:true,intentions:0,neon:false,ratio:ORIGINS_COVER.ratio,font,weight,ink}),dispose(){disposed=true;}};
}
