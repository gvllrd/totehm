/* ══ Catalogue Streetwear · source commune COM et Boutique ══ */
const STREETWEAR_CATALOG=(()=>{
  const order=['XS','S','M','L','XL','2XL','3XL','4XL','5XL'];
  const remaining=row=>Math.max((row?.max_pieces||0)-(row?.claimed||0),0);
  const sizes=row=>Object.keys(row?.printful_variant_map||{}).sort((a,b)=>(order.indexOf(a)+1||99)-(order.indexOf(b)+1||99));
  function available(row,size){
    const variant=Object.hasOwn(row?.printful_variant_map||{},size)&&row.printful_variant_map[size];
    return remaining(row)>0&&!!variant&&(!variant.availability||variant.availability==='active');
  }
  async function images(sb,row,subfolder=''){
    if(!row.storage_folder) return [];
    const folder=row.storage_folder+(subfolder?'/'+subfolder:'');
    const storage=sb.storage.from('totehm-cloth-support');
    try{
      const {data,error}=await storage.list(folder,{sortBy:{column:'name',order:'asc'}});
      if(error) throw error;
      return (Array.isArray(data)?data:[]).filter(file=>/\.(png|jpe?g|webp)$/i.test(file.name))
        .map(file=>storage.getPublicUrl(folder+'/'+file.name).data.publicUrl);
    }catch(error){
      console.error('[cloth images]',folder,error.message);
      return [];
    }
  }
  return {remaining,sizes,available,images};
})();
/* ══ fin Catalogue Streetwear ══ */
