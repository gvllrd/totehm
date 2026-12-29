import * as T from './vendor/three-0.180.0.mjs';
import {createPaperEdition,createPaperPackaging} from './gallery-paper-packaging.mjs';
import {addObjectLighting,createObjectLiftMotion,modelShotRotation,premiumCaseShot,projectModelFace} from './gallery-object-view.mjs';

export function mountPremiumCase(host,{embedded=false,turnButton,interactive=true,fitHost=false}={}){
 const canvas=document.createElement('canvas');canvas.id='premium-case-canvas';canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','The original TotehmPaper in its premium glass case, signed by wahigher on the reverse');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0,0);
 let size=[innerWidth,innerHeight],lift=null;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);camera.position.z=8;
 const geometries=[],materials=[];addObjectLighting(scene);
 let extraction=0,extractionRotation=null;
 let ready=false,originalsLoaded=false,grabbing=false,previous=null,disposed=false,shown=!embedded,turnFrame=0;
 const edition=createPaperEdition();
 const volume=createPaperPackaging({...edition,width:1,geometry:geometry=>(geometries.push(geometry),geometry),material:material=>(materials.push(material),material)});
 const initial=premiumCaseShot(innerWidth,innerHeight);
 volume.quaternion.copy(modelShotRotation(initial));
 volume.position.fromArray(initial.center).applyQuaternion(volume.quaternion).negate();
 scene.add(volume);host.replaceChildren(canvas);
 function draw(){if(!disposed)renderer.render(scene,lift?.camera??camera);}
 edition.ready.then(loaded=>{originalsLoaded=loaded;ready=true;draw();});
 function resize(width=innerWidth,height=innerHeight){
  if(lift)return;
  size=[width,height];
  const {pixels}=premiumCaseShot(width,height);
  camera.left=-width/(2*pixels);camera.right=-camera.left;camera.bottom=-height/(2*pixels);camera.top=-camera.bottom;
  camera.updateProjectionMatrix();renderer.setSize(width,height,false);draw();
 }
 const viewportResize=()=>resize();
 function centerCase(){
  volume.position.fromArray(initial.center).applyQuaternion(volume.quaternion).negate();
 }
 function startLift(pose,width,{returning=false}={}){
  if(!ready||!originalsLoaded||disposed)return false;
  stopTurn();grabbing=false;
  const rotation=returning?volume.quaternion.clone():modelShotRotation(initial);
  resize(...pose.viewport);
  lift=createObjectLiftMotion(volume,{...pose,position:pose.position.map(value=>value/width)},{
   width:1,shot:(w,h)=>({...premiumCaseShot(w,h),rotation}),geometric:true
  });
  return drawLift(returning?1:0);
 }
 function drawLift(amount){
  if(!lift||disposed)return false;
  lift.draw(amount);draw();return true;
 }
 function finishLift(){
  if(!lift)return;
  lift=null;centerCase();resize();
 }

 const facingBack=()=>Math.cos(volume.rotation.x)*Math.cos(volume.rotation.y)<0;
 function labelTurn(){if(turnButton)turnButton.textContent=facingBack()?'Turn to the front':'Turn over';}
 function stopTurn(){cancelAnimationFrame(turnFrame);turnFrame=0;}
 function turn(){
  if(!shown||turnFrame||grabbing||extraction)return;
  const from=volume.rotation.y,back=!facingBack(),angle=initial.yaw+(back?Math.PI:0);
  const to=angle+Math.round((from-angle)/(Math.PI*2))*Math.PI*2;
  const pitch=volume.rotation.x,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let start;
  const frame=now=>{
   start??=now;const progress=reduced?1:Math.min(1,(now-start)/620);
   const amount=progress*progress*(3-2*progress);
   volume.rotation.x=T.MathUtils.lerp(pitch,initial.pitch,amount);
   volume.rotation.y=T.MathUtils.lerp(from,to,amount);centerCase();draw();
   if(progress<1)turnFrame=requestAnimationFrame(frame);
   else{turnFrame=0;labelTurn();}
  };
  turnFrame=requestAnimationFrame(frame);
 }
 turnButton?.addEventListener('click',turn);
 canvas.addEventListener('pointerdown',event=>{
  if(!interactive||event.button!==0||!shown||lift||extraction)return;
  stopTurn();grabbing=true;previous=[event.clientX,event.clientY];canvas.setPointerCapture(event.pointerId);
 });
 canvas.addEventListener('pointermove',event=>{
  if(!grabbing)return;
  volume.rotation.y+=(event.clientX-previous[0])*.009;
  volume.rotation.x=T.MathUtils.clamp(volume.rotation.x+(event.clientY-previous[1])*.009,-1.15,1.15);
  previous=[event.clientX,event.clientY];centerCase();draw();
 });
 for(const event of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(event,()=>{grabbing=false;labelTurn();});
 if(!fitHost)addEventListener('resize',viewportResize);
 resize(...(fitHost?[512,512]:size));
 addEventListener('pagehide',event=>{
  stopTurn();
  if(event.persisted)return;
  disposed=true;removeEventListener('resize',viewportResize);turnButton?.removeEventListener('click',turn);
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
  edition.dispose();renderer.dispose();
 });
 addEventListener('totehm:paper-enter',()=>{shown=true;document.body.classList.add('is-paper-entered');draw();},{once:true});
 const diagnostics=()=>({build:'2026-11-18-signed-premium-case',ready,shown,premium:true,sharedModel:true,tongue:false,originalsLoaded,signature:volume.userData.signature,
  verso:facingBack(),extraction,turning:!!turnFrame,faceCorners:projectModelFace(volume,lift?.camera??camera,...size)
 });
 return Object.assign(diagnostics,{
  canvas,ready:edition.ready,resize,startLift,drawLift,finishLift,
  extract(amount){
   if(!originalsLoaded||disposed)return;
   stopTurn();grabbing=false;
   if(!extraction&&amount>0)extractionRotation=volume.quaternion.clone();
   extraction=amount;
   if(extractionRotation){
    volume.quaternion.slerpQuaternions(extractionRotation,modelShotRotation(initial),Math.min(1,amount*3));
    centerCase();
    if(amount===0)extractionRotation=null;
   }
   const paper=volume.userData.paper,slide=Math.max(0,(amount-.24)/.76);
   paper.position.z=-12/180+.43*Math.min(1,slide*2);
   paper.position.y=.48*slide*slide;
   draw();
  },
  paperCorners:()=>projectModelFace(volume.userData.paper,lift?.camera??camera,...size),
  snapshot(){draw();return canvas.toDataURL();}
 });
}
