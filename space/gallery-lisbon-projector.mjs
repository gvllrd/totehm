import * as T from './vendor/three-0.180.0.mjs';
import {LISBON_FRONT_NAMES} from './lisbon-first-page.mjs';

export const LISBON_PROJECTOR_PORTS=Object.freeze(LISBON_FRONT_NAMES.map((_,index)=>{
 const angle=index*2*Math.PI/LISBON_FRONT_NAMES.length;
 return Object.freeze([Math.cos(angle)*1.32,-.021,Math.sin(angle)*1.32]);
}));

export const LISBON_SIGN_STENCIL_BIT=1;
const sides=8;
const sections=10;
const verticesPerBeam=sides*(sections+1);
const apertureEnd=.16;
const fluxSides=[
 [-1.0,.22,.78],[-.50,-.62,.45],[.21,.84,.62],[.73,-.50,.52],[1.0,.37,.86]
];
const returnArcs=[[-.28,.78],[.32,.56]];
const linesPerSign=fluxSides.length+returnArcs.length;
const signStencil={
 stencilWrite:true,stencilRef:LISBON_SIGN_STENCIL_BIT,stencilFuncMask:LISBON_SIGN_STENCIL_BIT,
 stencilFunc:T.NotEqualStencilFunc,stencilWriteMask:0
};

function createFluxLines(count){
 const samples=28,geometry=new T.InstancedBufferGeometry();
 const vertices=[],triangles=[];
 for(let i=0;i<=samples;i++){
  vertices.push(i/samples,-1,0,i/samples,1,0);
  const j=i*2;
  if(i<samples)triangles.push(j,j+1,j+2,j+1,j+3,j+2);
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setIndex(triangles);
 geometry.instanceCount=count;
 const attribute=(name,size)=>{
  const value=new T.InstancedBufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute(name,value);return value;
 };
 const start=attribute('aStart',3),end=attribute('aEnd',3);
 const controlA=attribute('aControlA',3),controlB=attribute('aControlB',3),style=attribute('aStyle',3);
 const material=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthTest:true,depthWrite:false,toneMapped:false,
  ...signStencil,uniforms:{time:{value:0}},
  vertexShader:`
   attribute vec3 aStart;
   attribute vec3 aEnd;
   attribute vec3 aControlA;
   attribute vec3 aControlB;
   attribute vec3 aStyle;
   varying vec2 vRibbon;
   varying vec3 vStyle;
   void main(){
    float t=position.x,s=1.0-t;
    vec3 curve=s*s*s*aStart+3.0*s*s*t*aControlA+3.0*s*t*t*aControlB+t*t*t*aEnd;
    vec3 tangent=s*s*(aControlA-aStart)+2.0*s*t*(aControlB-aControlA)+t*t*(aEnd-aControlB);
    vec4 point=modelViewMatrix*vec4(curve,1.0);
    vec3 velocity=mat3(modelViewMatrix)*tangent;
    vec2 along=normalize(velocity.xy*point.z-point.xy*velocity.z+vec2(0.00001,0.0));
    float width=mix(0.049,0.087,aStyle.x);
    point.xy+=vec2(-along.y,along.x)*position.y*width;
    vRibbon=position.xy;vStyle=aStyle;
    gl_Position=projectionMatrix*point;
   }
  `,
  fragmentShader:`
   uniform float time;
   varying vec2 vRibbon;
   varying vec3 vStyle;
   void main(){
    float t=vRibbon.x,side=abs(vRibbon.y);
    float core=1.0-smoothstep(0.04,0.32,side);
    float halo=pow(1.0-side,2.4);
    // A soft packet leaves the aperture and travels towards its sign.
    float cycle=fract(t*mix(2.35,1.0,vStyle.z)-time*0.72+vStyle.y);
    float packet=exp(-pow((cycle-0.52)/0.13,2.0));
    float receiver=exp(-(1.0-t)*15.0);
    float lowerField=smoothstep(0.46,0.88,t);
    float mainLine=smoothstep(0.58,0.78,vStyle.x);
    float link=smoothstep(0.005,0.19,t)*mix(lowerField,1.0,mainLine);
    float port=exp(-t*24.0)*mainLine;
    float arc=sin(t*3.14159265);
    float intensity=vStyle.x*mix(link*(mix(0.14,0.44,mainLine)+0.48*packet)+receiver*0.48+port*0.38,arc*(0.31+0.54*packet),vStyle.z);
    // Recover the silver contour of the earlier projection over the dark field.
    vec3 light=mix(vec3(0.084,0.108,0.139),vec3(0.24,0.27,0.30),max(max(packet,receiver),port));
    gl_FragColor=vec4(light,intensity*(core*0.72+halo*0.28));
    #include <colorspace_fragment>
   }
  `
 });
 const mesh=new T.Mesh(geometry,material);
 mesh.name='Magnetic flux lines between the saucer and the sign mounts';
 mesh.frustumCulled=false;mesh.raycast=()=>{};
 return {mesh,start,end,controlA,controlB,style,
  upload(time){
   for(const attribute of [start,end,controlA,controlB,style])attribute.needsUpdate=true;
   material.uniforms.time.value=time;
  },
  dispose(){geometry.dispose();material.dispose();}
 };
}

function makeReceivers(signs){
 const inverse=new T.Matrix4(),transform=new T.Matrix4(),part=new T.Box3();
 return signs.map(({id,group,face,hitTargets})=>{
  group.updateWorldMatrix(true,true);
  inverse.copy(group.matrixWorld).invert();
  const bounds=new T.Box3();
  for(const body of hitTargets){
   body.geometry.computeBoundingBox();
   transform.multiplyMatrices(inverse,body.matrixWorld);
   bounds.union(part.copy(body.geometry.boundingBox).applyMatrix4(transform));
  }
  const corners=[],{min,max}=bounds;
  for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
   corners.push(new T.Vector3(x,y,z));
  }
  const body=hitTargets[0],faceBounds=body.geometry.boundingBox;
  const contact=new T.Vector3((faceBounds.min.x+faceBounds.max.x)/2,T.MathUtils.lerp(faceBounds.min.y,faceBounds.max.y,.88),faceBounds.max.z);
  return{id,group,body,contact,held:!face.userData.groundMarking,center:bounds.getCenter(new T.Vector3()),corners,anchor:new T.Vector3(),
   poleWidth:face.geometry.parameters.width*.5};
 });
}

export function createLisbonSignRays(parent,signs){
 const receivers=makeReceivers(signs);
 const projectedPaint=receivers.filter(receiver=>!receiver.held);
 const geometry=new T.BufferGeometry(),vertices=projectedPaint.length*verticesPerBeam;
 const points=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
 const layers=new T.Float32BufferAttribute(new Float32Array(vertices),1),indices=[];
 const flux=createFluxLines((receivers.length-projectedPaint.length)*linesPerSign);
 for(let i=0;i<projectedPaint.length;i++){
  const first=i*verticesPerBeam;
  for(let ring=0;ring<=sections;ring++){
   const start=first+ring*sides,end=start+sides;
   for(let j=0;j<sides;j++){
    const next=(j+1)%sides;
    layers.setX(start+j,ring/sections);
    if(ring<sections)indices.push(start+j,start+next,end+j,start+next,end+next,end+j);
   }
  }
 }
 geometry.setAttribute('position',points);geometry.setAttribute('aLayer',layers);geometry.setIndex(indices);
 const material=new T.ShaderMaterial({
  transparent:true,blending:T.NormalBlending,side:T.BackSide,depthTest:true,depthWrite:false,toneMapped:false,
  ...signStencil,
  vertexShader:`
   attribute float aLayer;
   varying float vLayer;
   varying vec3 vNormalView;
   varying vec3 vPositionView;
   void main(){
    vec4 point=modelViewMatrix*vec4(position,1.0);
    vLayer=aLayer;
    vNormalView=normalMatrix*normal;
    vPositionView=point.xyz;
    gl_Position=projectionMatrix*point;
   }
  `,
  fragmentShader:`
   varying float vLayer;
   varying vec3 vNormalView;
   varying vec3 vPositionView;
   void main(){
    float facing=abs(dot(normalize(vNormalView),normalize(-vPositionView)));
    float skin=smoothstep(0.02,0.62,facing);
    float depth=vLayer;
    float rise=smoothstep(0.04,0.27,depth);
    float fall=1.0-smoothstep(0.8,1.0,depth);
    gl_FragColor=vec4(0.007,0.010,0.014,(0.035+0.080*skin)*rise*fall);
    #include <colorspace_fragment>
   }
  `
 });
 const mesh=new T.Mesh(geometry,material);
 mesh.name='Lisbon saucer — ground projections';
 mesh.frustumCulled=false;mesh.visible=false;mesh.raycast=()=>{};
 mesh.add(flux.mesh);
 parent.add(mesh);

 const source=new T.Vector3(),center=new T.Vector3(),axis=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
 const corner=new T.Vector3(),section=new T.Vector3(),point=new T.Vector3();
 const poleAxis=new T.Vector3(),poleRight=new T.Vector3(),poleUp=new T.Vector3();
 const inverse=new T.Matrix4(),objectMatrix=new T.Matrix4();
 const coordinates=[];
 function update(projector,elapsed){
  if(!projector||!mesh.visible)return;
  projector.updateWorldMatrix(true,false);
  parent.updateWorldMatrix(true,false);
  inverse.copy(parent.matrixWorld).invert();
  let line=0,paint=0;
  for(let index=0;index<receivers.length;index++){
   const receiver=receivers[index];
   const {group,body,contact,corners,center:objectCenter,anchor,held,poleWidth}=receiver;
   group.updateWorldMatrix(true,false);body.updateWorldMatrix(false,false);
   objectMatrix.multiplyMatrices(inverse,group.matrixWorld);
   anchor.copy(contact).applyMatrix4(body.matrixWorld).applyMatrix4(inverse);
   source.fromArray(LISBON_PROJECTOR_PORTS[index]).applyMatrix4(projector.matrixWorld).applyMatrix4(inverse);
   right.set(1,0,0).transformDirection(objectMatrix);

   if(held){
    // The lines flare between the poles and converge on the top of the metal sign.
    receiver.firstLine=line;
    poleAxis.copy(anchor).sub(source).normalize();
    poleRight.copy(right).addScaledVector(poleAxis,-right.dot(poleAxis)).normalize();
    poleUp.crossVectors(poleAxis,poleRight).normalize();
    const spread=T.MathUtils.clamp(poleWidth*.62,.28,.66);
    const sway=.065*Math.sin(index*1.41+elapsed*.73);
    for(const [across,around,strength] of fluxSides){
     flux.start.setXYZ(line,source.x,source.y,source.z);
     point.copy(anchor).addScaledVector(poleRight,across*.16).addScaledVector(poleUp,around*.08);
     flux.end.setXYZ(line,point.x,point.y,point.z);
     point.copy(source).lerp(anchor,.26).addScaledVector(poleRight,spread*across+sway)
      .addScaledVector(poleUp,spread*around*.67);
     flux.controlA.setXYZ(line,point.x,point.y,point.z);
     point.copy(source).lerp(anchor,.72).addScaledVector(poleRight,spread*across*.84+sway)
      .addScaledVector(poleUp,spread*around*.84);
     flux.controlB.setXYZ(line,point.x,point.y,point.z);
     flux.style.setXYZ(line,strength,(index*.173+line*.071)%1,0);
     line++;
    }
    // Close the visible field around the receiver with short return paths.
    const radius=T.MathUtils.clamp(poleWidth*.54,.34,.65);
    for(const [tilt,strength] of returnArcs){
     point.copy(anchor).addScaledVector(poleRight,-radius*.54);
     flux.start.setXYZ(line,point.x,point.y,point.z);
     point.copy(anchor).addScaledVector(poleRight,radius*.54);
     flux.end.setXYZ(line,point.x,point.y,point.z);
     point.copy(anchor).addScaledVector(poleRight,-radius).addScaledVector(poleAxis,-radius*1.65)
      .addScaledVector(poleUp,radius*tilt);
     flux.controlA.setXYZ(line,point.x,point.y,point.z);
     point.addScaledVector(poleRight,2*radius).addScaledVector(poleUp,-radius*tilt*1.4);
     flux.controlB.setXYZ(line,point.x,point.y,point.z);
     flux.style.setXYZ(line,strength,(index*.173+line*.071)%1,1);
     line++;
    }
    continue;
   }

   center.copy(objectCenter).applyMatrix4(objectMatrix);
   axis.copy(center).sub(source).normalize();
   right.addScaledVector(axis,-right.dot(axis)).normalize();
   up.crossVectors(axis,right).normalize();
   let endDistance=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
   // Project every corner from the port onto a plane past the entire object.
   for(let j=0;j<corners.length;j++){
    corner.copy(corners[j]).applyMatrix4(objectMatrix).sub(source);
    const depth=Math.max(.1,corner.dot(axis));
    endDistance=Math.max(endDistance,depth);
    const x=corner.dot(right)/depth,y=corner.dot(up)/depth;
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
   }
   endDistance+=apertureEnd;
   minX*=endDistance;maxX*=endDistance;minY*=endDistance;maxY*=endDistance;
   const span=Math.min(maxX-minX,maxY-minY),pad=.05+span*.07;
   minX-=pad;maxX+=pad;minY-=pad;maxY+=pad;
   const bevel=Math.min(pad*1.55,(maxX-minX)*.23,(maxY-minY)*.23);
   coordinates[0]=minX+bevel;coordinates[1]=minY;
   coordinates[2]=maxX-bevel;coordinates[3]=minY;
   coordinates[4]=maxX;coordinates[5]=minY+bevel;
   coordinates[6]=maxX;coordinates[7]=maxY-bevel;
   coordinates[8]=maxX-bevel;coordinates[9]=maxY;
   coordinates[10]=minX+bevel;coordinates[11]=maxY;
   coordinates[12]=minX;coordinates[13]=maxY-bevel;
   coordinates[14]=minX;coordinates[15]=minY+bevel;
   const cx=(minX+maxX)/2,cy=(minY+maxY)/2;
   const throat=.034/Math.hypot(maxX-cx,maxY-cy);
   const first=paint*verticesPerBeam;
   receiver.apertureOffset=first+sections*sides;
   paint++;
   for(let ring=0;ring<=sections;ring++){
    const t=ring/sections;
    const radius=T.MathUtils.lerp(throat,1,t);
    section.copy(source).addScaledVector(axis,endDistance*t).addScaledVector(right,cx*t).addScaledVector(up,cy*t);
    for(let j=0;j<sides;j++){
     point.copy(section).addScaledVector(right,(coordinates[j*2]-cx)*radius).addScaledVector(up,(coordinates[j*2+1]-cy)*radius);
     points.setXYZ(first+ring*sides+j,point.x,point.y,point.z);
    }
   }
  }
  points.needsUpdate=true;
  geometry.computeVertexNormals();
  flux.upload(elapsed);
 }
 return{mesh,update,
  diagnostics(projector){
   const sample=new T.Vector3(),midpoint=new T.Vector3();
   projector.updateWorldMatrix(true,false);
   mesh.updateWorldMatrix(true,false);
   const read=(attribute,index)=>sample.fromBufferAttribute(attribute,index).applyMatrix4(mesh.matrixWorld).toArray();
   return receivers.map(({id,anchor,group,corners,held,firstLine,apertureOffset},i)=>{
    const from=sample.fromArray(LISBON_PROJECTOR_PORTS[i]).applyMatrix4(projector.matrixWorld).toArray();
    const to=sample.copy(anchor).applyMatrix4(mesh.matrixWorld).toArray();
    const bounds=corners.map(corner=>sample.copy(corner).applyMatrix4(group.matrixWorld).toArray());
    if(!held)return {id,from,to,held,bounds,aperture:Array.from({length:sides},(_,j)=>read(points,apertureOffset+j))};
    const sampleLine=line=>{
     const start=read(flux.start,line),end=read(flux.end,line);
     // At half distance the control points carry three quarters of the cubic.
     midpoint.fromArray(start).add(sample.fromArray(end)).multiplyScalar(.125);
     midpoint.addScaledVector(sample.fromArray(read(flux.controlA,line)),.375);
     midpoint.addScaledVector(sample.fromArray(read(flux.controlB,line)),.375);
     return {from:start,to:end,mid:midpoint.toArray()};
    };
    const filaments=fluxSides.map((_,j)=>sampleLine(firstLine+j));
    const returns=returnArcs.map((_,j)=>sampleLine(firstLine+fluxSides.length+j));
    return {id,from,to,held,bounds,filaments,returns};
   });
  },
  dispose(){mesh.removeFromParent();flux.dispose();geometry.dispose();material.dispose();}
 };
}
