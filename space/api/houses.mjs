// totehm.space · /api/houses: the galleries, or the tattoo studios, of one city, with the address they publish.
// Read for a call for offers (TOTEHM_OS/GALERIES.md): the base names the city and gives a key that lives ten minutes, the `gallery`
// function brings the key here, and this page answers with the houses, the surest first. Without a key it reads nothing.
//
// The houses come from Overture Maps, the open directory of places (overturemaps.org, CDLA-Permissive 2.0 and Apache 2.0): one table of
// a hundred million rows on a public shelf, cut into blocks that each cover a piece of the earth. Only the blocks of the city are
// opened, and of these only the columns we need. The borders of the city come from OpenStreetMap (© OpenStreetMap contributors, ODbL).
// No website is opened and no address is guessed. It runs here because a Supabase function may compute for two seconds only.
import {parquetRead} from 'hyparquet';
import {decompress} from 'fzstd';
import {SB_URL,SB_ANON} from '../lisbon-street-access.mjs';

const WHO='TOTEHM/1.0 (+https://www.totehm.space)';   // the map asks who calls
const SHELF='https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/stac/';
const KINDS={gallery:['art_gallery'],tattoo:['tattoo','tattoo_and_piercing']};
const MAIL=/^[^@\s]{1,100}@[^@\s]+\.[^@\s.]{2,}$/;
const SURE=.5;   // below, the directory itself doubts that the place exists

const ask=async(get,url,range)=>{
  const response=await get(url,{headers:{'User-Agent':WHO,...(range&&{Range:'bytes='+range})},signal:AbortSignal.timeout(20_000)});
  if(!response.ok)throw new Error(new URL(url).hostname+' '+response.status);
  return response;
};
const json=async(get,url)=>(await ask(get,url)).json();

/** The borders of the city, one box for each of its parts: an island far away does not open the whole ocean. When the map draws
 *  none: eight kilometres around its centre. */
async function borders(town,get){
  const where=new URLSearchParams({format:'jsonv2',limit:'1',featureType:'city',polygon_geojson:'1',polygon_threshold:'0.001',city:town.city,...(town.country&&{country:town.country})});
  const [spot]=await json(get,'https://nominatim.openstreetmap.org/search?'+where);
  if(!spot)throw new Error('not_on_the_map');
  const shape=spot.geojson,parts=shape?.type==='Polygon'?[shape.coordinates]:shape?.type==='MultiPolygon'?shape.coordinates:[];
  if(!parts.length){
    const x=+spot.lon,y=+spot.lat,up=8/111.32,side=up/Math.cos(y*Math.PI/180);
    return {boxes:[[x-side,y-up,x+side,y+up]],holds:(a,b)=>((a-x)/side)**2+((b-y)/up)**2<=1};
  }
  const inside=(ring,x,y)=>ring.reduce((odd,[ax,ay],i)=>{
    const [bx,by]=ring.at(i-1);
    return (ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax?!odd:odd;
  },false);
  const span=(ring,side)=>ring.reduce(([low,high],point)=>[Math.min(low,point[side]),Math.max(high,point[side])],[Infinity,-Infinity]);
  return {boxes:parts.map(([edge])=>{const [w,e]=span(edge,0),[s,n]=span(edge,1);return [w,s,e,n];}),
    holds:(x,y)=>parts.some(([edge,...holes])=>inside(edge,x,y)&&!holes.some(hole=>inside(hole,x,y)))};
}

/* ── The end of a file says where each block lies and where its columns stand: three megabytes for five hundred blocks of sixty
   columns. It is written in Thrift (compact); only what is asked is read, the rest is stepped over. ── */
const KIND=['operating_status','taxonomy.primary'],HOUSE=[['confidence','websites.list.element','emails.list.element'],['names.primary'],['bbox.xmin','bbox.ymin']];
const EDGES=['bbox.xmin','bbox.ymin','bbox.xmax','bbox.ymax'],asked=new Set([...KIND,...HOUSE.flat(),...EDGES]);
const text=bytes=>new TextDecoder().decode(bytes),changed=()=>new Error('directory_changed');
export function footer(bytes){
  let at=0;
  const uint=()=>{for(let n=0,unit=1;;unit*=128){const byte=bytes[at++];n+=(byte&127)*unit;if(byte<128)return n;}};
  const int=()=>{const n=uint();return n%2?-(n+1)/2:n/2;};
  const fields=each=>{for(let id=0,head;(head=bytes[at++]);){id=head>>4?id+(head>>4):int();each(id,head&15);}};
  const items=each=>{const head=bytes[at++];for(let n=head>>4===15?uint():head>>4;n>0;n--)each(head&15);};
  const read=kind=>{
    if(kind<3)return kind===1;
    if(kind===3)return bytes[at++];
    if(kind<7)return int();
    if(kind===7)return void(at+=8);
    if(kind===8){const size=uint();return bytes.subarray(at,at+=size);}
    if(kind===9||kind===10){const list=[];items(one=>list.push(read(one)));return list;}
    if(kind===12){const one={};fields((id,kind)=>{one[id]=read(kind);});return one;}
    throw changed();
  };
  const skip=kind=>{
    if(kind<3)return;
    if(kind===3)at++;
    else if(kind<7)while(bytes[at++]>127);
    else if(kind===7)at+=8;
    else if(kind===8){const size=uint();at+=size;}
    else if(kind===9||kind===10)items(skip);
    else if(kind===12)fields((_,kind)=>skip(kind));
    else throw changed();
  };
  let schema=[];const blocks=[];
  fields((id,kind)=>{
    if(id===2)schema=read(kind);
    else if(id!==4)skip(kind);
    else items(()=>{
      const block={rows:0,columns:{}};
      fields((id,kind)=>{
        if(id===3)block.rows=read(kind);
        else if(id!==1)skip(kind);
        else items(()=>fields((id,kind)=>{
          if(id!==3)return skip(kind);
          const chunk={};let path='';
          fields((id,kind)=>{   // 1 type, 2 encodings, 3 path, then the places and the figures of this column
            if(id>3&&!asked.has(path))return skip(kind);
            chunk[id]=read(kind);
            if(id===3)path=chunk[3].map(text).join('.');
          });
          if(asked.has(path))block.columns[path]=chunk;
        }));
      });
      blocks.push(block);
    });
  });
  return {schema,blocks};
}
/** The ends of a column in one block, from its figures: 6 the smallest, 5 the largest. */
function end(block,path,which){
  const chunk=block.columns[path],said=chunk?.[12]?.[which];
  if(!said)throw changed();
  const view=new DataView(said.buffer,said.byteOffset,said.byteLength);
  return chunk[1]===4?view.getFloat32(0,true):view.getFloat64(0,true);
}
/** What the reader needs to open a few columns of one block: only the branches that lead to them. */
const TYPES=['BOOLEAN','INT32','INT64','INT96','FLOAT','DOUBLE','BYTE_ARRAY','FIXED_LEN_BYTE_ARRAY'],CODECS=['UNCOMPRESSED','SNAPPY','GZIP','LZO','BROTLI','LZ4','ZSTD','LZ4_RAW'];
function part(schema,block,paths){
  let next=0;
  const branch=above=>{
    const one=schema[next++],name=text(one[4]),path=above===null?'':above?above+'.'+name:name,under=Array.from({length:one[5]??0},()=>branch(path)).filter(leaf=>leaf.length);
    if(one[5]?!under.length:!paths.includes(path))return [];
    return [{name,type:TYPES[one[1]],repetition_type:['REQUIRED','OPTIONAL','REPEATED'][one[3]],num_children:one[5]&&under.length,converted_type:{0:'UTF8',3:'LIST'}[one[6]]},...under.flat()];
  };
  const columns=paths.map(path=>{
    const chunk=block.columns[path];
    if(!chunk)throw changed();
    return {file_offset:0n,meta_data:{type:TYPES[chunk[1]],encodings:[],path_in_schema:path.split('.'),codec:CODECS[chunk[4]],num_values:BigInt(chunk[5]),total_uncompressed_size:BigInt(chunk[6]),
      total_compressed_size:BigInt(chunk[7]),data_page_offset:BigInt(chunk[9]),dictionary_page_offset:chunk[11]?BigInt(chunk[11]):undefined}};
  });
  return {version:2,schema:branch(null),num_rows:BigInt(block.rows),metadata_length:0,row_groups:[{columns,num_rows:BigInt(block.rows),total_byte_size:0n}]};
}

/** The houses of one kind inside the borders of a city, the surest first. */
export async function readCity(town,get=fetch){
  const {boxes,holds}=await borders(town,get),kinds=KINDS[town.segment]??[],found=[],work=[];
  const meets=([w,s,e,n])=>boxes.some(box=>w<=box[2]&&e>=box[0]&&s<=box[3]&&n>=box[1]);
  const shelf=href=>json(get,new URL(new URL(href).pathname.slice(1),SHELF).href);
  const {latest}=await json(get,SHELF+'catalog.json'),{links}=await json(get,SHELF+latest+'/places/place/collection.json');
  const files=await Promise.all(links.filter(link=>link.rel==='item').map(link=>shelf(link.href)));
  if(!files.length)throw changed();
  for(const file of files.filter(file=>meets(file.bbox))){
    const {href,'file:size':size}=file.assets.aws,slice=async(from,to)=>(await ask(get,href,from+'-'+(to-1))).arrayBuffer();
    const last=async wanted=>new Uint8Array(await slice(Math.max(0,size-wanted),size)),length=tail=>new DataView(tail.buffer,tail.byteLength-8).getUint32(0,true)+8;
    let tail=await last(4_000_000);
    if(length(tail)>tail.byteLength)tail=await last(length(tail));
    const {schema,blocks}=footer(tail.subarray(tail.byteLength-length(tail),tail.byteLength-8));
    blocks.forEach((block,n)=>{
      if(!meets([end(block,EDGES[0],6),end(block,EDGES[1],6),end(block,EDGES[2],5),end(block,EDGES[3],5)]))return;
      const take=async paths=>{
        const said={};
        await parquetRead({file:{byteLength:size,slice},metadata:part(schema,block,paths),compressors:{ZSTD:(input,length)=>decompress(input,new Uint8Array(length))},
          onChunk:({columnName,columnData})=>{said[columnName]=said[columnName]?[...said[columnName],...columnData]:columnData;}});
        return said;
      };
      work.push(async()=>{
        const {taxonomy,operating_status:stands}=await take(KIND),rows=[];
        for(let i=0;i<block.rows;i++)if(kinds.includes(taxonomy[i]?.primary)&&!/closed/.test(stands[i]??''))rows.push(i);
        if(!rows.length)return;
        const {confidence,websites,emails,names,bbox}=Object.assign({},...await Promise.all(HOUSE.map(take)));
        for(const i of rows){
          const name=names[i]?.primary?.trim();
          if(!name||!(confidence[i]>=SURE)||!holds(bbox[i].xmin,bbox[i].ymin))continue;
          found.push({ref:[latest,file.id,n,i].join('/'),name,email:emails[i]?.find(one=>MAIL.test(one))?.toLowerCase()??null,site:websites[i]?.[0]??null,sure:confidence[i]});
        }
      });
    });
  }
  await Promise.all(Array.from({length:8},async()=>{for(let one;(one=work.shift());)await one();}));
  return found.sort((a,b)=>b.sure-a.sure||a.ref.localeCompare(b.ref)).map(({sure,...house})=>house);
}

/** Which city a key opens: the base says, this page never chooses. */
async function townOf(key){
  const response=await fetch(SB_URL+'/rest/v1/rpc/gallery_town',{method:'POST',headers:{apikey:SB_ANON,authorization:'Bearer '+SB_ANON,'Content-Type':'application/json'},body:JSON.stringify({p_key:key}),signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw new Error('base '+response.status);
  return response.json();
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({error:'method'});}
  let key='';
  try{key=String(req.body?.key??'');}catch{}   // a body that is not JSON
  if(!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key))return res.status(404).json({error:'not_found'});
  try{
    const town=await townOf(key);
    if(!town)return res.status(404).json({error:'not_found'});
    return res.status(200).json({places:await readCity(town)});
  }catch(error){return res.status(502).json({error:String(error?.message??error).slice(0,300)});}
}
