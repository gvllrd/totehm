import {createClient} from 'npm:@supabase/supabase-js@2';
import {createLisbonStreetMediaHandler} from '../_shared/lisbon-street-media.ts';

const projectUrl=Deno.env.get('SUPABASE_URL')!;
const admin=createClient(projectUrl,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});

Deno.serve(createLisbonStreetMediaHandler({
 async authenticate(authorization){
  const caller=createClient(projectUrl,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:authorization}},auth:{persistSession:false}});
  const {data:{user},error}=await caller.auth.getUser();
  return !error&&user?.id?{id:user.id}:null;
 },
 async hasAccess(memberId){
  const {data,error}=await admin.rpc('_paper_status',{p_member:memberId});
  if(error)throw new Error('entitlement_unavailable');
  return data?.art_experiences===true;
 },
 async sign(filename,ttl){
  const {data,error}=await admin.storage.from('play-signals').createSignedUrl(filename,ttl);
  if(error)throw new Error('signature_unavailable');
  return data?.signedUrl||null;
 }
}));
