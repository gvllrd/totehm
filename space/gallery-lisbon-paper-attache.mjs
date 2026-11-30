import * as T from './vendor/three-0.180.0.mjs';

function engravingCanvas(width,height){
 const canvas=globalThis.document?.createElement('canvas');
 if(!canvas)return null;
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d');
 return context?{canvas,context}:null;
}

function grainTexture(texture,anisotropy){
 const surface=engravingCanvas(256,256);
 if(!surface)return null;
 const {canvas,context}=surface,image=context.createImageData(canvas.width,canvas.height);
 let seed=47;
 for(let offset=0;offset<image.data.length;offset+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const x=offset/4%canvas.width, y=Math.floor(offset/4/canvas.width);
  const height=118+32*Math.sin(x*.57+y*.21)*Math.sin(y*.41-x*.17)+(seed>>>27);
  image.data[offset]=image.data[offset+1]=image.data[offset+2]=height;
  image.data[offset+3]=255;
 }
 context.putImageData(image,0,0);
 const grain=texture(new T.CanvasTexture(canvas));
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(3,3);grain.anisotropy=anisotropy;
 return grain;
}

function paintEmbroidery(context,image){
 const badge=engravingCanvas(600,200);
 if(!badge||!image?.naturalWidth)return false;
 const stitch=badge.context;
 stitch.drawImage(image,0,0,600,200);
 stitch.globalCompositeOperation='source-atop';
 for(const [offset,color] of [[0,'rgba(246,225,192,.23)'],[2,'rgba(13,13,29,.23)']]){
  stitch.beginPath();
  for(let x=-200;x<600;x+=5){stitch.moveTo(x+offset,200);stitch.lineTo(x+146+offset,0);}
  stitch.lineWidth=1.3;stitch.strokeStyle=color;stitch.stroke();
 }
 context.shadowColor='#09070a';context.shadowBlur=9;context.shadowOffsetY=4;
 context.drawImage(badge.canvas,65,192,490,490/3);
 context.shadowColor='transparent';
 return true;
}

export function createLisbonPaperAttache(parent,{layout,casePositions,top,roundedRectangle,geometry,material,texture,mesh,anisotropy}){
 const {position:[x,z],size:[width,depth],lidHeight,cradleHeight}=layout;
 const root=new T.Group();
 root.name='Totehmpaper atelier — leather presentation attaché';root.position.set(x,top,z);parent.add(root);
 const grain=grainTexture(texture,anisotropy);
 const leather=material(new T.MeshStandardMaterial({color:0x261615,roughness:.52,bumpMap:grain,bumpScale:.0015}));
 const piping=material(new T.MeshStandardMaterial({color:0x563125,roughness:.52,bumpMap:grain,bumpScale:.0009}));
 const velvet=material(new T.MeshStandardMaterial({color:0x362621,roughness:.96}));
 const suede=material(new T.MeshStandardMaterial({color:0x625047,roughness:.87,bumpMap:grain,bumpScale:.0007}));
 const brass=material(new T.MeshStandardMaterial({color:0xbc9863,roughness:.32,metalness:.67}));
 const thread=material(new T.LineBasicMaterial({color:0xc2966f}));

 function shell(w,h,round,thickness,bevel,finish,position,name,host){
  return mesh(geometry(new T.ExtrudeGeometry(roundedRectangle(w,h,round),{
   depth:thickness,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:10
  })),finish,position,name,host);
 }
 function stitches(w,h,radius,z,host){
  const edge=roundedRectangle(w,h,radius),points=[];
  const length=edge.getLength();
  for(let i=0;i<length;i+=.008){
   for(const distance of [i,Math.min(i+.0048,length)]){
    const p=edge.getPointAt(distance/length);points.push(new T.Vector3(p.x,p.y,z));
   }
  }
  const seam=new T.LineSegments(geometry(new T.BufferGeometry().setFromPoints(points)),thread);
  seam.name='Individual saddle stitches';host.add(seam);
 }
 const base=new T.Group();base.rotation.x=-Math.PI/2;root.add(base);
 const body=shell(width,depth,.036,.049,.009,leather,[0,0,.009],'Rounded leather attaché body',base);
 shell(width-.015,depth-.015,.030,.008,.004,piping,[0,0,.053],'Hand-finished rolled leather rim',base);
 shell(width-.038,depth-.036,.026,.003,.002,velvet,[0,0,.063],'Dark velvet fitted interior',base);
 stitches(width-.024,depth-.024,.032,.066,base);

 for(const {position:[px,pz]} of casePositions){
  shell(.142,.122,.018,.011,.003,suede,[px-x,z-pz,cradleHeight-.014],
   'Fitted suede cradle for one original glass case',base);
 }

 const lid=new T.Group();
 lid.name='Leather lid held open by brass hinges';
 lid.position.set(0,.065,-depth/2+.015);lid.rotation.x=-.35;root.add(lid);
 const lidFace=[0,lidHeight/2,0];
 const lidShell=shell(width,lidHeight,.035,.014,.008,leather,[0,lidFace[1],-.011],'Rigid leather lid',lid);
 shell(width-.026,lidHeight-.024,.029,.003,.003,piping,[0,lidFace[1],.011],'Raised saddle-stitched leather lining',lid);
 const seam=new T.Group();seam.position.y=lidFace[1];lid.add(seam);
 stitches(width-.039,lidHeight-.036,.027,.018,seam);

 const design=engravingCanvas(1024,540);
 let embroidered=false,designMap=null;
 if(design){
  designMap=texture(new T.CanvasTexture(design.canvas));designMap.anisotropy=anisotropy;designMap.colorSpace=T.SRGBColorSpace;
  const paint=material(new T.MeshStandardMaterial({color:0xffffff,map:designMap,alphaTest:.08,roughness:.77}));
  const plate=geometry(new T.PlaneGeometry(width-.055,lidHeight-.053));
  mesh(plate,paint,[0,lidFace[1],.0185],'Higher embroidery in the lid',lid);
  const rear=mesh(plate,paint,[0,lidFace[1],-.0195],'Higher embroidery on the exterior',lid);
  rear.rotation.y=Math.PI;
 }
 for(const hingeX of [-width*.31,width*.31]){
  const pin=mesh(geometry(new T.CylinderGeometry(.009,.009,.060,14)),brass,[hingeX,.064,-depth/2+.015],'Brushed brass lid hinge',root);
  pin.rotation.z=Math.PI/2;
 }
 const grip=new T.CatmullRomCurve3([
  new T.Vector3(-.088,.035,depth/2),new T.Vector3(-.072,.031,depth/2+.046),
  new T.Vector3(0,.03,depth/2+.054),new T.Vector3(.072,.031,depth/2+.046),
  new T.Vector3(.088,.035,depth/2)
 ]);
 mesh(geometry(new T.TubeGeometry(grip,30,.012,9)),leather,[0,0,0],'Rolled leather handle',root);
 const fitting=geometry(new T.BoxGeometry(.026,.035,.012));
 for(const fittingX of [-.088,.088]){
  mesh(fitting,brass,[fittingX,.034,depth/2+.005],'Brass handle mount',root);
 }
 const clasp=geometry(new T.BoxGeometry(.029,.034,.010));
 for(const claspX of [-width*.31,width*.31]){
  mesh(clasp,brass,[claspX,.042,depth/2+.006],'Recessed brass clasp',root);
 }
 return{
  root,occluders:[body,lidShell],
  applyHigher(image){
   if(!design||embroidered)return;
   embroidered=paintEmbroidery(design.context,image);
   if(embroidered)designMap.needsUpdate=true;
  },
  diagnostics:()=>({open:true,leather:true,cradles:casePositions.length,higherEmbroidered:embroidered,paintedTongue:false,size:layout.size,cradleHeight})
 };
}
