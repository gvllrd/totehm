/* ══ Les trois exemples Totehmize ══ */
const TOTEHM_EXAMPLES=(()=>{
  // Fill only when the total for this collection is confirmed. Per-garment inventory is separate.
  const collectionTotal=null;
  const collection='https://www.higher.boutique/streetwear?view=collection';
  const base='/assets/totehmize/';
  const examples={
    streetwear:{
      name:'0.forever',brand:'Higher',title:'TOTEHM × Champion 2026',subtitle:'Champion S149',
      caption:'AI-assisted textile illustration from your Element and a reference artwork. Work with a local or international artist.',
      credit:'Portrait on the reverse · Reference title and artist pending confirmation.',
      pics:['forever-front','forever-back'], labels:['Front','Back']
    },
    luxury:{
      name:'0.timekiller',brand:'TOTEHM',title:'Louis Vuitton Monogram Trunk',
      caption:'A local artist paints your own luxury piece by hand, inspired by your Element.',
      credit:'Anastasia Vandycheva · Reference artist for the Timekiller study. Painted trunk shown as a visual study.',
      pics:['timekiller','timekiller-detail'], labels:['Entire piece','Paint and patch area']
    },
    artwork:{
      name:'0.road',brand:'TOTEHM',title:'On the Road',
      caption:'A local artist creates an original artwork inspired by your Element.',
      credit:'Emmanuelle Levesque · Oil on canvas · 36 × 36 cm.',
      pics:['road','road-detail'], labels:['Entire artwork','Frame and patch area']
    }
  };
  const quantity=()=>Number.isInteger(collectionTotal)&&collectionTotal>0
    ?new Intl.NumberFormat('en').format(collectionTotal)+' pieces in this collection':'Limited collection';
  // Coordinates from the supplied V9 preview. Each view accepts a separate approved patch file.
  const patches={timekiller:[76,80,14,10], 'timekiller-detail':[74,67,23,20],road:[75,88,15,10],'road-detail':[28,47,45,43]};
  const patchFiles={luxury:null,artwork:null};
  function picture(kind,index){
    const item=examples[kind], key=item.pics[index];
    const figure=document.createElement('span');
    figure.className='te-picture';
    const img=new Image();
    img.src=base+key+'.webp';img.alt=item.title+' · '+item.labels[index];img.draggable=false;
    figure.append(img);
    if(patches[key]){
      figure.classList.add('has-patch');
      const [x,y,w,h]=patches[key];
      const patch=document.createElement('span');
      patch.className='te-patch';
      patch.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
      if(patchFiles[kind]){
        const mark=new Image();mark.src=base+patchFiles[kind];mark.alt='TOTEHM patch';patch.append(mark);
      }else patch.setAttribute('aria-hidden','true');
      figure.append(patch);
    }
    return figure;
  }
  function open(kind,index=0){
    if(document.querySelector('.te-zoom[open]')) return;
    const item=examples[kind],street=kind==='streetwear', opener=document.activeElement;
    const dialog=document.createElement('dialog');
    dialog.className='te-zoom';dialog.setAttribute('aria-label',item.name+' · '+item.title);
    dialog.innerHTML='<div class="te-tools"><button type="button" data-te-back aria-label="Close preview">×</button>'+
      '<button type="button" data-te-switch></button><button type="button" data-te-zoom aria-pressed="false">Zoom in</button></div>'+
      '<div class="te-image-window" data-diamond-local><div class="te-image-stage"></div></div><div class="te-caption"></div>';
    const viewport=dialog.querySelector('.te-image-window'), stage=dialog.querySelector('.te-image-stage');
    const switcher=dialog.querySelector('[data-te-switch]'), zoom=dialog.querySelector('[data-te-zoom]');
    const caption=dialog.querySelector('.te-caption');
    let side=index, enlarged=false;
    function paint(){
      const front=picture(kind,0), back=picture(kind,1);
      front.classList.add('te-front');back.classList.add('te-back');
      front.setAttribute('aria-hidden',String(Boolean(side)));
      back.setAttribute('aria-hidden',String(!side));
      stage.replaceChildren(front,back);
      dialog.classList.toggle('is-flip',street);
      dialog.classList.toggle('is-back',Boolean(side));
      switcher.textContent=street?(side?'Turn to front':'Turn to back'):(side?'Entire piece':'View detail');
      caption.textContent=item.labels[side]+' · '+item.name;
    }
    function resize(){
      viewport.classList.toggle('is-enlarged',enlarged);
      zoom.setAttribute('aria-pressed',String(enlarged));
      zoom.textContent=enlarged?'Zoom out':'Zoom in';
      requestAnimationFrame(()=>{
        const x=viewport.scrollWidth-viewport.clientWidth, y=viewport.scrollHeight-viewport.clientHeight;
        const anchor=enlarged?(side&&!street?1:.5):0;
        viewport.scrollTo(Math.max(0,x*anchor),Math.max(0,y*anchor));
      });
    }
    switcher.onclick=()=>{
      side=1-side;enlarged=false;resize();
      if(street){
        dialog.classList.toggle('is-back',Boolean(side));
        stage.children[0].setAttribute('aria-hidden',String(Boolean(side)));
        stage.children[1].setAttribute('aria-hidden',String(!side));
        switcher.textContent=side?'Turn to front':'Turn to back';
        caption.textContent=item.labels[side]+' · '+item.name;
      }else paint();
    };
    zoom.onclick=()=>{enlarged=!enlarged;resize();};
    dialog.querySelector('[data-te-back]').onclick=()=>dialog.close();
    dialog.addEventListener('keydown',event=>{
      event.stopPropagation();
      if(['ArrowLeft','ArrowRight'].includes(event.key)&&!enlarged){event.preventDefault();switcher.click();}
    });
    dialog.addEventListener('close',()=>{dialog.remove();opener?.focus({preventScroll:true});});
    document.body.append(dialog);paint();dialog.showModal();
  }
  function mount(host,kind){
    const example=examples[kind],street=kind==='streetwear';
    const figure=document.createElement('figure');
    figure.className='te-example';
    const button=document.createElement('button');button.type='button';button.className='te-view';
    button.setAttribute('aria-label','View '+example.name+' in full');
    button.append(picture(kind,0));button.onclick=()=>open(kind);
    const caption=document.createElement('figcaption');
    const title=document.createElement('h2');title.textContent=example.title;
    const details=document.createElement('p');details.textContent=example.brand+' · '+example.name+(example.subtitle?' · '+example.subtitle:'');
    const desc=document.createElement('p');desc.textContent=example.caption;
    const credit=document.createElement('p');credit.className='te-credit';credit.textContent=example.credit;
    const see=document.createElement('button');
    see.type='button';see.className='te-detail';
    if(!street)see.append(picture(kind,1));
    const seeLabel=document.createElement('span');
    seeLabel.textContent=street?'Turn to back':example.labels[1];see.append(seeLabel);
    see.onclick=()=>open(kind,1);
    caption.append(title,details,desc,credit,see);
    if(!street&&!patchFiles[kind]){
      const pending=document.createElement('p');pending.className='te-credit';
      pending.textContent='TOTEHM patch preview pending.';
      caption.append(pending);
    }
    if(street){
      const link=document.createElement('a');link.href=collection;
      link.textContent=quantity()+' · View collection';
      caption.append(link);
    }
    figure.append(button,caption);host.replaceChildren(figure);
  }
  return {mount,open,picture,quantity,collection};
})();
/* ══ fin Les trois exemples Totehmize ══ */
