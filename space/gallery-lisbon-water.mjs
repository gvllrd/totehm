import {WORLD_CENTER_Y,WORLD_RADIUS} from './gallery-drowned-planet.mjs';

export const CRISTO_REI_LOCATION=Object.freeze({x:-500,z:-570,yaw:Math.atan2(500,570),scale:3.5});
export const PONTE_25_ABRIL_LOCATION=Object.freeze({x:95,z:-870,yaw:Math.PI*.486,scale:1.17});
export const CRISTO_PEDESTAL_HEIGHT=82;
export const CRISTO_STATUE_HEIGHT=28;
export const STATUE_FOOT_CLEARANCE=32;
export const LIBERTY_ANCHOR=Object.freeze({x:-300,z:-167,scale:4.2,yaw:Math.atan2(300,167)});
export const BRIDGE_DECK_LOCAL_Y=79;
export const BRIDGE_DECK_DEPTH=76;
export const CRISTO_WAVE_SHADOW=Object.freeze({inner:24,outer:110,transmission:.029});
export const LIBERTY_WAVE_SHADOW=Object.freeze({inner:65,outer:150,transmission:.035});

export function stillOceanHeight(x,z){
 const rho=Math.hypot(x,z);
 return WORLD_CENTER_Y+Math.sqrt(Math.max(0,(WORLD_RADIUS-rho)*(WORLD_RADIUS+rho)));
}

export function oceanDomain(x,z){
 const radius=Math.hypot(x,z);
 const scale=radius?WORLD_RADIUS*Math.asin(Math.min(1,radius/WORLD_RADIUS))/radius:1;
 return [x*scale,z*scale];
}

export function statueFeetHeight({x,z}){
 return stillOceanHeight(x,z)+STATUE_FOOT_CLEARANCE;
}

export function bridgeHeight(x,z,localY){
 return stillOceanHeight(x,z)-BRIDGE_DECK_DEPTH+(localY-BRIDGE_DECK_LOCAL_Y)*PONTE_25_ABRIL_LOCATION.scale;
}
