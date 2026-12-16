/* ══ Élément de départ Totehmize ══ */
const TOTEHM_SOURCE=(()=>{
  const views={
    habits:['habit','#333366','Habits'],objectives:['objective','#36498c','Objectives'],repulsions:['repulsion','#743169','Repulsions'],
    stories:['story','#743169','My Story'],visions:['vision','#36498c','My Vision']
  };
  const perKind=kind=>Object.keys(views).find(view=>views[view][0]===kind);
  const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  function boxHTML(row,items=[]){
    const view=perKind(row.kind);
    return '<div class="dc-bx" style="--skin:'+views[view][1]+'"><div class="dc-vw">'+views[view][2]+'</div>'+
      TOTEHM_ELEMENT.render(row)+TOTEHM_ELEMENT.selected(items)+'</div>';
  }
  function mount({sb,host,login,continueTo,addOptions,onAdd}){
    const paper=host.querySelector('[data-source-paper]'),list=host.querySelector('[data-source-list]');
    const edit=host.querySelector('[data-source-editor]'),change=host.querySelector('[data-source-change]');
    const note=host.querySelector('[data-source-note]');
    let uid=null,rows=null,loading=null,project=null,editor=null,view='',version=0,selectionVersion=0;
    const picker=TOTEHM_VIEWS.mount(paper,{
      onUnfold(){if(!uid){login();return false;}return true;},
      onOpen(){load().then(paint);},
      onView(next){view=next;load().then(paint);}
    });
    function paint(){
      if(!picker.state().open||!view||!uid){list.replaceChildren();return;}
      if(!rows)return;
      const available=rows[view];
      list.replaceChildren(...available.map(row=>{
        const button=document.createElement('button');
        button.type='button';button.className='td-element bv-bx';
        button.dataset.tzKind=row.kind;button.dataset.tzRef=row.ref;
        button.innerHTML=boxHTML(row);
        button.onclick=()=>choose(row);
        return button;
      }));
      note.textContent=available.length?'':'No saved elements in this view.';
      if(onAdd){
        const add=document.createElement('button');
        add.type='button';add.className='k2 bq-paper-key';add.dataset.bvPlus='1';
        add.style.setProperty('--key-color',views[view][1]);
        add.setAttribute('aria-label',addOptions[view].mot);
        add.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M8 3v10"/></svg>';
        add.onclick=()=>onAdd(view);
        const row=document.createElement('div');row.className='bv-add';row.append(add);list.append(row);
      }
    }
    async function load(refresh=false){
      if(!uid||(!refresh&&rows))return;
      if(loading&&!refresh)return loading;
      const run=++version;
      note.textContent='Opening your TOTEHM…';
      const promise=sb.rpc('my_totehm').then(({data,error})=>{
        if(run!==version)return;
        if(error){note.textContent='Your TOTEHM could not be loaded. Try again.';return;}
        rows=Object.fromEntries(Object.entries(views).map(([v,[kind]])=>{
          const seen=new Set(), items=Array.isArray(data?.[v])?data[v]:[];
          return [v,items.flatMap(item=>{
            const text=String(item.text||item.t||'').trim();
            const ref=kind==='habit'?text:String(item.id||'');
            if(!text||!ref||seen.has(ref))return [];
            seen.add(ref);return [{text,ref,kind,is:Array.isArray(item.is)&&item.is.length?item.is:item.i?[item.i]:[]}];
          })];
        }));
        note.textContent='';
      }).finally(()=>{if(run===version)loading=null;});
      loading=promise;
      return promise;
    }
    function choose(row,{remembered=null,shot='',focus=true}={}){
      if(!uid)return;
      selectionVersion++;
      editor?.stop();
      const current=project?.owner===uid&&project.box.ref===row.ref&&project.box.kind===row.kind;
      project=current?project:remembered?{...remembered,box:row}:HIGHER_PROJECT.draft(uid,'box',row);
      if(shot&&!project.shots.includes(shot))project.shots.push(shot);
      view=perKind(row.kind);
      picker.set({view});
      paper.hidden=true;change.hidden=false;change.textContent='Change Element';
      list.replaceChildren();note.textContent='';
      editor=HIGHER_PROJECT.editor(edit,sb,project,{
        viewName:key=>key==='wisdom'?'stories':key,
        proceed:()=>continueTo('left')
      });
      if(focus)editor.focus();
    }
    change.onclick=()=>{
      if(!paper.hidden){
        paper.hidden=true;edit.hidden=false;list.replaceChildren();note.textContent='';
        change.textContent='Change Element';
        return;
      }
      paper.hidden=false;edit.hidden=true;change.textContent='Keep current Element';
      picker.set({view,layer:TOTEHM_VIEWS.grindViews.includes(view)});
      paper.querySelector('#tz-totem').click();
    };
    async function preselect(want,options){
      if(!want||!uid)return false;
      const member=uid,run=selectionVersion;
      await load();
      if(member!==uid||run!==selectionVersion)return false;
      const viewName=perKind(want.kind);
      const row=rows?.[viewName]?.find(item=>item.ref===String(want.ref));
      if(!row){note.textContent='The previous Element is unavailable. Choose another.';return false;}
      choose(row,{...options,focus:false});return true;
    }
    async function redeem(token){
      if(!uid)return false;
      const member=uid,run=selectionVersion;
      const {data,error}=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token)
        ?await sb.rpc('totehmization_redeem',{p_token:token}):{data:null};
      if(uid!==member)return false;
      if(!error){
        const url=new URL(location.href);
        url.searchParams.delete('request');history.replaceState(history.state,'',url.pathname+url.search+url.hash);
      }
      if(run!==selectionVersion)return false;
      if(!data?.kind||!data?.ref){note.textContent='The previous Element is unavailable. Choose another.';return false;}
      return preselect(data);
    }
    function reset(){
      version++;selectionVersion++;rows=null;loading=null;project=null;view='';editor?.stop();editor=null;
      note.textContent='';list.replaceChildren();paper.hidden=false;change.hidden=true;picker.set();
    }
    function user(member){
      if(uid!==member)reset();
      uid=member;
    }
    return {user,load,preselect,redeem,reset,boxHTML,selection:()=>project&&{project,editor}};
  }
  return {mount};
})();
/* ══ fin Élément de départ Totehmize ══ */
