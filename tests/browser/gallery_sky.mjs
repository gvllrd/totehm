import assert from 'node:assert/strict';
import fs from 'node:fs';
import {launch,page} from './harness.mjs';

const out=process.argv[2]||'/tmp/totehm-production/starry-sky';
const origin='https://www.totehm.space',results=[];
fs.mkdirSync(out,{recursive:true});
const browser=await launch();
let checks=0;
const check=(condition,message)=>{assert(condition,message);checks++;console.log('PASS '+message);};
const state=pg=>pg.evaluate(()=>{
 const scene=window.__totehm_origin?.()??window.__totehm_gallery?.();
 return {frames:scene?.frames,sky:scene?.sky??scene?.landscape?.sky,ocean:scene?.landscape?.ocean};
});

// This patch looks into unobstructed sky from both terraces at 1440 × 900.
// Count compact highlights above their local background, in the rendered image.
async function visibleStars(pg){
 const patch=await pg.screenshot({clip:{x:45,y:125,width:285,height:230}});
 return pg.evaluate(async png=>{
  const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
  const canvas=new OffscreenCanvas(image.width,image.height),ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const {data,width,height}=ctx.getImageData(0,0,image.width,image.height);
  const light=(x,y)=>data[(y*width+x)*4+1]; // City skies are monochrome.
  let peaks=0,total=0;
  for(let y=3;y<height-3;y++)for(let x=3;x<width-3;x++){
   const value=light(x,y);
   const nearby=(light(x-3,y)+light(x+3,y)+light(x,y-3)+light(x,y+3))/4;
   if(value>nearby+32&&value>light(x-1,y)&&value>=light(x+1,y)&&value>light(x,y-1)&&value>=light(x,y+1))peaks++;
   total+=value;
  }
  return {peaks,mean:total/((width-6)*(height-6))};
 },patch.toString('base64'));
}

try{
 const catalogues=[];
 for(const [city,path] of [['lisbon','/lisbon-space'],['new-york','/new-york'],['origin','/origin?arrival=1']]){
  const {pg,ctx,log}=await page(browser,{dir:'space',origin,session:city==='origin',totehmPaper:city==='origin',viewport:{width:1440,height:900},hasTouch:false});
  const sample={city};results.push(sample);
  try{
   if(city==='origin'){
    await pg.addInitScript(()=>{
     window.__skyOpeningTrace=[];
     function sample(){
      const scene=window.__totehm_origin?.();
       const sky=scene?.sky;
       const phase=sky?.colourOpening?.phase;
       if(scene?.frames>0&&phase&&window.__skyOpeningTrace.at(-1)?.phase!==phase){
        window.__skyOpeningTrace.push({phase,photoBlend:sky.galacticPlate.blend});
       }
      if(phase!=='settled')requestAnimationFrame(sample);
     }
     requestAnimationFrame(sample);
    });
    await pg.emulateMedia({reducedMotion:'no-preference'});
    await pg.goto(origin+path,{waitUntil:'domcontentloaded'});
     await pg.waitForFunction(()=>window.__skyOpeningTrace?.at(-1)?.phase==='settled',null,{timeout:90000});
    sample.opening=await pg.evaluate(()=>window.__skyOpeningTrace);
     check(sample.opening.map(entry=>entry.phase).join(',')==='monochrome,colour,settled','Origins opens in grayscale, then colours the galaxy once');
     check(sample.opening[1].photoBlend===1,'The panorama is fully visible before the colour arrives');
   }
   await pg.emulateMedia({reducedMotion:'reduce'});
   await pg.goto(origin+path);
   await pg.waitForFunction(expected=>{
    const scene=window.__totehm_origin?.()??window.__totehm_gallery?.();
    const sky=scene?.sky??scene?.landscape?.sky;
    return scene?.frames>0&&sky?.fullSphere&&sky.galacticPlate?.ready&&!sky.galacticPlate.failed&&sky.galacticPlate.blend===1&&sky.colourOpening?.phase===expected&&sky.lunarPhotograph?.ready&&sky.lunarPhotograph.blend===1;
   },city==='origin'?'settled':'monochrome',{timeout:90000});
   sample.reducedStart=await state(pg);
   check(sample.reducedStart.sky.colourOpening.phase===(city==='origin'?'settled':'monochrome'),city+' shows its intended sky immediately with reduced motion');
   const {skyMotion,dimension,catalogue,stars,stellarColours,moonDirection,galacticNormal,companionGalaxy,emissionNebula,brightAnchors,shootingStars,comet,lunarRelief,galacticPlate,skyGrade,skyPalette,astrophotography}=sample.reducedStart.sky;
   catalogues.push({catalogue,stars,stellarColours,moonDirection,galacticNormal,companionGalaxy,emissionNebula,brightAnchors,shootingStars,comet,lunarRelief,galacticPlate,skyGrade,astrophotography});
   check(stars===112000&&stellarColours===7&&brightAnchors===14&&lunarRelief&&sample.reducedStart.sky.photographicStarPoints===4608&&sample.reducedStart.sky.photographicLocalContrast&&comet===false&&shootingStars===0,city+' keeps the shared authored stars and lunar relief');
   check(skyGrade==='astrophotographic-night'&&skyPalette===(city==='origin'?'black-cobalt-violet-turquoise-gold':'black-and-gray')&&galacticPlate.projection==='full-sphere-astrophotography'&&skyMotion.stellarScintillation===(city==='origin')&&skyMotion.travellingPigment===(city==='origin')&&astrophotography?.ready&&astrophotography.local&&astrophotography.dimensions.join(',')==='2048,1024',city+' renders its own palette and motion profile on the ESO panorama');
   const dimensional=city==='origin';
   check(sample.reducedStart.sky.lunarPhotograph.src==='/assets/gallery/sky/lroc-moon-2048.jpg',city+' uses the local NASA lunar map');
   if(!dimensional){
    const water=sample.reducedStart.ocean;
    check(water?.photographicSkyReflection&&water.windAlignedGlints&&water.crestFoamShear,city+' uses the common panorama and directional light on the sea');
   }
   check(skyMotion.paintedShear===dimensional&&skyMotion.driftingDust===dimensional&&skyMotion.colourScintillation===dimensional,city+' uses the intended sky motion');
   if(dimensional)check(dimension?.deepField?.fullSphere&&dimension.deepField.stars===384000&&dimension.deepField.concentrations===16,'Origins renders an independent dense star field over the whole sky');
   check(dimensional?dimension?.refraction&&dimension?.auroras===false&&dimension?.photographicPigments&&dimension?.parallax&&dimension?.dustLayers===4&&dimension.passage===0:dimension===null,city+' respects the dimensional boundary');
   await pg.waitForTimeout(600);
   sample.reducedEnd=await state(pg);
   check(sample.reducedEnd.sky.time===sample.reducedStart.sky.time&&!sample.reducedEnd.sky.animated&&!sample.reducedEnd.sky.meteor,city+' freezes the sky in reduced motion');
   await pg.emulateMedia({reducedMotion:'no-preference'});
   await pg.waitForFunction(({t,frames,dimensional})=>{
    const scene=window.__totehm_origin?.()??window.__totehm_gallery?.();
    const sky=scene?.sky??scene?.landscape?.sky;
    return dimensional?sky?.animated&&sky.time>t+.6:scene?.frames>frames+5;
   },{t:sample.reducedEnd.sky.time,frames:sample.reducedEnd.frames,dimensional});
   sample.animated=await state(pg);
   check(sample.animated.frames>sample.reducedEnd.frames,city+' keeps rendering the world');
   check(dimensional||!sample.animated.sky.animated&&sample.animated.sky.time===0,city+' keeps a fixed sky even with normal motion enabled');
   await pg.screenshot({path:out+'/'+city+'-sky.png'});
   if(!dimensional){
    sample.starPatch=await visibleStars(pg);
    check(sample.starPatch.peaks>180&&sample.starPatch.mean<32,city+' resolves bright pinpoints above a dark sky in the terrace view');
   }
   if(dimensional){
    check(sample.animated.sky.dimension.passage>0,'the passage from the event horizon intensifies the moving sky');
    await pg.waitForFunction(()=>window.__totehm_origin?.().sky?.dimension?.passage===0,null,{timeout:60000});
    check((await state(pg)).sky.animated,'Origins keeps moving after the passage settles');
   }
   check(!log.errors.some(error=>/pageerror:|shader error|VALIDATE_STATUS|WebGLProgram/i.test(error)),city+' renders without JavaScript or shader errors');
  }catch(error){
   sample.error=String(error);
   await pg.screenshot({path:out+'/'+city+'-failure.png'}).catch(()=>{});
   throw error;
  }finally{
   sample.log=log;
   fs.writeFileSync(out+'/results.json',JSON.stringify({checks,results},null,2));
   await ctx.close();
  }
 }
 check(catalogues.every(sky=>JSON.stringify(sky)===JSON.stringify(catalogues[0])),'Lisbon, New York and Origin keep the same celestial catalogue and photograph');
 console.log('PASS '+checks+' animated sky checks');
}finally{await browser.close();}
