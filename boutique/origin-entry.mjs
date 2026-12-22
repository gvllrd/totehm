const $=id=>document.getElementById(id);
const from=new URLSearchParams(location.search).get('from')==='new-york'?'new-york':'lisbon-space';
const messages={
 guest:'Connect with your TOTEHM to check your TotehmPaper.',
 missing:'A TotehmPaper is required to visit Origins.',
 error:'Origins could not verify your access. Please try again.',
};

function showAccess(state,login){
 $('origin-access-note').textContent=messages[state];
 $('origin-connect').hidden=state!=='guest'||!login;
 $('origin-connect').onclick=login??null;
 $('origin-paper').hidden=state!=='missing';
 $('origin-access').hidden=false;
 document.body.classList.add('origin-locked');
 document.body.classList.remove('is-arriving');
}

export async function openOrigins(sb,login){
 $('origin-return').href='/'+from;
 if(!sb){showAccess('error');return;}
 try{
  const {data,error}=await sb.auth.getSession();
  if(error){showAccess('error');return;}
  const token=data?.session?.access_token;
  if(!token){showAccess('guest',login);return;}
  const response=await fetch('/api/origin-world',{
   method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',
   signal:AbortSignal.timeout(10000),
  });
  if(!response.ok){
   showAccess(response.status===401?'guest':response.status===403?'missing':'error',login);
   return;
  }
  if(!response.headers.get('Content-Type')?.startsWith('text/javascript'))throw new Error('Origin world unavailable');
  // Blob modules have no directory. Resolve the world module's same-site imports
  // against the page origin before starting the renderer.
  const source=(await response.text()).replace(/(^import [^\n]+ from )'\.\/([^']+)'/gm,
   (_,prefix,path)=>prefix+JSON.stringify(new URL('/'+path,location.origin).href));
  const moduleUrl=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
  try{
   document.body.classList.remove('origin-locked');
   document.body.classList.add('is-arriving');
   $('origin-access').hidden=true;
   await import(moduleUrl);
  }finally{URL.revokeObjectURL(moduleUrl);}
 }catch{showAccess('error',login);}
}
