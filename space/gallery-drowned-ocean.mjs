import * as T from './vendor/three-0.180.0.mjs';
import {WORLD_RADIUS,WORLD_CENTER_Y,drownedWorldGLSL} from './gallery-drowned-planet.mjs';
import {SKY_PLATE_GLSL} from './gallery-drowned-sky.mjs';
import {createOceanFoam,OCEAN_FOAM_DOMAIN,OCEAN_FOAM_GLSL} from './gallery-ocean-foam.mjs';
import {createOceanSpindrift} from './gallery-ocean-spindrift.mjs';
import {CRISTO_REI_LOCATION,PONTE_25_ABRIL_LOCATION,LIBERTY_ANCHOR,MONUMENT_WAVE_SHADOW,oceanDomain} from './gallery-lisbon-water.mjs';

// A dense radial surface resolves the water beside the sanctuary and the
// distant breakers without placing an equally expensive grid on the horizon.
export function createDrownedOcean(scene,{
 mobile=false,renderer=null,onChange=()=>{},moonDirection=new T.Vector3(.38,.43,-.82),
 horizonColor=new T.Color(0x101e32),environmentTexture=null,photographUniforms=null,profile='open-ocean'
}={}){
 const root=new T.Group();root.name='The great flood — rolling walls of water';scene.add(root);

 const BASE=WORLD_CENTER_Y+WORLD_RADIUS,CALM=110,SPAN=24000;
 const coastal=profile==='lisbon';
 const mainFrequency=coastal?.0105:.0136,mainOmega=coastal?Math.sqrt(9.81*mainFrequency):.365;
 const mainAmplitude=coastal?42:40,mainChop=coastal?1.46:1.8,mainCurl=coastal?12.4:10;
 const second=coastal?.26:.30,third=coastal?.095:.12,shoalLift=coastal?164:152;
 const monument=coastal?CRISTO_REI_LOCATION:LIBERTY_ANCHOR;
 const [shoreX,shoreZ]=oceanDomain(monument.x,monument.z);
 const shore=`vec2(${shoreX.toFixed(5)},${shoreZ.toFixed(5)})`;
 const offshoreX=-240,offshoreZ=-360,offshoreRadius=Math.hypot(offshoreX,offshoreZ);
 const offshoreWarp=.45*Math.sin(offshoreX*.0013+offshoreZ*.0021)+.18*Math.sin(offshoreX*.004-offshoreZ*.002);
 const offshorePhase=Math.hypot(offshoreX+2900,offshoreZ+4500)*mainFrequency+offshoreWarp
  -(coastal?2.15:1.68)+(coastal?2.85*T.MathUtils.smoothstep(730-offshoreRadius,0,550)
   *(.63+.37*T.MathUtils.smoothstep(-offshoreZ/offshoreRadius,.2,.85)):0);
 const innerRings=mobile?12:16,nearRings=mobile?176:256,farRings=mobile?36:48;
 const nearEdge=mobile?1250:1400,rings=innerRings+nearRings+farRings,sectors=mobile?384:512;
 const nearStep=(nearEdge-110)/nearRings;
 // Match the far logarithmic grid to the near grid's actual spacing.
 let lower=.01,upper=12000;
 for(let i=0;i<48;i++){const mid=(lower+upper)/2;if(mid*Math.log(1+(12000-nearEdge)/mid)/farRings>nearStep)upper=mid;else lower=mid;}
 const farAnchor=(lower+upper)/2,farLog=Math.log(1+(12000-nearEdge)/farAnchor);
 let time=0,disposed=false,animated=false,detailMapsLoaded=0,detailMapFailures=0;
 const textures=new Set(),loader=globalThis.document?new T.TextureLoader():null;
 function fallback(pixel){const t=new T.DataTexture(new Uint8Array(pixel),1,1);t.needsUpdate=true;textures.add(t);return t;}
 const flatNormal=fallback([128,128,255,255]),emptyFoam=fallback([0,0,128,255]);
 // The main harmonics share a phase. Bound their combined peak, including
 // cases where LOD removes a harmonic, plus the possible rise between samples.
 let mainPeak=1+second+third;
 if(coastal){
  const samples=720,interval=Math.PI*2/samples;
  mainPeak=0;
  for(let i=0;i<samples;i++){
   const p=i*interval;
   mainPeak=Math.max(mainPeak,Math.sin(p)+Math.max(0,second*Math.sin(2*p))+Math.max(0,third*Math.sin(3*p)));
  }
  mainPeak+=(1+2*second+3*third)*interval*.5;
 }
 const crestUpperBound=BASE+mainAmplitude*mainPeak+mainCurl*.5+shoalLift+9*(1+.18)+5+3.6+2.3+1.2;
 const uniforms={...photographUniforms,uOceanTime:{value:0},uMoon:{value:moonDirection.clone().normalize()},uHorizon:{value:horizonColor.clone()},uEnvironment:{value:environmentTexture},uHasEnvironment:{value:!!environmentTexture},uNormalMap:{value:flatNormal},uFoamMap:{value:emptyFoam}};
 function detailMap(name,uniform){
  if(!loader)return;
  const texture=loader.load('/assets/ocean/'+name,loaded=>{
   if(disposed){loaded.dispose();return;}
   uniforms[uniform].value=loaded;detailMapsLoaded++;onChange();
  },undefined,()=>{if(!disposed){detailMapFailures++;onChange();}});
  texture.colorSpace=T.NoColorSpace;texture.flipY=false;texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;texture.generateMipmaps=true;texture.anisotropy=mobile?2:4;
  textures.add(texture);
 }
 detailMap('sea-normal.webp','uNormalMap');detailMap('sea-foam.webp','uFoamMap');
 const surface=`
  float sprayLaunchPhase(vec2 anchor){
   float radius=length(anchor);
   return mix(1.02,1.43,smoothstep(220.,360.,radius)*(1.-smoothstep(530.,700.,radius)));
  }
  // In the flooded harbour the long crest loses height across the two
  // deeper channels. Return the slope as well so reflected light follows it.
  ${coastal?`
  vec3 harbourChannel(vec2 q,vec2 axis,float width){
   vec2 along=normalize(axis),across=vec2(-along.y,along.x);
   float x=dot(q,across)/width,z=(dot(q,along)-455.)/315.;
   float depth=.96*exp(-x*x-z*z);
   return vec3(1.-depth,2.*depth*(x*across/width+z*along/315.));
  }`:''}
  float bandLimit(float phaseStep){return 1.-smoothstep(.7,1.2,phaseStep);}
  float bandDerivative(float phaseStep){float t=clamp((phaseStep-.7)/.5,0.,1.);return -12.*t*(1.-t);}
  struct OceanSurface{vec3 p;vec3 normal;vec3 outward;float waveHeight;float phaseA;float phaseB;vec2 gradientA;float crest;float breaking;float compression;float energy;float shortFoam;};
  void swell(inout vec3 p,inout vec3 dx,inout vec3 dz,vec2 direction,vec2 dirDx,vec2 dirDz,
   float phase,vec2 gradient,float amplitude,vec2 harmonics,float chop,float curl,float e,vec2 de){
   float c=.5+.5*sin(phase+.42),c2=c*c,c4=c2*c2,c8=c4*c4;
   float lip=c8*c,lipDerivative=4.5*c8*cos(phase+.42);
   float f=sin(phase)+harmonics.x*sin(phase*2.)+harmonics.y*sin(phase*3.);
   float df=cos(phase)+2.*harmonics.x*cos(phase*2.)+3.*harmonics.y*cos(phase*3.);
   float curlHeight=curl*.5;
   float height=amplitude*f+curlHeight*lip;
   float dh=amplitude*df+curlHeight*lipDerivative;
   // The crown pitches over its front face before the whitewater falls.
   float pitch=1.+.48*cos(phase-.65);
   float travel=amplitude*chop*cos(phase)+curl*lip*pitch;
   float dTravel=-amplitude*chop*sin(phase)+curl*(lipDerivative*pitch-.48*lip*sin(phase-.65));
   vec2 shift=e*travel*direction;
   vec2 sx=(de.x*travel+e*dTravel*gradient.x)*direction+e*travel*dirDx;
   vec2 sz=(de.y*travel+e*dTravel*gradient.y)*direction+e*travel*dirDz;
   p+=vec3(shift.x,e*height,shift.y);
   dx+=vec3(sx.x,de.x*height+e*dh*gradient.x,sx.y);
   dz+=vec3(sz.x,de.y*height+e*dh*gradient.y,sz.y);
  }
  OceanSurface oceanSurface(vec2 q,float time){
   float radius=max(length(q),.001),u=clamp((radius-110.)/250.,0.,1.);
   vec2 radial=q/radius;
   // A wave may occupy many metres while its high harmonics are still
   // smaller than a remote radial cell. Filter each frequency before the
   // Nyquist limit; normals, whitecaps and spray use the same filtered sea.
   // These are the actual local cell dimensions of the near-uniform / far-log mesh.
   float nearStep=${nearStep};
   float farScale=${farLog/farRings};
   float radialStep=radius<110.?110./${innerRings}.:radius<${nearEdge}.?nearStep:(radius-${nearEdge}.+${farAnchor})*farScale;
   float angularStep=radius*6.28318530718/${sectors}.;
   float sampleStep=max(radialStep,angularStep);
   float stepDerivative=radialStep>=angularStep?(radius<${nearEdge}.?0.:farScale):${Math.PI*2/sectors};
   float e=u*u*(3.-2.*u);vec2 de=q/radius*(6.*u*(1.-u)/250.);
   {
    vec2 lee=q-${shore};
    float distanceFromPier=max(length(lee),.001);
    float apron=clamp((distanceFromPier-${MONUMENT_WAVE_SHADOW.inner}.)/${MONUMENT_WAVE_SHADOW.outer-MONUMENT_WAVE_SHADOW.inner}.,0.,1.);
    float shade=mix(${MONUMENT_WAVE_SHADOW.transmission},1.,apron*apron*(3.-2.*apron));
    float edgeSlope=(1.-${MONUMENT_WAVE_SHADOW.transmission})*6.*apron*(1.-apron)/${MONUMENT_WAVE_SHADOW.outer-MONUMENT_WAVE_SHADOW.inner}.;
    de=de*shade+e*edgeSlope*lee/distanceFromPier;
    e*=shade;
   }
   vec3 p=vec3(q.x,${BASE}.,q.y),dx=vec3(1,0,0),dz=vec3(0,0,1);
   vec2 a=q-vec2(-2900.,-4500.),b=q-vec2(-6500.,-4800.);
   float ra=max(length(a),1.),rb=max(length(b),1.);vec2 da=a/ra,db=b/rb;
   vec2 dax=vec2(1.-da.x*da.x,-da.x*da.y)/ra,daz=vec2(-da.x*da.y,1.-da.y*da.y)/ra;
   vec2 dbx=vec2(1.-db.x*db.x,-db.x*db.y)/rb,dbz=vec2(-db.x*db.y,1.-db.y*db.y)/rb;
   float wa=q.x*.0013+q.y*.0021,wb=q.x*.004-q.y*.002;
   float wc=dot(q,vec2(.544,.839))*.019+time*.073;
   float warpFilter=bandLimit(sampleStep*.019);
   float warpSlope=bandDerivative(sampleStep*.019)*.019*stepDerivative;
   float warp=.45*sin(wa)+.18*sin(wb)+.12*sin(wc)*warpFilter;
   vec2 warpGradient=vec2(.0013,.0021)*.45*cos(wa)+vec2(.004,-.002)*.18*cos(wb)
    +vec2(.544,.839)*(.00228*cos(wc)*warpFilter)+radial*(.12*sin(wc)*warpSlope);
   float pa=ra*${mainFrequency}+warp-time*${mainOmega}-${coastal?2.15:1.68};
   float pb=rb*.0225+.21*sin(q.x*.0021+q.y*.0014)-time*.47+.35;
   vec2 ga=da*${mainFrequency}+warpGradient,gb=db*.0225+vec2(.0021,.0014)*.21*cos(q.x*.0021+q.y*.0014);
   ${coastal?`
    // Slower propagation in shallower water bunches the long incoming fronts.
    float approach=clamp((730.-radius)/550.,0.,1.);
    float sector=clamp((-radial.y-.20)/.65,0.,1.);
    float offshore=.63+.37*sector*sector*(3.-2.*sector);
    vec2 sectorGradient=(vec2(0.,-1.)+radial*radial.y)/radius;
    vec2 offshoreGradient=.37*6.*sector*(1.-sector)*sectorGradient/.65;
    float delay=2.85*approach*approach*(3.-2.*approach);
    pa+=delay*offshore;
    ga+=delay*offshoreGradient-radial*(offshore*2.85*6.*approach*(1.-approach)/550.);
   `:''}
   // Long crests rise and fall along their length, rather than drawing
   // uninterrupted parallel ribbons around the island. The envelope never
   // exceeds one; include its gradient in the actual displaced normal.
   const vec2 crestGradientA=vec2(-.0026009,.0016864),crestGradientB=vec2(-.00137,.00184);
   float crossA=dot(q,crestGradientA)+time*.037;
   float crossB=dot(q,crestGradientB)-time*.056+1.6;
   float modulation=.86+.095*sin(crossA)+.045*cos(crossB);
   vec2 modulationGradient=.095*cos(crossA)*crestGradientA-.045*sin(crossB)*crestGradientB;
   float spill=1.;
   vec2 spillGradient=vec2(0.);
   const vec2 setGradient=vec2(.0022,.00115);
   float setPhase=dot(q,setGradient)-time*.105+.8;
   float lull=.5-.5*cos(setPhase),setEnvelope=1.-.40*lull*lull;
   modulationGradient=modulationGradient*setEnvelope-modulation*.40*lull*sin(setPhase)*setGradient;
   modulation*=setEnvelope;
   ${coastal?`
    const vec2 breakGradient=vec2(-.00284,.0021);
    float breakPhase=dot(q,breakGradient)-time*.086+1.13;
    float t=clamp((.5+.5*sin(breakPhase)-.25)/.60,0.,1.);
    spill=.18+.82*t*t*(3.-2.*t);
    spillGradient=breakGradient*(.82*6.*t*(1.-t)*.5*cos(breakPhase)/.60);
   `:''}
   float la=bandLimit(sampleStep*${mainFrequency}),lb=bandLimit(sampleStep*.0225),lc=bandLimit(sampleStep*.035);
   float dla=bandDerivative(sampleStep*${mainFrequency})*${mainFrequency}*stepDerivative;
   float dlb=bandDerivative(sampleStep*.0225)*.0225*stepDerivative;
   float dlc=bandDerivative(sampleStep*.035)*.035*stepDerivative;
   vec2 ha=vec2(bandLimit(sampleStep*${mainFrequency*2}),bandLimit(sampleStep*${mainFrequency*3}));
   vec2 dha=vec2(bandDerivative(sampleStep*${mainFrequency*2})*${mainFrequency*2},bandDerivative(sampleStep*${mainFrequency*3})*${mainFrequency*3})*stepDerivative;
   float hb=bandLimit(sampleStep*.0450),dhb=bandDerivative(sampleStep*.0450)*.0450*stepDerivative;
   float curlFilter=bandLimit(sampleStep*${mainFrequency*4}),curlSlope=bandDerivative(sampleStep*${mainFrequency*4})*${mainFrequency*4}*stepDerivative;
   vec2 curlGradient=${mainCurl.toFixed(1)}*(radial*curlSlope*spill+curlFilter*spillGradient);
   // A dominant travelling front, steepened horizontally before it spills.
   // Smaller swells follow the same storm: they ruffle long ridges instead
   // of intersecting at right angles to produce isolated conical hills.
   // The same continuous water surface rolls over its leading face. Its
   // tangents follow the fold, instead of placing separate lips above it.
   swell(p,dx,dz,da,dax,daz,pa,ga,${mainAmplitude.toFixed(1)},vec2(${second},${third})*ha,${mainChop},${mainCurl.toFixed(1)}*curlFilter*spill,e*la*modulation,(de*la+radial*(e*dla))*modulation+e*la*modulationGradient);
   // The normal follows both the crests and the variable spilling lip.
   float harmonicDerivative=${mainAmplitude.toFixed(1)}*(${second}*dha.x*sin(pa*2.)+${third}*dha.y*sin(pa*3.));
   float cva=.5+.5*sin(pa+.42),lipA=pow(cva,9.);
   float pitchA=1.+.48*cos(pa-.65);
   vec3 lipDirection=vec3(da.x*pitchA,.5,da.y*pitchA)*lipA;
   dx+=e*la*modulation*(vec3(0.,harmonicDerivative*radial.x,0.)+lipDirection*curlGradient.x);
   dz+=e*la*modulation*(vec3(0.,harmonicDerivative*radial.y,0.)+lipDirection*curlGradient.y);
   // The elevated bore is strongest off the island. It raises only the
   // crests and never deepens the troughs at the submerged monuments.
   if(radius>220.&&radius<700.){
    float bankIn=clamp((radius-220.)/140.,0.,1.),bankOut=clamp((700.-radius)/170.,0.,1.);
    float leftBank=bankIn*bankIn*(3.-2.*bankIn),rightBank=bankOut*bankOut*(3.-2.*bankOut);
    float alignment=${coastal?'offshore':'1.'};
    float shoal=leftBank*rightBank*alignment;
    vec2 shoalGradient=leftBank*rightBank*${coastal?'offshoreGradient':'vec2(0.)'}
     +radial*alignment*(rightBank*6.*bankIn*(1.-bankIn)/140.-leftBank*6.*bankOut*(1.-bankOut)/170.);
    ${coastal?`
    vec3 byCristo=harbourChannel(q,${shore},44.);
    vec3 byBridge=harbourChannel(q,vec2(${PONTE_25_ABRIL_LOCATION.x}.,${PONTE_25_ABRIL_LOCATION.z}.),62.);
    float channels=byCristo.x*byBridge.x;
    shoalGradient=shoalGradient*channels+shoal*(byCristo.yz*byBridge.x+byBridge.yz*byCristo.x);
    shoal*=channels;
    `:''}
    // A broad shoulder on the seaward face carries the narrow crown.
    // Sections of the same crest peak at different times along the front.
    const vec2 lateral=vec2(-.839,.544);
    float crossSea=dot(q,lateral)*.014+time*.10+.45*sin(crossB);
    float focus=.80+.20*sin(crossSea);
    vec2 focusGradient=.20*cos(crossSea)*(.014*lateral+.45*cos(crossB)*crestGradientB);
    float crestPhase=.5+.5*sin(pa+.31),facePhase=.5+.5*sin(pa-.22);
    float crestCap=.32*pow(crestPhase,6.)+.68*facePhase*facePhase;
    vec2 crestGradient=ga*(.96*pow(crestPhase,5.)*cos(pa+.31)+.68*facePhase*cos(pa-.22));
    float waveEnvelope=e*la*modulation;
    vec2 envelopeGradient=(de*la+radial*(e*dla))*modulation+e*la*modulationGradient;
    float lift=${shoalLift.toFixed(1)}*shoal*crestCap*focus;
    vec2 liftGradient=${shoalLift.toFixed(1)}*((shoalGradient*crestCap+shoal*crestGradient)*focus+shoal*crestCap*focusGradient);
    p.y+=waveEnvelope*lift;
    dx.y+=envelopeGradient.x*lift+waveEnvelope*liftGradient.x;
    dz.y+=envelopeGradient.y*lift+waveEnvelope*liftGradient.y;
   }
   swell(p,dx,dz,db,dbx,dbz,pb,gb,9.,vec2(.18*hb,0.),.28,0.,e*lb,de*lb+radial*(e*dlb));
   dx.y+=e*lb*9.*.18*dhb*sin(pb*2.)*radial.x;dz.y+=e*lb*9.*.18*dhb*sin(pb*2.)*radial.y;
   const vec2 dc=vec2(.34014,.94037);float pc=dot(q,dc)*.035-time*.586+.7;
   swell(p,dx,dz,dc,vec2(0),vec2(0),pc,dc*.035,5.,vec2(0),.18,0.,e*lc,de*lc+radial*(e*dlc));
   // Resolved short waves taper by 1800m. Beyond it, wind waves are represented
   // by the independently filtered per-pixel normal, not aliased triangles.
   float fu=clamp((radius-160.)/1640.,0.,1.),detail=1.-fu*fu*(3.-2.*fu);
   vec2 detailGradient=-radial*(6.*fu*(1.-fu)/1640.);
   vec3 phase=vec3(dot(q,vec2(.93,.367))*.0571-time*.78,dot(q,vec2(-.621,.784))*.105+time*1.05,dot(q,vec2(.276,-.961))*.18-time*1.43);
   vec3 amp=vec3(3.6*bandLimit(sampleStep*.0571),2.3*bandLimit(sampleStep*.105),1.2*bandLimit(sampleStep*.18));
   vec3 ampDerivative=vec3(3.6*bandDerivative(sampleStep*.0571)*.0571,2.3*bandDerivative(sampleStep*.105)*.105,1.2*bandDerivative(sampleStep*.18)*.18)*stepDerivative;
   float shortHeight=dot(sin(phase),amp);
   vec2 shortGradient=vec2(.93,.367)*(amp.x*.0571*cos(phase.x))+vec2(-.621,.784)*(amp.y*.105*cos(phase.y))+vec2(.276,-.961)*(amp.z*.18*cos(phase.z));
   shortGradient+=radial*dot(sin(phase),ampDerivative);
   p.y+=e*detail*shortHeight;
   vec2 shortEnvelopeGradient=de*detail+e*detailGradient;
   dx.y+=e*detail*shortGradient.x+shortEnvelopeGradient.x*shortHeight;
   dz.y+=e*detail*shortGradient.y+shortEnvelopeGradient.y*shortHeight;
   float ca=.5+.5*sin(pa+.42),cb=.5+.5*sin(pb+.42);
   float compression=clamp(1.-(dx.x*dz.z-dx.z*dz.x),0.,1.);
   float visibleCrestA=la*bandLimit(sampleStep*${mainFrequency*3}),visibleCrestB=lb*bandLimit(sampleStep*.0675);
   // Bend the resolved sea onto the same globe as the distant drowned world.
   // Transform both true surface tangents through this map's Jacobian; merely
   // rotating its old normal would flatten the steep breaking fronts.
   float arc=max(length(p.xz),.001),theta=arc/${WORLD_RADIUS}.;
   vec2 direction=p.xz/arc;float sn=sin(theta),cs=cos(theta),height=p.y-(${BASE}.);
   float curvedRadius=${WORLD_RADIUS}.+height,s=curvedRadius*sn/arc,c=curvedRadius*cs/${WORLD_RADIUS}.;
   vec3 outward=vec3(direction.x*sn,cs,direction.y*sn);
   vec3 bendX=vec3(s+(c-s)*direction.x*direction.x,-curvedRadius*sn/${WORLD_RADIUS}.*direction.x,(c-s)*direction.x*direction.y);
   vec3 bendZ=vec3((c-s)*direction.x*direction.y,-curvedRadius*sn/${WORLD_RADIUS}.*direction.y,s+(c-s)*direction.y*direction.y);
   mat3 bend=mat3(bendX,outward,bendZ);dx=bend*dx;dz=bend*dz;
   p=vec3(0.,${WORLD_CENTER_Y}.,0.)+outward*curvedRadius;
   OceanSurface result;result.p=p;result.normal=normalize(cross(dz,dx));result.outward=outward;result.waveHeight=height;result.phaseA=pa;result.phaseB=pb;result.gradientA=ga;
   result.shortFoam=detail*e*max(smoothstep(.36,.98,sin(phase.x))*amp.x/3.6,smoothstep(.58,.98,sin(phase.y))*amp.y/2.3*.65);
   result.energy=e*la;result.crest=e*max(pow(ca,5.)*visibleCrestA,pow(cb,5.)*.48*visibleCrestB);
   result.breaking=e*max(pow(ca,7.)*visibleCrestA*(${coastal?'.17*spill+(.23+.60*spill)*smoothstep(.10,.62,compression)':'.46+.54*smoothstep(.10,.62,compression)'}),pow(cb,9.)*.38*visibleCrestB);
   result.compression=compression;
   return result;
  }
 `;
 const foamSimulation=createOceanFoam(renderer,{mobile,surfaceGLSL:surface,onChange});
 Object.assign(uniforms,{uFoamState:{value:foamSimulation.texture},uFoamDomain:{value:OCEAN_FOAM_DOMAIN},uFoamHistory:{value:0}});
 const material=new T.ShaderMaterial({uniforms,defines:photographUniforms?{PHOTOGRAPHIC_SKY:1}:{},side:T.DoubleSide,toneMapped:true,
  vertexShader:`uniform float uOceanTime;varying vec3 vWorld,vNormal;varying vec2 vOriginal,vPhase;varying float vCrest,vBreaking,vEnergy,vShortFoam,vWaveHeight;${surface}
   void main(){OceanSurface sea=oceanSurface(position.xz,uOceanTime);vWorld=sea.p;vNormal=sea.normal;vOriginal=position.xz;vPhase=vec2(sea.phaseA,sea.phaseB);vCrest=sea.crest;vBreaking=sea.breaking;vEnergy=sea.energy;vShortFoam=sea.shortFoam;vWaveHeight=sea.waveHeight;gl_Position=projectionMatrix*viewMatrix*vec4(sea.p,1.);}`,
  fragmentShader:`uniform float uOceanTime,uFoamDomain,uFoamHistory;uniform vec3 uMoon,uHorizon;uniform sampler2D uEnvironment,uNormalMap,uFoamMap,uFoamState;uniform bool uHasEnvironment;
   varying vec3 vWorld,vNormal;varying vec2 vOriginal,vPhase;varying float vCrest,vBreaking,vEnergy,vShortFoam,vWaveHeight;
   const float PI=3.14159265359;
   ${drownedWorldGLSL}
   ${OCEAN_FOAM_GLSL}
   #ifdef PHOTOGRAPHIC_SKY
   uniform sampler2D uPhotograph;
   uniform float uPhotographBlend;
   ${SKY_PLATE_GLSL}
   #endif
   float phaseDistance(float p){return atan(sin(p),cos(p));}
   vec2 turn(vec2 p){return vec2(.428*p.x-.904*p.y,.904*p.x+.428*p.y);}
   vec2 unturn(vec2 p){return vec2(.428*p.x+.904*p.y,-.904*p.x+.428*p.y);}
   mat3 waterFrame(vec3 normal,vec3 point,vec2 uv){
    vec3 px=dFdx(point),py=dFdy(point),pyPerp=cross(py,normal),pxPerp=cross(normal,px);
    vec2 ux=dFdx(uv),uy=dFdy(uv);
    vec3 tangent=pyPerp*ux.x+pxPerp*uy.x,bitangent=pyPerp*ux.y+pxPerp*uy.y;
    float scale=inversesqrt(max(max(dot(tangent,tangent),dot(bitangent,bitangent)),.0000001));
    return mat3(tangent*scale,bitangent*scale,normal);
   }
   vec3 marineSky(vec3 direction,float roughness){
    // Broad moonlit skylight remains present between the visible stars.
    // The stone receives this ambient light too; water must not reflect black.
    float elevation=clamp(direction.y,0.,1.);
    vec3 fill=mix(vec3(.013,.026,.046),vec3(.009,.019,.037),pow(elevation,.55));
    vec3 environment=vec3(0.);
    if(uHasEnvironment){
     vec2 uv=vec2(atan(direction.z,direction.x)*.159154943+.5,asin(clamp(direction.y,-1.,1.))*.318309886+.5);
     vec2 ux=dFdx(uv),uy=dFdy(uv);ux.x-=floor(ux.x+.5);uy.x-=floor(uy.x+.5);
     environment=textureGrad(uEnvironment,uv,ux*exp2(roughness*7.),uy*exp2(roughness*7.)).rgb*.32;
    }
    #ifdef PHOTOGRAPHIC_SKY
    if(uPhotographBlend>0.){
     vec3 galactic=galacticFrame(direction);
     vec2 uv=sphereUV(galactic);
     vec2 size=vec2(textureSize(uPhotograph,0));
     float footprint=max(length(skyDerivative(dFdx(uv))*size),length(skyDerivative(dFdy(uv))*size));
     float lod=max(1.45+roughness*7.5,log2(max(1.,footprint))+1.1);
     vec3 blurred=textureLod(uPhotograph,uv,lod).rgb;
     vec3 reflectedDust=vec3(neutralGalacticLight(blurred,blurred));
     environment=mix(environment,.52*deepNightExposure(reflectedDust,0.),uPhotographBlend);
    }
    #endif
    fill+=environment;
    float moonHalo=pow(max(dot(direction,uMoon),0.),44.);
    // A turned-over face reflects the adjacent dark water, rather than an
    // infinitely bright continuation of the sky beneath the horizon.
    vec3 radiance=fill+vec3(.13,.19,.25)*moonHalo;
    return mix(vec3(.003,.013,.022),radiance,smoothstep(-.08,.12,direction.y));
   }
   void main(){
    vec2 q=vOriginal;vec3 view=normalize(cameraPosition-vWorld),ng=normalize(vNormal);
    if(!gl_FrontFacing)ng=-ng;
    float distanceToEye=length(cameraPosition-vWorld);
    // Local spectral slopes: two directions/scales in a real cotangent frame.
    // Mipmaps filter the capillaries, rather than turning distant waves into glitter.
    vec3 detailA=texture2D(uNormalMap,q/64.+vec2(-.011,.006)*uOceanTime).rgb*2.-1.;
    vec3 detailB=texture2D(uNormalMap,turn(q)/23.+vec2(.018,-.012)*uOceanTime).rgb*2.-1.;
    // Mid-sized wind waves bridge the resolved giant swells and capillary
    // ripples. The same spectral map is mip-filtered at every camera distance.
    vec2 windWarp=vec2(sin(vPhase.x)*.014,sin(vPhase.y)*.009);
    vec3 detailC=texture2D(uNormalMap,turn(q)/245.+vec2(.003,-.004)*uOceanTime+windWarp).rgb*2.-1.;
    vec2 slopes=detailA.xy/max(detailA.z,.3)*.95+unturn(detailB.xy/max(detailB.z,.3))*.46+unturn(detailC.xy/max(detailC.z,.3))*.92;
    slopes*=1.-smoothstep(2400.,7000.,distanceToEye);
    vec3 n=normalize(waterFrame(ng,vWorld,q)*normalize(vec3(slopes,1.)));
    float wall=1.-smoothstep(.20,.80,abs(ng.y));
    vec3 upFace=vec3(0.,1.,0.)-ng*ng.y;
    vec3 sideFace=cross(ng,upFace);
    vec2 sheetUV=vec2(dot(vWorld.xz,vec2(.839,-.544)),vWaveHeight);
    vec2 faceRipples=texture2D(uNormalMap,sheetUV/34.+vec2(.009,.021)*uOceanTime).xy*2.-1.;
    n=normalize(n+wall*(1.-smoothstep(800.,2400.,distanceToEye))*.48*(sideFace*faceRipples.x+upFace*faceRipples.y));
    float nv=clamp(dot(n,view),.025,1.),nl=clamp(dot(n,uMoon),0.,1.);
    float fresnel=.0204+.9796*pow(1.-nv,5.);
    // Drained foam stretches down the storm direction, instead of painting
    // evenly sized white islands across every face of a wave.
    vec2 windSpace=vec2(dot(q,vec2(.839,-.544)),dot(q,vec2(.544,.839)));
    float facePhase=phaseDistance(vPhase.x-1.17);
    float sheet=smoothstep(-.22,.10,facePhase)*(1.-smoothstep(.34,1.19,facePhase))*vEnergy;
    // The spilling water stretches the bubbles down the local face of the swell.
    vec2 shear=vec2(.11*sin(vPhase.y+windSpace.x*.020),.25*sin(facePhase*1.8))*sheet;
    vec2 flow=windSpace/vec2(20.,44.)+vec2(.018,-.10)*uOceanTime+shear;
    vec3 foamA=texture2D(uFoamMap,flow).rgb;
    vec3 foamB=texture2D(uFoamMap,turn(q)/157.+vec2(.012,-.009)*uOceanTime).rgb;
    float foamPatch=foamB.g*.72+foamA.g*.28;
    float roughness=.21+.075*foamB.g+smoothstep(900.,5500.,distanceToEye)*.085+.08*smoothstep(.52,.92,vBreaking);
    vec3 reflected=reflect(-view,n),sky=marineSky(reflected,roughness);
    // Clear deep water, moonlit body, and light transmitted through thin crests.
    float height=smoothstep(-48.,122.,vWaveHeight),hemi=.5+.5*max(ng.y,0.);
    float trough=smoothstep(-42.,26.,vWaveHeight);
    float faceLight=(.26+.50*nl+.24*hemi)*mix(.52,1.,trough);
    vec3 water=mix(vec3(.0015,.009,.018),vec3(.010,.052,.075),height)*faceLight;
    water+=vec3(.002,.009,.016)*(.30+.70*hemi)*mix(.52,1.,trough);
    float thin=pow(max(dot(-ng,uMoon),0.),1.5)*vCrest*(.35+.65*(1.-nv));
    float through=pow(max(dot(view,-uMoon),0.),3.)*vCrest;
    float crown=smoothstep(42.,138.,vWaveHeight);
    float scattered=crown*(.24+.76*max(dot(-ng,uMoon),0.))*(.50+.50*foamB.g);
    water+=vec3(.024,.158,.185)*(thin+through*.48)+vec3(.009,.065,.092)*scattered;
    vec3 colour=mix(water,sky,fresnel*.94);
    // Energy-shaped moon glints break into moving facets, never a painted stripe.
    vec3 halfway=normalize(view+uMoon);
    float nh=clamp(dot(n,halfway),0.,1.),alpha=roughness*roughness;
    const vec3 wind=vec3(.544,0.,.839);
    vec3 alongWind=wind-n*dot(wind,n);
    alongWind*=inversesqrt(max(dot(alongWind,alongWind),.001));
    vec3 acrossWind=cross(n,alongWind);
    float ax=alpha*.75,ay=alpha*1.35;
    vec3 weightedHalf=vec3(dot(halfway,alongWind)/ax,dot(halfway,acrossWind)/ay,nh);
    float denominator=dot(weightedHalf,weightedHalf);
    float distribution=1./max(PI*ax*ay*denominator*denominator,.00001);
    float k=pow(roughness+1.,2.)*.125;
    float visibility=(nv/(nv*(1.-k)+k))*(nl/(nl*(1.-k)+k));
    float f=.0204+.9796*pow(1.-clamp(dot(halfway,view),0.,1.),5.);
    float specular=distribution*visibility*f/max(4.*nv,.05);
    specular=specular/(1.+specular/1.2);
    float facetVisibility=smoothstep(.015,.10,dot(ng,view));
    colour+=vec3(.60,.77,.96)*specular*.86*facetVisibility;
    // A breaking lip, scattered small whitecaps, then stretched cellular wakes.
    float crest=smoothstep(.57,.91,vBreaking);
    float foamSkin=pow(clamp(foamA.r*(.65+.35*foamA.b),0.,1.),.8);
    float lip=exp(-pow(phaseDistance(vPhase.x-.96)/.21,2.))*vEnergy;
    float froth=(crest*(.04+.48*foamSkin)+lip*(.10+.16*foamSkin))*smoothstep(.30,.68,foamPatch);
    float d=phaseDistance(vPhase.x-1.15);
    float trail=smoothstep(-1.85,-1.06,d)*(1.-smoothstep(-.52,.07,d));
    float wake=trail*vEnergy*smoothstep(.46,.76,foamPatch)*(.04+.96*foamSkin)*.20;
    float whitecaps=vShortFoam*smoothstep(.50,.80,foamPatch)*foamSkin*.35;
    vec4 foamState=texture2D(uFoamState,q/uFoamDomain+.5);
    float historyArea=1.-smoothstep(.88,.99,max(abs(q.x),abs(q.y))/(uFoamDomain*.5));
    float density=oceanFoamDensity(foamState),fresh=foamState.a;
    // A persistent wake describes the volume of entrained air, not a white
    // coat. Drainage opens dark lace in it at three independent scales.
    vec3 drain=texture2D(uFoamMap,windSpace/vec2(5.,19.)+vec2(.035,-.18)*uOceanTime).rgb;
    float lace=smoothstep(.17,.76,foamA.g*.39+drain.g*.61);
    float bubbles=pow(clamp(drain.r*(.6+.4*drain.b),0.,1.),.72);
    float lingering=density*(.08+.62*foamSkin)*mix(.22,1.,lace)*mix(1.,.48,foamState.b);
    float historyFoam=(lingering+fresh*(.035+.25*bubbles)*lace)*(.22+.78*smoothstep(.28,.72,foamB.g));
    float history=historyArea*uFoamHistory;
    float freshLip=smoothstep(.32,.75,foamPatch)*foamSkin*(lip*.20+crest*.18)*history;
    float aerated=mix(froth+wake,historyFoam,history);
    float foam=clamp(aerated+(1.-aerated)*(freshLip+whitecaps),0.,.94);
    // Some of the aerated water spills down the face as stretched curtains.
    // Keep the rest of the wave glassy and dark between those cascades.
    float apronFront=phaseDistance(vPhase.x-1.13);
    float dropping=smoothstep(-.015,.21,apronFront)*(1.-smoothstep(.49,1.20,apronFront));
    vec2 waterfallUV=vec2(windSpace.x/8.5,windSpace.y/47.-vWaveHeight/58.)+vec2(.005,-.14)*uOceanTime+vec2(.06*sin(vPhase.y),-.44*sin(apronFront));
    vec3 whitewater=texture2D(uFoamMap,waterfallUV).rgb;
    float curtain=smoothstep(.39,.79,whitewater.g*.64+drain.g*.36)*(.24+.76*whitewater.r);
    float stream=clamp(dropping*vEnergy*curtain*.57*mix(.32,1.,smoothstep(.24,.64,vBreaking)),0.,.59);
    // Wind tears the luminous crown into irregular streaks. Keep the
    // trough transparent between the plunging crest and its trailing wash.
    float crownPhase=apronFront-.25+(foamB.g-.5)*.30;
    float lipWidth=.13+.17*foamA.g+min(fwidth(crownPhase),.12);
    float tornLip=exp(-pow(crownPhase/lipWidth,2.));
    float ledge=tornLip*vEnergy*smoothstep(.22,.80,foamPatch)*(.32+.68*lace);
    foam=clamp(foam+(1.-foam)*(stream+ledge*.62),0.,.96);
    float veil=crown*(1.-abs(ng.y))*smoothstep(.48,.78,whitewater.g)
     *smoothstep(.32,.68,drain.g)*(.35+.65*max(dot(-ng,uMoon),0.));
    float fineBubbles=smoothstep(.22,.74,drain.r)*smoothstep(.28,.78,whitewater.g);
    foam+=.22*(1.-foam)*veil*fineBubbles;
    float rim=ledge*(1.-foam)*(.28+.72*(1.-nv));
    colour+=vec3(.034,.32,.37)*rim;
    colour+=vec3(.009,.042,.056)*dropping*vEnergy*(1.-foam)*smoothstep(.45,.86,curtain)*.78;
    // Fresh aeration is silver-white; old draining foam becomes wet, darker
    // and translucent instead of leaving a coat of frost on every wave.
    float freshAeration=smoothstep(.08,.48,max(fresh,max(freshLip*2.6,ledge)));
    vec3 aeration=mix(vec3(.23,.35,.39),vec3(.61,.68,.70),freshAeration);
    vec3 foamColour=aeration*(.38+.48*nl+.14*hemi)*(.88+.12*foamA.b);
    ${coastal?`
     vec2 contact=q-${shore};
     const vec2 incoming=vec2(.51,.86);
     float downstream=dot(contact,incoming),across=abs(dot(contact,vec2(-.86,.51)));
     float wetEdge=exp(-pow((length(contact)-13.)/8.,2.))*(1.-smoothstep(-2.,14.,downstream));
     float eddy=smoothstep(3.,11.,downstream)*(1.-smoothstep(15.,36.,downstream))*exp(-pow(across/(10.+max(0.,downstream)*.17),2.));
     float flecks=smoothstep(.30,.72,foamA.g*.54+drain.g*.46);
     float wash=clamp((wetEdge*.71+eddy*.37)*flecks*(.37+.63*foamSkin),0.,.61);
     foam=clamp(foam+wash,0.,.95);
     foamColour=mix(foamColour,vec3(.38,.48,.53),wash*.76);
     `:''}
    colour=mix(colour,foamColour,foam);
    float orbital=smoothstep(1200.,4500.,cameraPosition.y);
    float haze=(1.-exp(-pow(distanceToEye*.00020,1.55)))*(1.-orbital);
    colour=mix(colour,uHorizon,haze*.96);
    if(orbital>.001){vec3 sphereDirection=normalize(vWorld-vec3(0.,${WORLD_CENTER_Y}.,0.));colour=mix(colour,oceanWorldRadiance(sphereDirection,view,uMoon),orbital*.88);}
    gl_FragColor=vec4(colour,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const stride=sectors+1,positions=new Float32Array((rings+1)*stride*3),indices=new ((rings+1)*stride>65535?Uint32Array:Uint16Array)(rings*sectors*6);
 let offset=0;
 for(let r=0;r<=rings;r++){
  const radius=r<=innerRings?110*r/innerRings:r<=innerRings+nearRings?110+(r-innerRings)*(nearEdge-110)/nearRings:nearEdge+farAnchor*(Math.exp((r-innerRings-nearRings)/farRings*farLog)-1);
  for(let a=0;a<=sectors;a++){const angle=a/sectors*Math.PI*2,index=(r*stride+a)*3;positions[index]=Math.sin(angle)*radius;positions[index+1]=BASE;positions[index+2]=-Math.cos(angle)*radius;}
 }
 for(let r=0;r<rings;r++)for(let a=0;a<sectors;a++){const p=r*stride+a,b=p+stride;indices.set([p,b+1,b,p,p+1,b+1],offset);offset+=6;}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3));geometry.setIndex(new T.BufferAttribute(indices,1));
 const ocean=new T.Mesh(geometry,material);ocean.name='Twelve-kilometre ocean with rolling breakers';ocean.frustumCulled=false;root.add(ocean);
 const spindrift=createOceanSpindrift(root,{mobile,uniforms,surfaceGLSL:surface,onChange});
 // A small, real point field catches the breaking lip as drifting silver mist.
 // It shares the same displacement equations, so particles cannot detach from
 // the swell when time is paused or the user moves around the temple.
 let seed=0x534541;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const sprayCount=mobile?1800:4800,sprayAnchors=new Float32Array(sprayCount*3),sprayLife=new Float32Array(sprayCount),spraySize=new Float32Array(sprayCount);
 for(let i=0;i<sprayCount;i++){const angle=random()*Math.PI*2,radius=270+Math.pow(random(),1.42)*1650;sprayAnchors.set([Math.cos(angle)*radius,0,Math.sin(angle)*radius],i*3);sprayLife[i]=random();spraySize[i]=.65+random()*2.2;}
 const sprayGeometry=new T.BufferGeometry();sprayGeometry.setAttribute('position',new T.BufferAttribute(sprayAnchors,3));sprayGeometry.setAttribute('aLife',new T.BufferAttribute(sprayLife,1));sprayGeometry.setAttribute('aSize',new T.BufferAttribute(spraySize,1));
 const sprayMaterial=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:true,
  vertexShader:`uniform float uOceanTime;attribute float aLife,aSize;varying float vAlpha,vMist,vAge,vSeed;${surface}
   void main(){
    float age=fract(aLife+uOceanTime*.19);
    vec2 anchor=position.xz;
    float birth=uOceanTime-age/.19;
    OceanSurface seed=oceanSurface(anchor,birth);
    float launchPhase=sprayLaunchPhase(anchor);
    float delta=atan(sin(seed.phaseA-launchPhase),cos(seed.phaseA-launchPhase));
    anchor-=seed.gradientA*delta/max(dot(seed.gradientA,seed.gradientA),.00001);
    OceanSurface sea=oceanSurface(anchor,birth);
    vMist=step(1.8,aSize);vAge=age;vSeed=aLife*31.;
    vec3 centre=vec3(0.,${WORLD_CENTER_Y}.,0.);
    float radius=length(sea.p-centre);
    vec3 wind=vec3(.544,0.,.839);
    wind=normalize(wind-sea.outward*dot(wind,sea.outward));
    float gust=.5+.5*sin(dot(anchor,vec2(-.839,.544))*.012+birth*.21+aLife*4.);
    vec3 direction=normalize(sea.outward+wind*(age*mix(75.,140.,vMist)/radius));
    float lift=age*(1.-age)*(42.+28.*gust);
    vec3 p=centre+direction*(radius+1.+lift);
    float distanceToEye=length(cameraPosition-p);
    vAlpha=sea.breaking*sin(age*3.14159265)*(1.-age)*(.48+.52*gust)*(1.-smoothstep(1500.,2400.,distanceToEye));
    gl_PointSize=clamp(aSize*mix(2350.,8400.,vMist)/distanceToEye,1.2,32.);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying float vAlpha,vMist,vAge,vSeed;void main(){vec2 p=gl_PointCoord-.5;vec2 droplet=p*vec2(.78,1.14);vec2 plume=p*vec2(.70,1.85);plume.y+=sin(plume.x*13.+vSeed+vAge*4.)*.042;float folds=.66+.17*sin(plume.x*29.+plume.y*17.+vSeed)+.17*sin(plume.x*53.-plume.y*31.-vAge*6.);float soft=mix(exp(-dot(droplet,droplet)*24.),exp(-dot(plume,plume)*11.)*folds,vMist);float alpha=soft*vAlpha*mix(.48,.045,vMist);if(alpha<.003)discard;gl_FragColor=vec4(.55,.65,.72,alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 const spray=new T.Points(sprayGeometry,sprayMaterial);spray.name='Windblown spray on the breaking lips';spray.frustumCulled=false;root.add(spray);
 onChange();
 return{
  root,
  get breakerPhase(){
   // Same incoming front as oceanSurface, including the moving phase warp.
   return animated?offshorePhase+.12*Math.sin((offshoreX*.544+offshoreZ*.839)*.019+time*.073)-time*mainOmega:null;
  },
  update(dt,eye,motion){if(disposed)return false;animated=!!motion;const delta=animated?Math.max(0,Math.min(Number(dt)||0,.1)):0;if(delta){time+=delta;uniforms.uOceanTime.value=time;}const foamChanged=foamSimulation.update(time,delta,animated);uniforms.uFoamState.value=foamSimulation.texture;uniforms.uFoamHistory.value=foamSimulation.diagnostics().initialized?1:0;return !!delta||foamChanged;},
  diagnostics:()=>({kind:'rolling-flood-ocean',time:+time.toFixed(4),animated,displacedGeometry:true,swells:3,waveLayers:6,
   baseHeight:BASE,crestUpperBound:+crestUpperBound.toFixed(4),centralCalmRadius:CALM,span:SPAN,
   triangles:geometry.index.count/3+spindrift.diagnostics().triangles,surfaceTriangles:geometry.index.count/3,lod:'dense near-field / logarithmic horizon',bandLimited:true,geometryDetailRadius:1800,rings,sectors,rolledCrests:true,curledSurface:true,mainChop,profile,contactFoam:coastal,littoralSpilling:coastal,coastalShoaling:coastal,shoalCrestLift:shoalLift,crestFaceCascades:true,wideBoreShoulder:true,crestCurlMetres:mainCurl,wavelengthMetres:+(Math.PI*2/mainFrequency).toFixed(1),analyticNormals:true,sphericalWorld:true,worldRadius:WORLD_RADIUS,worldCenterY:WORLD_CENTER_Y,
   foam:'advected and decaying aeration from real compression',foamSimulation:foamSimulation.diagnostics(),spindrift:spindrift.diagnostics(),dominantStormFront:true,windStretchedSpindrift:true,windRippleLayers:3,subHorizonReflections:true,wetFoamAgeing:true,detailMapsLoaded,detailMapFailures,detailTextureSize:[1024,1024],detailTextureFiles:2,detailTexturesLocal:true,translucentLips:true,mainWavePeriod:+(Math.PI*2/mainOmega).toFixed(2),sprayParticles:sprayCount,sprayOnMovingCrests:true,skyReflections:!!environmentTexture,photographicSkyReflection:!!photographUniforms,windAlignedGlints:true,crestFoamShear:true,externalTextures:0,disposed}),
  dispose(){if(disposed)return;disposed=true;animated=false;foamSimulation.dispose();spindrift.dispose();geometry.dispose();material.dispose();sprayGeometry.dispose();sprayMaterial.dispose();for(const t of textures)t.dispose();root.removeFromParent();root.clear();}
 };
}
