/* LES ILLUSTRATIONS DE TOTEHM.SPACE — une seule bibliothèque pour Artworks et Luxury, chargée par /materialize avant son script.
   Une seule grammaire : l'élévation de face, un trait de 1,5, un trait fin de .8 pour la matière, un sol, aucun aplat de couleur.
   Le trait prend `currentColor` : gris au repos, blanc quand le choix est fait. Rien ici ne vient d'une marque ni d'une photo.
   LES SEPT INTENTIONS sont le seul endroit coloré : sept fils, dans l'ordre et les couleurs du mode arbre de totehm.com. Ils sont
   le trait de l'œuvre, jamais une surface ; le cadre, le mur et la personne restent gris. */
const TOTEHM_ART=(()=>{
  const svg=(body,box='0 0 120 92')=>'<svg class="ill" viewBox="'+box+'" aria-hidden="true" focusable="false">'+body+'</svg>';
  const fine=d=>'<path class="f" d="'+d+'"/>', line=d=>'<path d="'+d+'"/>', tone=d=>'<path class="t" d="'+d+'"/>';
  const ground=(a=12,b=108,y=82)=>'<path class="g" d="M'+a+' '+y+'H'+b+'"/>';
  const dash=d=>'<path class="d" d="'+d+'"/>';
  /* une suite de traits : n lignes, chacune donnée par sa fonction */
  const rows=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const SEVEN=['fight','flow','enrich','love','express','focus','celebrate'],nb=v=>+v.toFixed(2);
  const thread=(i,d,cls='')=>d?'<path class="i i-'+SEVEN[i]+cls+'" d="'+d+'"/>':'';
  const threads=(f,cls)=>SEVEN.map((_,i)=>thread(i,f(i,i-3),cls)).join('');
  /* le début d'une courbe : [départ, deux poignées, arrivée], coupée à t (de Casteljau) */
  const until=([a,b,c,d],t)=>{const m=(p,q)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],ab=m(a,b),bc=m(b,c),cd=m(c,d),x=m(ab,bc),y=m(bc,cd);return [ab,x,m(x,y)];};
  /* un hasard fixe : la même illustration à chaque visite */
  const seeded=s=>()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};

  /* ── LES PIÈCES DE LUXE ─────────────────────────────────────────────────────────────────── */
  const piece={
    Handbag:ground()+tone('M27 40H93L98 82H22Z')+line('M27 40H93L98 79Q98 82 95 82H25Q22 82 22 79Z')
      +line('M43 40V29C43 10 77 10 77 29V40')+fine('M47 40V30C47 15 73 15 73 30V40')
      +line('M26.5 45Q60 66 93.5 45')+fine('M27.5 48.5Q60 70 92.5 48.5')
      +line('M55 55H65V65Q60 69 55 65Z')+fine('M60 58.5V63')+fine('M39 40V44M43 40V45M77 40V45M81 40V44')+fine('M26 77H94'),
    'Travel bag':ground()+tone('M16 46Q16 38 26 38H94Q104 38 104 46V76Q104 82 96 82H24Q16 82 16 76Z')
      +line('M16 47Q16 38 26 38H94Q104 38 104 47V75Q104 82 96 82H24Q16 82 16 75Z')
      +line('M42 82V31C42 17 78 17 78 31V82')+fine('M46 82V32C46 21 74 21 74 32V82')
      +fine('M20 44H42M46 44H74M78 44H100')+fine('M20 46.5H42M46 46.5H74M78 46.5H100')
      +line('M57 42.5H63V48H57Z')+line('M16 55H10V64H16M104 55H110V64H104')+fine('M20 77H100'),
    Trunk:ground()+tone('M14 34H106V82H14Z')+line('M14 34H106V82H14Z')+line('M14 48H106')+fine('M14 50.5H106')
      +line('M14 43V34H24M96 34H106V43M106 73V82H96M24 82H14V73')
      +fine('M24 34V38H18V43M96 34V38H102V43M96 82V78H102V73M24 82V78H18V73')
      +line('M54 44H66V57H54Z')+fine('M60 48V53')+line('M30 45H37V54H30ZM83 45H90V54H83Z')
      +fine(rows(7,i=>'M'+(18+i*14)+' 38H'+(20+i*14)+'M'+(18+i*14)+' 78H'+(20+i*14)))+line('M14 58H9V68H14M106 58H111V68H106'),
    Suitcase:ground()+tone('M36 28Q36 24 40 24H80Q84 24 84 28V74Q84 78 80 78H40Q36 78 36 74Z')
      +line('M36 29Q36 24 41 24H79Q84 24 84 29V73Q84 78 79 78H41Q36 78 36 73Z')
      +line('M50 24V9Q50 7 52 7H68Q70 7 70 9V24')+fine('M53 24V10H67V24')
      +fine('M44 29V73M52 29V73M60 29V73M68 29V73M76 29V73')
      +line('M39.5 78V82H45.5V78M74.5 78V82H80.5V78')+line('M54 24V20.5H66V24')+line('M84 44H87.5V56H84'),
    Shoes:ground()+tone('M14 50C24 54 32 52 38 48C46 58 58 64 72 65C86 66 101 68 104 77V79H14Z')
      +line('M14 49C24 54 32 52 38 47C46 58 58 64 72 65C86 66 102 68 104 77H14Z')+line('M14 77V82H36V79.5H100Q104 79.5 104 77')
      +fine('M14 73H36M38 47C34 56 34 66 36 77')+fine('M44 54.5L49 50.5M50 59L54.5 55M57 62L61 58')
      +fine('M80 66C78 70 78 74 79 77')+fine('M18 52V73')+fine('M84 69.5H85M88 70H89M92 71H93M96 72.5H97'),
    'Small leather goods':ground()+tone('M18 40H76V82H18Z')+line('M18 42Q18 39 21 39H73Q76 39 76 42V79Q76 82 73 82H21Q18 82 18 79Z')
      +line('M18 54H64Q69 54 69 59V62Q69 67 64 67H18')+line('M61 58.5H64.5V62.5H61Z')+fine('M21.5 42.5H72.5V51M72.5 70V78.5H21.5V70.5')
      +line('M84 48H106V82H84Z')+fine('M84 57H106M84 62H106M84 67H106')+line('M88 48V42H102V48'),
    Clothing:ground()+tone('M44 20L60 26L76 20L98 32L90 50L83 47V80H37V47L30 50L22 32Z')
      +line('M44 20L22 32L30 50L37 47V80H83V47L90 50L98 32L76 20')+line('M44 20C48 30 72 30 76 20')+fine('M44 20L56 38L60 32L64 38L76 20')
      +line('M60 32V80')+fine('M41 60H53V72H41ZM67 60H79V72H67Z')+fine('M62.5 42H63.5M62.5 52H63.5M62.5 62H63.5M62.5 72H63.5'),
    Accessory:ground()+tone('M60 52m-28 0a28 28 0 1 0 56 0a28 28 0 1 0 -56 0Z')
      +line('M60 24A28 28 0 1 1 45 28.4')+line('M60 31A21 21 0 1 1 48.8 34.2')
      +line('M45 16H60V39H45Z')+fine('M49 20H56V35H49Z')+line('M52.5 27.5H64')+fine('M70.5 27.5L68.5 33.5M78 32.5L74 37.5M83.5 39.5L78 42.5')
  };

  /* ── LES ŒUVRES, toutes à la même échelle : une personne d'1,70 m et le même sol ─────────── */
  const person=(x,y=82,k=1)=>'<g class="p" transform="translate('+x+' '+y+') scale('+k+')"><circle cx="0" cy="-47" r="4"/><path d="M-6 -39Q0 -42.5 6 -39L7 -20H4.4L3.4 0H.6L0 -18L-.6 0H-3.4L-4.4 -20H-7Z"/></g>';
  /* L'ARBRE : sept fils serrés au pied, qui s'ouvrent en s'affinant, un bourgeon au bout. Il grandit avec la toile : une pousse, un
     jeune arbre, un grand arbre. Chaque cime est [écart, hauteur], en parts de la toile. */
  const TREE=[
    [[-.3,.5],[-.21,.33],[-.1,.24],[0,.16],[.1,.22],[.2,.31],[.3,.47]],
    [[-.37,.5],[-.26,.3],[-.12,.19],[.01,.12],[.13,.17],[.25,.28],[.37,.46]],
    [[-.41,.46],[-.28,.27],[-.13,.16],[.01,.1],[.14,.15],[.28,.25],[.41,.42]]];
  const FORK=[[],[[-.27,.55],[-.16,.4],[-.05,.3],[.06,.25],[.18,.33],[.29,.42],[.27,.56]],[[-.3,.52],[-.17,.34],[-.05,.24],[.07,.2],[.2,.3],[.33,.39],[.3,.53]]];
  const TWIG=[[],[],[[-.43,.62],[-.36,.38],[-.21,.22],[-.03,.34],[.07,.32],[.22,.42],[.43,.6]]];
  function tree(x,y,w,h,age){
    const cx=x+w/2,foot=y+h*.9,gap=w*[.05,.03,.022][age],bend=y+h*[.76,.7,.68][age];
    const at=([dx,dy])=>[cx+dx*w,y+dy*h];
    const branch=(i,d,tip)=>{if(!tip)return '';const a=cx+d*gap,b=bend+Math.abs(d)*h*.018,[tx,ty]=at(tip),m=(b-ty)*.62;return 'M'+nb(a)+' '+nb(b)+'C'+[a,b-m,tx,ty+m,tx,ty].map(nb).join(' ');};
    return threads((i,d)=>'M'+nb(cx+d*gap)+' '+nb(foot)+'V'+nb(bend+Math.abs(d)*h*.018))+threads((i,d)=>branch(i,d,TREE[age][i]))
      +threads((i,d)=>branch(i,d,FORK[age][i])+branch(i,d,TWIG[age][i]),' n')
      +(age?threads(i=>[TREE[age][i],FORK[age][i],TWIG[age][i]].filter(Boolean).map(tip=>{const [tx,ty]=at(tip);return 'M'+nb(tx)+' '+nb(ty)+'h.01';}).join(''),' b'):'');
  }
  const canvas=(x,y,w,h,age)=>tone('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z')+line('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z')+tree(x,y,w,h,age);
  /* la sculpture : les fils montent dans la matière, suivent sa torsion et s'arrêtent en chemin */
  const bust=(()=>{
    const d='M46 18C58 24 38 34 52 44C60 50 54 58 50 62H42C38 54 34 50 42 42C50 34 32 28 46 18Z';
    const left=[[42,62],[38,54],[34,50],[42,42],[50,34],[32,28],[46,18]],right=[[50,62],[54,58],[60,50],[52,44],[38,34],[58,24],[46,18]];
    return tone(d)+line(d)+threads((i,k)=>{
      const p=left.map((v,j)=>[0,1].map(c=>v[c]+(right[j][c]-v[c])*(i+1)/8)),[a,b,c]=until(p.slice(3),[.12,.4,.62,.78,.58,.34,.1][i]);
      return 'M'+p[0].map(nb).join(' ')+'C'+p.slice(1,4).flat().map(nb).join(' ')+'C'+[a,b,c].flat().map(nb).join(' ');
    });
  })();
  const work={
    'Small painting':ground()+canvas(47,38,13,15,0)+person(88),
    'Medium painting':ground()+canvas(35,27,30,35,1)+person(88),
    'Large painting':ground()+canvas(12,12,62,56,2)+person(92),
    Sculpture:ground()+line('M34 82V62H58V82')+fine('M37 62V82M55 62V82')+bust+person(88),
    'Fine-art photography':ground()+tone('M27 22H69V60H27Z')+line('M27 22H69V60H27Z')+line('M34 29H62V53H34Z')+fine('M34 41L40 36L45 40.6H51L56.5 34.5L62 39')
      +threads((i,d)=>'M'+nb(48+d*4.2)+' 53C'+nb(48+d*2.6)+' 47.5 '+nb(48+d*1.3)+' 44 '+nb(48+d*.8)+' 41')+person(92),
    'Drawing or work on paper':ground()+tone('M32 20H60V62H32Z')+line('M32 20H56L60 24V62H32Z')+fine('M56 20V24H60')+line('M43 17H49V23H43Z')+threads((i,d)=>{const y=42.5+d*4.1,n=[4,5,3,5,4,5,2][i];return 'M36.5 '+nb(y)+rows(n,k=>'q1 '+(k%2?1.7:-1.7)+' 2 0t2 0');})+person(88),
    'Street-art mural':ground(6,114)+line('M8 82V10H112V82')+fine(rows(7,r=>rows(6,c=>{const x=8+c*20+(r%2?10:0);return x<100?'M'+x+' '+(20+r*9)+'v4':'';})))
      +threads((i,d)=>{const y=70+d*1.5,[tx,ty]=[[30,24],[48,19],[66,17],[84,20],[98,29],[104,41],[103,54]][i],bx=[20,26,33,41,48,54,58][i];return 'M8 '+nb(y)+'H'+bx+'C'+nb(bx+(tx-bx)*.7)+' '+nb(y)+' '+nb(tx-(tx-bx)*.35)+' '+nb(ty+(y-ty)*.42)+' '+tx+' '+ty;})
      +threads((i,d)=>{const y=70+d*1.5,[tx,ty]=[[20,35],[38,29],[56,28],[73,29],[88,36],[95,49],[92,62]][i],bx=[20,26,33,41,48,54,58][i]-7;return 'M'+bx+' '+nb(y)+'C'+nb(bx+(tx-bx)*.75)+' '+nb(y)+' '+nb(tx-(tx-bx)*.3)+' '+nb(ty+(y-ty)*.45)+' '+tx+' '+ty;},' n')+person(74,82,.92)
  };

  /* ── LE STYLE ARTISTIQUE : un même châssis, neuf regards ─────────────────────────────────── */
  const sheet=line('M24 8H96V84H24Z'),clip=d=>d;
  const direction={
    Portrait:sheet+tone('M42 84C42 66 52 62 60 62S78 66 78 84Z')+line('M41 84C42 67 51 62 60 62S78 67 79 84')+line('M48 38C48 26 54 21 60 21S72 26 72 38S66 56 60 56S48 50 48 38Z')
      +fine('M60 21V56M53.5 37H57M63 37H66.5M57.5 49H62.5M56 56V62M64 56V62')+fine('M60 40L58.5 44H61'),
    Landscape:sheet+tone('M24 58L42 38L56 54L70 32L96 60V84H24Z')+line('M24 58L42 38L56 54L70 32L96 60')+line('M24 66H96')+fine('M30 71H58M40 76H86M62 71H90M30 80H52')+fine('M78 22a6 6 0 1 0 12 0a6 6 0 1 0 -12 0')+fine('M42 38V44M70 32V41M70 45V48'),
    Abstract:sheet+tone('M24 62C40 34 52 78 68 46S88 30 96 36V84H24Z')+line('M24 62C40 34 52 78 68 46S88 30 96 36')+fine('M24 68C40 42 54 82 70 52S88 38 96 43M24 75C42 52 56 84 72 60S90 48 96 51')+line('M36 24a9 9 0 1 0 18 0a9 9 0 1 0 -18 0')+fine('M62 16L88 26'),
    Geometric:sheet+tone('M24 84L60 8L96 84Z')+line('M24 84L60 8L96 84')+line('M42 46H78M60 8V84')+line('M46 60a14 14 0 1 0 28 0a14 14 0 1 0 -28 0')+fine('M24 8L96 84M96 8L24 84'),
    Symbolic:sheet+tone('M34 46Q60 22 86 46Q60 70 34 46Z')+line('M34 46Q60 22 86 46Q60 70 34 46Z')+line('M51 46a9 9 0 1 0 18 0a9 9 0 1 0 -18 0')+fine('M57 46a3 3 0 1 0 6 0a3 3 0 1 0 -6 0')
      +fine('M60 14V26M60 66V78M38 22L46 31M82 22L74 31M38 70L46 61M82 70L74 61'),
    Surreal:sheet+line('M24 62H96')+tone('M48 62V34H72V62Z')+line('M48 62V34H72V62')+line('M72 62V34L84 40V68L72 62')+fine('M51.5 62V38H68.5V62')+fine('M56 26a4 4 0 1 0 8 0a4 4 0 1 0 -8 0')+fine('M30 20C33 16 38 18 38 21C42 20 43 25 39 25H31C28 25 27 21 30 20Z')+fine('M72 66L88 82M60 66V80M48 66L32 80'),
    Lettering:sheet+tone('M34 26H86V34H64V66H56V34H34Z')+line('M34 26H86V34H64V66H56V34H34Z')+fine('M30 22H90M30 70H90')+fine('M34 76C40 72 44 80 50 76S62 72 68 76S80 80 86 75'),
    /* rêveur : une lune voilée, des brumes qui débordent les unes sur les autres, rien n'a de bord net */
    Dreamlike:sheet+'<path class="p" style="fill-opacity:.12" d="M42 34a18 18 0 1 0 36 0a18 18 0 1 0 -36 0"/><path class="p" style="fill-opacity:.16" d="M47 34a13 13 0 1 0 26 0a13 13 0 1 0 -26 0"/><path class="p" style="fill-opacity:.34" d="M52 34a8 8 0 1 0 16 0a8 8 0 1 0 -16 0"/>'
      +tone('M24 58C34 50 44 60 56 54S82 48 96 56V84H24Z')+tone('M24 68C38 60 50 72 64 64S88 62 96 68V84H24Z')
      +fine('M24 58C34 50 44 60 56 54S82 48 96 56M24 63C36 55 47 66 60 59S85 55 96 62M24 68C38 60 50 72 64 64S88 62 96 68M24 76C40 69 54 79 68 73S90 71 96 75'),
    /* dépouillé : un horizon, un point */
    Minimal:sheet+line('M24 60H96')+'<path class="s" d="M66 44a6 6 0 1 0 12 0a6 6 0 1 0 -12 0"/>'
  };

  /* ── LA LUMIÈRE DE L'ŒUVRE ──────────────────────────────────────────────────────────────── */
  const half=(x,n)=>rows(n,i=>{const y=26+(i+.5)*40/n,w=Math.sqrt(400-(y-46)**2);return 'M'+(x-w).toFixed(1)+' '+y.toFixed(1)+'H'+(x+w).toFixed(1);});
  const ring=x=>line('M'+(x-20)+' 46a20 20 0 1 0 40 0a20 20 0 1 0 -40 0');
  const palette={
    'Black & white':ring(60)+'<path class="s" d="M60 26A20 20 0 0 1 60 66Z"/>',
    Muted:ring(60)+fine(half(60,7)),
    Vivid:ring(60)+fine(rows(24,i=>{const a=i*Math.PI/12;return 'M'+(60+24*Math.cos(a)).toFixed(1)+' '+(46+24*Math.sin(a)).toFixed(1)+'L'+(60+(i%2?29:34)*Math.cos(a)).toFixed(1)+' '+(46+(i%2?29:34)*Math.sin(a)).toFixed(1);}))+fine('M48 46a12 12 0 1 0 24 0a12 12 0 1 0 -24 0'),
    Dark:ring(60)+fine(half(60,17)),
    Luminous:ring(60)+fine('M74 32a13 13 0 1 1 -14 -2')+fine('M66 40a5 5 0 1 0 6 6'),
    'Artist decides':'<path class="d" d="M40 46a20 20 0 1 0 40 0a20 20 0 1 0 -40 0"/>'+fine('M54 46H66M60 40V52')
  };

  /* ── LES MATIÈRES : un échantillon coupé au même format ─────────────────────────────────── */
  const X0=30,Y0=20,W=60,H=52,edge=line('M30 20H90V72H30Z'),cut=line('M30 20H82L90 28V72H30Z')+fine('M82 20V28H90');
  const across=(n,f)=>fine(rows(n,i=>f(Y0+(i+.5)*H/n,i)));
  const dots=(n,seed,r=.7)=>{const q=seeded(seed);return '<path class="f" stroke-linecap="round" d="'+rows(n,()=>{const x=33+q()*54,y=23+q()*46;return 'M'+x.toFixed(1)+' '+y.toFixed(1)+'h'+(q()*r).toFixed(1);})+'"/>';};
  const wave=(n,amp,len)=>fine(rows(n,i=>{const y=Y0+(i+.6)*H/n;let d='M30 '+y.toFixed(1);for(let x=30;x<90;x+=len)d+='q'+len/4+' -'+amp+' '+len/2+' 0t'+len/2+' 0';return d;}));
  const weave=(n)=>fine(rows(n,i=>'M30 '+(Y0+(i+.5)*H/n).toFixed(1)+'H90'))+fine(rows(Math.round(n*W/H),i=>'M'+(X0+(i+.5)*H/n).toFixed(1)+' 20V72'));
  const surface={
    Canvas:edge+weave(9),Linen:edge+weave(15),'Wood panel':edge+fine('M30 30Q60 26 90 31M30 38Q50 36 58 40T90 40M30 62Q62 66 90 60M30 54Q46 56 56 52T90 51')+fine('M52 46q8 -5 16 0q-8 5 -16 0M56 46h8'),
    Paper:cut+fine('M37 62H60'),Metal:edge+across(17,(y,i)=>'M'+(30+(i*7)%13)+' '+y.toFixed(1)+'H'+(90-(i*11)%17)),
    Bronze:edge+fine('M36 72C34 50 52 52 50 36S66 22 72 20M48 72C46 58 62 56 62 42S80 34 90 32M64 72C66 60 78 60 90 52'),
    Stone:edge+dots(60,7,1.6)+fine('M30 52L44 44L52 50L70 34L90 40'),Wood:edge+fine('M36 20V72M44 20Q48 46 44 72M54 20Q60 46 54 72M66 20Q62 46 66 72M76 20V72M84 20V72'),
    Ceramic:edge+fine('M30 44C44 34 54 54 68 44S84 38 90 42')+tone('M30 44C44 34 54 54 68 44S84 38 90 42V72H30Z')+fine('M38 26H52M38 30H46'),
    Resin:edge+fine('M40 46a20 14 0 1 0 40 0a20 14 0 1 0 -40 0M47 46a13 9 0 1 0 26 0a13 9 0 1 0 -26 0M54 46a6 4 0 1 0 12 0a6 4 0 1 0 -12 0'),
    Steel:edge+fine(rows(12,i=>'M'+(30+Math.max(0,i*9-52))+' '+(20+Math.min(52,i*9))+'L'+(30+Math.min(60,i*9))+' '+(20+Math.max(0,i*9-60)))),
    'Fine-art paper':cut+dots(34,11,.6),'Baryta paper':cut+fine('M36 66L74 26M44 68L84 30'),Aluminium:edge+across(21,(y)=>'M33 '+y.toFixed(1)+'H87'),
    'Acrylic glass':edge+line('M35 25H95V77H35')+fine('M40 60L62 32M48 62L66 38'),
    'Cotton paper':'<path d="M31 21q4 -2 8 0t8 0t8 0t8 0t8 0t8 0t9 0q2 6 0 10t0 10t0 10t0 10t0 10q-5 2 -9 0t-9 0t-9 0t-9 0t-9 0t-12 0q-2 -5 0 -10t0 -10t0 -10t0 -10t0 -10Z"/>'+dots(20,5,.5),
    Washi:edge+fine('M34 30q14 10 30 2M50 24q4 18 26 16M36 50q20 -10 30 8M58 66q10 -16 28 -10M40 64q8 -4 14 2M74 46q8 2 12 -6'),
    Kraft:cut+dots(70,3,2.4),Board:edge+line('M90 20L95 25V77H35L30 72M90 72L95 77'),
    Brick:edge+fine(rows(5,r=>'M30 '+(20+(r+1)*8.67).toFixed(1)+'H90'))+fine(rows(6,r=>rows(4,c=>'M'+(38+c*15+(r%2?7:0))+' '+(20+r*8.67).toFixed(1)+'v8.67'))),
    Concrete:edge+fine('M60 20V72M30 46H90')+fine(rows(4,i=>'M'+(43.5+(i%2)*30)+' '+(33+(i>1?26:0))+'a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0'))+dots(18,9,.6),
    Plaster:edge+fine('M32 40a22 22 0 0 1 30 -14M40 58a26 26 0 0 1 40 -16M58 70a24 24 0 0 1 30 -14M34 70a14 14 0 0 1 16 -10M66 34a14 14 0 0 1 20 -8'),
    'Metal shutter':edge+across(8,y=>'M30 '+(y-1).toFixed(1)+'H90M30 '+(y+1).toFixed(1)+'H90'),
    'Smooth leather':edge+fine('M36 26H84V66H36Z').replace('class="f"','class="d"')+fine('M42 58Q60 50 78 34'),
    'Grained leather':edge+fine(rows(7,r=>rows(9,c=>'M'+(33+c*6.4+(r%2?3:0)).toFixed(1)+' '+(25+r*7)+'q1.6 -2.4 3.4 -.4q-.4 2.6 -3.4 .4'))),
    Suede:edge+fine((()=>{const q=seeded(21);return rows(95,()=>{const x=33+q()*52,y=24+q()*44;return 'M'+x.toFixed(1)+' '+y.toFixed(1)+'l'+(1+q()*1.6).toFixed(1)+' -2';});})()),
    'Coated canvas':edge+fine(rows(4,r=>rows(5,c=>{const x=36+c*12,y=28+r*12.5;return 'M'+x+' '+(y-4)+'l4 4l-4 4l-4 -4Z';}))),
    'Exotic leather':edge+fine(rows(6,r=>rows(6,c=>{const x=30+c*11+(r%2?5.5:0),y=20+r*8.7;return x<80?'M'+x+' '+y.toFixed(1)+'q5.5 11 11 0':'';}))),
    Textile:edge+wave(9,2.6,10),'Not sure':'<path class="d" d="M30 20H90V72H30Z"/>'+line('M54 40C54 33 66 33 66 40C66 45 60 45 60 51')+line('M60 57V57.6')
  };
  surface['Artist decides']='<path class="d" d="M30 20H90V72H30Z"/>'+fine('M54 46H66M60 40V52');
  const technique={
    Oil:edge+line('M36 32q8 -5 16 0t16 0t14 0M36 42q8 -5 16 0t16 0t14 0M36 52q8 -5 16 0t16 0t14 0M36 62q8 -5 16 0t16 0t14 0')+fine('M38 36q8 -4 16 0t16 0M44 46q8 -4 16 0t16 0M38 56q8 -4 16 0t16 0'),
    Acrylic:edge+tone('M30 20H50V72H30ZM70 20H90V72H70Z')+line('M50 20V72M70 20V72')+fine('M34 24V68M38 24V68M42 24V68M46 24V68'),
    Watercolour:edge+tone('M40 34C46 24 62 26 68 34S84 48 74 58S44 66 38 56S36 42 40 34Z')+fine('M40 34C46 24 62 26 68 34S84 48 74 58S44 66 38 56S36 42 40 34ZM46 38C52 31 60 33 64 39S74 50 68 54S48 58 44 52S42 43 46 38ZM52 42C56 39 60 42 62 46S56 52 52 49S49 45 52 42Z'),
    'Spray paint':edge+dots(110,17,.4)+fine('M52 46a8 8 0 1 0 16 0a8 8 0 1 0 -16 0'),
    'Mixed media':edge+line('M38 28H62V48H38Z')+tone('M52 40H82V64H52Z')+line('M52 40H82V64H52Z')+fine('M38 34H62M38 40H52M56 46L78 60M66 46L78 54M56 54L68 61'),
    'Gold leaf':edge+fine('M50 20V72M70 20V72M30 37H90M30 55H90')+tone('M50 37H70V55H50ZM70 20H90V37H70ZM30 55H50V72H30Z')+fine('M53 40L62 49M56 40L67 51M74 23L84 33M34 59L44 69'),
    Cast:line('M34 26H86V72H34Z')+line('M60 26V72')+tone('M60 34C48 34 46 44 50 50S48 64 60 64S74 56 70 50S72 34 60 34Z')+fine('M60 34C48 34 46 44 50 50S48 64 60 64S74 56 70 50S72 34 60 34ZM56 20H64V26M60 26V34'),
    Carved:line('M40 72V34L62 26L80 38V72Z')+fine('M40 34L58 42L80 38M58 42V72')+line('M66 22L86 12M62 26L70 20L73 25Z')+fine('M44 46L52 50M44 54L54 60M62 52L76 48'),
    Modelled:line('M50 22H70C68 30 80 36 80 48S70 66 68 68H52C50 66 40 60 40 48S52 30 50 22Z')+tone('M50 22H70C68 30 80 36 80 48S70 66 68 68H52C50 66 40 60 40 48S52 30 50 22Z')
      +fine('M41 43Q60 50 79 43M41 53Q60 60 79 53M51 27Q60 30 69 27')+line('M38 68H82L78 73H42Z'),
    Assembled:line('M34 40H58V72H34Z')+line('M58 52H84V72H58Z')+line('M46 24H74V40H46Z')+fine('M38 44L54 68M62 56H80M62 61H80M62 66H80M50 28L70 36'),
    Welded:line('M32 58H88M32 64H88')+line('M58 58V24M64 58V24')+fine('M58 58q3 -3 6 0q3 -3 6 0q3 -3 6 0M46 58q3 -3 6 0q3 -3 6 0')+fine('M72 44L80 36M74 50L84 46M70 38L73 28'),
    Colour:line('M38 40a14 14 0 1 0 28 0a14 14 0 1 0 -28 0')+line('M54 40a14 14 0 1 0 28 0a14 14 0 1 0 -28 0')+line('M46 54a14 14 0 1 0 28 0a14 14 0 1 0 -28 0')+tone('M54 40a14 14 0 0 1 12 0a14 14 0 0 1 -12 0Z'),
    'Black & white':edge+'<path class="s" d="M30 72L90 20V72Z"/>',Film:line('M26 28H94V66H26Z')+line('M40 34H60V60H40ZM64 34H84V60H64Z')+fine(rows(8,i=>'M'+(29+i*8)+' 30h3v2.4h-3ZM'+(29+i*8)+' 62h3v2.4h-3Z')),
    Digital:edge+fine(rows(4,r=>'M30 '+(20+(r+1)*10.4).toFixed(1)+'H90')+rows(5,c=>'M'+(40+c*10)+' 20V72'))+tone('M40 30.4H60V51.2H40ZM60 51.2H80V61.6H60Z'),
    Ink:line('M44 72V48Q44 42 52 40V32H68V40Q76 42 76 48V72Z')+tone('M44 54H76V72H44Z')+fine('M44 54H76M50 28H70V32H50Z'),
    Charcoal:cut+line('M36 60L58 34')+line('M40 63L62 37').replace('<path','<path')+fine('M36 60L40 63M58 34L62 37M60 60L82 38M62 63L84 41M57 57L79 35'),
    Graphite:line('M36 68L40 56L74 22L82 30L48 64Z')+fine('M40 56L48 64M70 26L78 34M36 68L39.6 64.4L41.4 66.2Z')+fine('M54 70H86'),
    Pastel:line('M38 30H76V42H38Z')+tone('M38 30H52V42H38Z')+fine('M52 30V42')+fine('M36 52Q52 48 84 52M38 57Q58 53 86 58M36 63Q60 58 82 64M42 68Q60 65 78 69'),
    Collage:line('M34 24L62 20L66 46L38 50Z')+tone('M54 38L88 34L86 62L58 66Z')+line('M54 38L88 34L86 62L58 66Z')+line('M36 56L56 54L58 72H38Z')+fine('M40 30L58 28M41 36L59 34M62 44L80 42M62 50L76 48'),
    Stencil:edge+line('M44 58V34H52V58M58 58V34L68 46V58M76 34V58')+fine('M40 28H80M40 64H80').replace('class="f"','class="d"'),
    'Paste-up':edge+line('M40 28H72L80 36V64H40Z')+fine('M72 28V36H80')+fine('M46 58C50 40 60 40 62 50S70 56 74 46')+fine('M36 24L40 28M84 68L80 64'),
    Mosaic:edge+fine('M30 32L42 30L46 20M42 30L48 42L30 46M48 42L62 38L64 20M62 38L76 44L78 20M76 44L90 38M48 42L50 58L30 60M50 58L66 54L76 44M66 54L72 72M50 58L52 72M66 54L90 58')
  };
  technique['Artist decides']=surface['Artist decides'];
  const frame={
    Unframed:line('M34 14H86V78H34Z')+fine('M86 14L89 17V81H37L34 78'),
    'Floating frame':line('M28 10H92V82H28Z')+line('M34 16H86V76H34Z')+fine('M31 13H89V79H31Z'),
    'Classic frame':line('M26 8H94V84H26Z')+line('M38 20H82V72H38Z')+fine('M30 12H90V80H30ZM34 16H86V76H34Z')+line('M26 8L38 20M94 8L82 20M26 84L38 72M94 84L82 72'),
    'Under glass':line('M30 12H90V80H30Z')+line('M44 28H76V64H44Z')+fine('M38 58L62 20M46 72L84 24M70 74L86 52')
  };
  /* CRÉÉE OU TROUVÉE : la toile encore sur son chevalet, l'arbre commence ; ou l'œuvre au mur d'une galerie, déjà là. */
  const way={
    'Created for me':ground()+line('M46 66L36 82M74 66L84 82')+fine('M60 68V82')+line('M34 14H86V66H34Z')+fine('M30 66H90')
      +line('M88 30L104 12M91 33L107 15')+line('M88 30Q82 33 80 40Q87 39 91 33Z')+tree(38,34,30,32,0),
    'Found for me':ground(6,114)+fine('M6 8H114')+line('M30 18H78V60H30Z')+fine('M34 22H74V56H34Z')+line('M46 12H62')+fine('M54 12V18')
      +tree(36,24,36,30,1)+person(97,82,.86)
  };

  /* ── OÙ PEINDRE : la pièce choisie en retrait, la partie à peindre en clair, et l'arbre qui y pousse ──────────────────────── */
  const bounds=d=>{   // le cadre d'un tracé en coordonnées absolues
    const xs=[],ys=[];
    for(const [,c,all] of d.matchAll(/([MLHVCSQTA])([^A-Za-z]*)/g)){const n=(all.match(/-?[\d.]+/g)||[]).map(Number);
      if(c==='H')xs.push(...n);else if(c==='V')ys.push(...n);else if(c==='A'){xs.push(n[5]);ys.push(n[6]);}else n.forEach((v,i)=>(i%2?ys:xs).push(v));}
    const x=Math.min(...xs),y=Math.min(...ys);return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
  };
  const painted=(d,id)=>'<clipPath id="'+id+'"><path d="'+d+'"/></clipPath>'+tone(d)+'<g clip-path="url(#'+id+')">'
    +(/[a-z]/.test(d)?tree(32,18,56,66,1):d.split('Z').filter(Boolean).map(bounds).map(([x,y,w,h])=>tree(x-w*.04,y-h*.06,w*1.08,h*1.2,Math.min(w,h)<24?0:1)).join(''))+'</g><path d="'+d+'"/>';
  const areas={
    Handbag:{Front:'M27 40H93L98 82H22Z',Back:'M34 48H86L89 75H31Z',Flap:'M26.5 40H93.5V45Q60 66 26.5 45Z',Sides:'M27 40H38L35 82H22ZM82 40H93L98 82H85Z',Strap:'M43 40V29C43 10 77 10 77 29V40H73V30C73 15 47 15 47 30V40Z',Lining:'M27 40Q60 30 93 40Q60 50 27 40Z'},
    'Travel bag':{Front:'M42 48H78V82H42Z',Back:'M22 50H98V76H22Z',Sides:'M16 47Q16 38 26 38H34V82H25Q16 82 16 75ZM86 38H94Q104 38 104 47V75Q104 82 95 82H86Z',Strap:'M42 40V31C42 17 78 17 78 31V40H74V32C74 21 46 21 46 32V40Z'},
    Trunk:{Front:'M14 50H106V82H14Z',Back:'M20 54H100V77H20Z',Lid:'M14 34H106V48H14Z',Sides:'M14 34H26V82H14ZM94 34H106V82H94Z',Lining:'M22 40H98V46H22Z'},
    Suitcase:{Front:'M36 24H84V78H36Z',Back:'M42 31H78V71H42Z',Sides:'M36 24H44V78H36ZM76 24H84V78H76Z',Lining:'M46 36H74V66H46Z'},
    Shoes:{Toe:'M80 66C90 67 102 69 104 77H79C78 74 78 70 80 66Z',Side:'M38 47C46 58 58 64 72 65L80 66C78 70 78 74 79 77H36C34 66 34 56 38 47Z',Heel:'M14 49C24 54 32 52 38 47C34 56 34 66 36 77H14Z'},
    'Small leather goods':{Front:'M18 39H76V82H18Z',Back:'M24 45H70V76H24Z',Flap:'M18 54H64Q69 54 69 59V62Q69 67 64 67H18Z'},
    Clothing:{Front:'M44 20C48 30 72 30 76 20L83 47V80H37V47Z',Back:'M42 34H78V72H42Z',Sleeves:'M44 20L22 32L30 50L37 47V34ZM76 20L98 32L90 50L83 47V34Z',Collar:'M44 20C48 30 72 30 76 20L64 38L60 32L56 38Z'},
    Accessory:{Front:'M45 16H60V39H45Z',Back:'M60 24A28 28 0 1 1 45 28.4L48.8 34.2A21 21 0 1 0 60 31Z'}
  };
  const zonesOf=name=>[...Object.keys(areas[name]||areas.Handbag),'Whole piece'];
  let serial=0;
  function zone(name,parts){
    const own=areas[name]?name:'Handbag',whole=piece[own].match(/class="t" d="([^"]+)"/)[1]+(areas[own].Strap||'');
    return svg('<g class="q">'+piece[own]+'</g>'+[].concat(parts).map(part=>painted(areas[own][part]||whole,'z'+(++serial))).join(''));
  }
  /* LA PIÈCE D'UNE DEMANDE, au récapitulatif, à l'envoi et dans My TOTEHM Cards : l'œuvre choisie, ou la pièce de luxe avec ce que l'artiste y peint. */
  const wish=({kind,format,item,zones=[]})=>kind!=='luxury'?svg(work[format]||work['Medium painting']):zones.length?zone(item,zones):svg(piece[item]||piece.Handbag);
  const wear={
    New:edge+fine('M38 32H56M38 36H48')+line('M76 26L78 32L84 34L78 36L76 42L74 36L68 34L74 32Z'),
    'Light wear':edge+fine('M40 34L46 30M66 58L76 52M52 48L56 46'),
    'Visible wear':edge+fine('M36 38L50 30M40 42L48 38M58 62L80 48M62 66L76 58M70 34L82 28M36 60L46 56')+fine('M30 66Q34 66 36 72'),
    Damaged:line('M30 20H90V48L82 52L88 58L78 72H30Z')+line('M44 20L50 34L42 44L54 56L48 72')+fine('M50 34L62 30M54 56L68 52M82 52L70 46')
  };
  const artist={
    studio:line('M14 34H106V58H14Z')+fine('M17 37H103V55H17Z')+'<g class="m" transform="translate(21.6 38.7) scale(.1455)"><path d="M24 28H60M42 28V75M191 28H237M214 28V75M275 25V75M275 28H311M275 50H306M275 72H312M358 25V75M399 25V75M358 50H399M453 75V30L479 64L505 30V75"/><ellipse cx="130" cy="50" rx="26" ry="22.5"/></g>',
    known:line('M24 66H96')+line('M30 58C34 36 44 24 46 32S34 60 42 56S52 40 56 42S50 58 58 54S66 40 70 44S68 56 76 52S86 46 92 48')+fine('M26 72H60'),
    local:line('M60 74C46 56 42 48 42 38A18 18 0 0 1 78 38C78 48 74 56 60 74Z')+line('M53 38a7 7 0 1 0 14 0a7 7 0 1 0 -14 0')+fine('M38 66C28 68 24 71 24 74C24 79 40 82 60 82S96 79 96 74C96 71 92 68 82 66')
  };
  /* ── LE MÊME LIEU : vous d'un côté de la ville, l'artiste de l'autre, sept étoiles et la même lune au-dessus. Une seule ligne part de
     vous, dessine les toits, et devient l'arbre sur la toile. Elle se trace une fois, à l'ouverture. ─────────────────────── */
  function meeting(kind){
    const city='M41 113C49 111 47 132 57 132H64V108H76V116H84V96H100V132H106C112 104 140 104 146 132H154V84L161 72L168 84V132H175V106H192V114H201V92H217V132H224C232 132 231 118 240 117';
    const star=[[78,52],[104,30],[131,55],[191,46],[216,24],[236,58],[262,38]];
    const art=kind==='luxury'?piece.Handbag.replace(ground(),''):canvas(27,20,42,40,1);let n=0;
    return '<svg class="ill meeting" viewBox="0 0 320 144" aria-hidden="true" focusable="false">'
      +'<path class="g" d="M14 132H306"/><path class="moon" d="M154 28a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/><path class="t" d="M154 28a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"/>'
      +person(33,132,.68)+person(292,132,.68)
      +'<path class="way" pathLength="1" d="'+city+'"/>'
      +(kind==='luxury'?line('M240 132V121H280V132')+'<g transform="translate(231.5 80.4) scale(.475)">'+art+'<g class="bloom">'+tree(24,42,72,42,1)+'</g></g>'
        :line('M247 132L254 118M273 132L266 118')+'<g class="bloom" transform="translate(221.6 71) scale(.8)">'+art+'</g>')
      +threads(i=>'M'+star[i].join(' ')+'h.01',' b star').replace(/<path /g,()=>'<path style="--i:'+(n++)+'" ')+'</svg>';
  }
  /* ── LA TAILLE : la pièce choisie, à l'échelle, grandit à côté d'une personne d'1,70 m ou d'un téléphone de 15 cm ─────────
     at   le corps de l'objet dans son dessin [x0, y0, x1, y1] : c'est lui qu'on mesure ; une anse dépasse (over, en parts de sa hauteur)
     cm   sa taille au repos [hauteur, largeur] ; step, l'arrondi quand on le tire
     k    l'échelle, en unités du dessin par centimètre ; eye, au mur, à hauteur du regard ; plinth, son socle en centimètres ; flat, libre dans les deux sens */
  const paint=[27,20,69,60],picture=age=>canvas(27,20,42,40,age);
  const SIZES={
    Handbag:{at:[22,40,98,82],cm:[22,30],k:2.3,over:.72,phone:1},'Travel bag':{at:[16,38,104,82],cm:[30,48],k:2,over:.5,phone:1},
    Trunk:{at:[14,34,106,82],cm:[55,110],k:.8},Suitcase:{at:[36,24,84,82],cm:[55,40],k:.8,over:.3},
    Shoes:{at:[14,47,104,82],cm:[11,29],k:4.2,step:.5,phone:1},'Small leather goods':{at:[18,39,106,82],cm:[10,19],k:5.4,step:.5,phone:1},
    Clothing:{at:[22,20,98,80],cm:[70,55],k:.8,eye:1},Accessory:{at:[32,16,88,80],cm:[13,11],k:4.6,step:.5,phone:1},
    'Small painting':{at:paint,flat:1,cm:[40,50],k:.8,eye:1,body:picture(0)},'Medium painting':{at:paint,flat:1,cm:[80,100],k:.8,eye:1,body:picture(1)},'Large painting':{at:paint,flat:1,cm:[150,190],k:.8,eye:1,body:picture(2)},
    Sculpture:{at:[36,18,57,62],cm:[70,34],k:.8,plinth:50,body:bust},
    'Fine-art photography':{at:[27,22,69,60],flat:1,cm:[60,80],k:.8,eye:1},'Drawing or work on paper':{at:[32,20,60,62],flat:1,cm:[70,50],k:.8,eye:1},
    'Street-art mural':{at:[8,10,112,82],flat:1,cm:[240,360],k:.4,step:5}
  };
  const EYE=125,CX=122,GROUND=190,TALL=166,WIDE=224;
  const bare=s=>s.replace(/<path class="g"[^>]*>/g,'').replace(/<g class="p".*?<\/g>/g,'');
  const sizeOf=name=>SIZES[name]||SIZES.Handbag;
  const foot=(s,h)=>s.eye?Math.max(0,EYE-h/2):s.plinth||0;
  /* La caméra reste où elle est tant que l'objet tient dans la vue ; au-delà, elle recule. */
  const camera_=(name,h,w)=>{const s=sizeOf(name);return Math.min(s.k,TALL/(foot(s,h)+h*(1+(s.over||0))),WIDE/w);};
  /* Le dessin, et le coin que l'on tire. */
  function scale(name,h,w,d,k){
    const s=sizeOf(name),[x0,y0,x1,y1]=s.at,up=foot(s,h),x=CX-w*k/2,y=GROUND-(up+h)*k,sx=w*k/(x1-x0),sy=h*k/(y1-y0),n=v=>v.toFixed(2);
    const deep=Math.min(d*k*.5,24),base=GROUND+(up&&!s.plinth?-up*k:0),right=x+w*k;
    /* la profondeur : le flanc d'une œuvre au mur, la place que prend au sol un objet posé */
    const side=!deep?'':s.eye?tone('M'+n(right)+' '+n(y)+'l'+n(deep)+' '+n(-deep*.5)+'V'+n(base-deep*.5)+'L'+n(right)+' '+n(base)+'Z')+fine('M'+n(x)+' '+n(y)+'l'+n(deep)+' '+n(-deep*.5)+'H'+n(right+deep)+'V'+n(base-deep*.5)+'L'+n(right)+' '+n(base)+'M'+n(right)+' '+n(y)+'l'+n(deep)+' '+n(-deep*.5))
      :tone('M'+n(x)+' '+GROUND+'H'+n(right)+'l'+n(-deep*.55)+' '+n(deep)+'H'+n(x-deep*.55)+'Z')+fine('M'+n(x)+' '+GROUND+'l'+n(-deep*.55)+' '+n(deep)+'H'+n(right-deep*.55)+'L'+n(right)+' '+GROUND);
    const under=s.plinth?line('M'+n(CX-w*k*.5-3)+' '+GROUND+'V'+n(GROUND-up*k)+'H'+n(CX+w*k*.5+3)+'V'+GROUND):'';
    const near=s.phone?'<g class="q"><rect x="'+n(286-3.6*k)+'" y="'+n(GROUND-15*k)+'" width="'+n(7.2*k)+'" height="'+n(15*k)+'" rx="'+n(1.1*k)+'"/>'+fine('M'+n(286-1*k)+' '+n(GROUND-13.7*k)+'h'+n(2*k)+'M'+n(286-1.3*k)+' '+n(GROUND-1*k)+'h'+n(2.6*k))+'</g>'
      :person(286,GROUND,+n(170*k/51));
    return {svg:'<path class="g" d="M8 '+GROUND+'H312"/>'+near+'<g class="o">'+side+under+'<g transform="translate('+n(x-x0*sx)+' '+n(y-y0*sy)+') scale('+sx.toFixed(4)+' '+sy.toFixed(4)+')">'+bare(s.body||piece[name]||work[name]||piece.Handbag)+'</g></g>',
      grip:[right,y],beside:s.phone?'a phone':'a person 170 cm tall'};
  }
  /* L'inverse : un point de la vue, et la taille qui y pose le coin. Une œuvre plate s'étire dans les deux sens ; un objet garde ses proportions `like` [hauteur, largeur]. */
  function pull(name,px,py,k,like){
    const s=sizeOf(name),step=s.step||1,top=(GROUND-py)/k,least=step*8;
    const h=s.eye?(top>=2*EYE?top:2*(top-EYE)):top-(s.plinth||0),fit=(v,most)=>Math.round(Math.max(least,Math.min(most,v))/step)*step;
    const most=s.eye?2*(TALL/k-EYE):(TALL/k-(s.plinth||0))/(1+(s.over||0));
    const w=2*(px-CX)/k,wide=Math.floor(WIDE/k);
    if(!s.flat){const [lh,lw]=like,f=Math.min((h*lh+w/2*lw/2)/(lh*lh+lw*lw/4),most/lh,wide/lw),g=Math.max(f,least/Math.min(lh,lw));return {h:Math.round(g*lh/step)*step,w:Math.round(g*lw/step)*step,step};}
    return {h:fit(h,Math.floor(most)),w:fit(w,wide),step};
  }
  /* Une peinture change de nom en grandissant. */
  const paintingOf=(h,w)=>{const m=Math.max(h,w);return m<=60?'Small painting':m<=130?'Medium painting':'Large painting';};
  const size={rest:name=>sizeOf(name).cm,camera:camera_,scale,pull,step:name=>sizeOf(name).step||1,paintingOf};
  const camera=line('M14 26V14H26M94 14H106V26M106 66V78H94M26 78H14V66')+line('M34 34H46L50 28H70L74 34H86Q89 34 89 37V63Q89 66 86 66H34Q31 66 31 63V37Q31 34 34 34Z')
    +line('M48 50a12 12 0 1 0 24 0a12 12 0 1 0 -24 0')+fine('M53 50a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M80 39.5H84');
  /* ── LES OBJETS D'UNE TOTEHM CARD : ce qu'un membre possède déjà. Le sac, le vêtement et les chaussures sont ceux des pièces. ── */
  const object={
    Watch:ground(34,86)+tone('M42 46a18 18 0 1 0 36 0a18 18 0 1 0 -36 0Z')+line('M42 46a18 18 0 1 0 36 0a18 18 0 1 0 -36 0')+fine('M46 46a14 14 0 1 0 28 0a14 14 0 1 0 -28 0')
      +line('M49 31.5L51 11H69L71 31.5M49 60.5L51 82H69L71 60.5')+fine('M54 13V29M66 13V29M54 63V80M66 63V80')+line('M60 36.5V46L66.5 50')+line('M78 43.5H81V48.5H78')+fine('M60 33.5V35.5M60 56.5V58.5M47.5 46H49.5M70.5 46H72.5'),
    Bag:piece.Handbag,Clothing:piece.Clothing,Shoes:piece.Shoes,
    Jewel:ground(30,90)+tone('M48 21H72L78 29L60 45L42 29Z')+line('M48 21H72L78 29L60 45L42 29Z')+fine('M42 29H78M52 21L50 29L60 45L70 29L68 21M55 29L60 21L65 29')
      +line('M52 41.5A21 21 0 1 0 68 41.5')+line('M55.5 45A16.5 16.5 0 1 0 64.5 45'),
    Instrument:ground(34,86)+tone('M60 41C52 41 47 44 47 50C47 55 44 57 42 62C38 73 46 82 60 82S82 73 78 62C76 57 73 55 73 50C73 44 68 41 60 41Z')+line('M57.5 41C51 41.6 47 44.6 47 50C47 55 44 57 42 62C38 73 46 82 60 82S82 73 78 62C76 57 73 55 73 50C73 44.6 69 41.6 62.5 41')
      +line('M57.5 51.5V14H62.5V51.5')+line('M56 14L55 5H65L64 14Z')+line('M54.5 57a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0')+line('M54 71H66')+fine('M59.2 14V71M60.8 14V71')+fine('M55 7.5H52.5M55.4 11H53M65 7.5H67.5M64.6 11H67M57.5 22H62.5M57.5 29H62.5M57.5 35.5H62.5M57.5 41.5H62.5'),
    Vehicle:ground(6,114)+tone('M10 70V58Q10 53 15 52L32 49L45 36Q47 34 50 34H76Q79 34 81 36L92 49L104 52Q110 54 110 60V70Z')
      +line('M22 71H13Q10 71 10 67V58Q10 53 15 52L32 49L45 36Q47 34 50 34H76Q79 34 81 36L92 49L104 52Q110 54 110 60V67Q110 71 106 71H100M42 71H80')
      +line('M22 72a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M80 72a10 10 0 1 0 20 0a10 10 0 1 0 -20 0')+fine('M28 72a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M86 72a4 4 0 1 0 8 0a4 4 0 1 0 -8 0')
      +fine('M39 48.5L48.5 38.5H61V48.5ZM65 38.5H76L86 48.5H65Z')+fine('M63 51V67M66.5 55H71M11 60H17M104 59H109'),
    Trophy:ground(30,90)+tone('M42 11H78V29C78 43 71 51 60 51S42 43 42 29Z')+line('M42 11H78V29C78 43 71 51 60 51S42 43 42 29Z')+line('M42 17H32C32 29 35 35 43.5 37M78 17H88C88 29 85 35 76.5 37')
      +line('M60 51V66M51 66H69V72H51ZM45 72H75V82H45Z')+fine('M42 16H78M52 20V44M68 20V44M51 77H69'),
    Book:ground(28,92)+tone('M39 13H79V82H39Z')+line('M39 16Q39 13 42 13H79V82H42Q39 82 39 79Z')+fine('M45 13V82')+line('M79 16.5L84.5 19.5V79L79 82')+fine('M81 18.5V80M82.8 19.5V79.4')+line('M52 28H72M52 35H65')+fine('M52 70H62'),
    Camera:ground()+tone('M22 40H98V82H22Z')+line('M22 44Q22 40 26 40H41L47 31H73L79 40H94Q98 40 98 44V78Q98 82 94 82H26Q22 82 22 78Z')+line('M44 62a16 16 0 1 0 32 0a16 16 0 1 0 -32 0')
      +fine('M49 62a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M55.5 62a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0')+line('M28 40V35.5H36V40')+fine('M22 50H48M72 50H98M84 45H92M53 35.5H67'),
    Artwork:ground()+tone('M31 12H89V68H31Z')+line('M31 12H89V68H31Z')+line('M38 19H82V61H38Z')+fine('M38 51L50 38L58 46L69 32L82 47M38 55.5H82M46 27.5a4 4 0 1 0 8 0a4 4 0 1 0 -8 0')+fine('M31 12L38 19M89 12L82 19M31 68L38 61M89 68L82 61'),
    Other:'<path class="d" d="M38 46a22 22 0 1 0 44 0a22 22 0 1 0 -44 0"/>'+fine('M60 38V54M52 46H68')
  };
  const sets={piece,work,direction,palette,surface,technique,frame,way,wear,artist,object};
  const boxes={surface:'24 14 74 66',technique:'24 14 74 66',wear:'24 14 74 66',palette:'14 6 92 80',direction:'18 2 84 88',frame:'18 2 84 88'};
  /* ── LE TOTEHM PAPER : la feuille navy de totehm.com, ses douze perforations, sa lettre. Le tracé est celui de com/paper.html. ── */
  const sheetOf='M0 0H42.56A13.86 13.86 0 0 0 70.28 0H98.58A13.86 13.86 0 0 0 126.30 0H154.60A13.86 13.86 0 0 0 182.32 0H224.88V42.16A13.86 13.86 0 0 0 224.88 69.88V98.18A13.86 13.86 0 0 0 224.88 125.90V154.20A13.86 13.86 0 0 0 224.88 181.92V224.08H182.32A13.86 13.86 0 0 0 154.60 224.08H126.30A13.86 13.86 0 0 0 98.58 224.08H70.28A13.86 13.86 0 0 0 42.56 224.08H0V181.92A13.86 13.86 0 0 0 0 154.20V125.90A13.86 13.86 0 0 0 0 98.18V69.88A13.86 13.86 0 0 0 0 42.16Z';
  let papers=0;
  const paper=()=>{const n='paper'+(++papers),stop=(o,c,a)=>'<stop offset="'+o+'" stop-color="'+c+'" stop-opacity="'+a+'"/>';
    return '<svg class="paper-sheet" viewBox="-1 -1 226.88 226.08" aria-hidden="true" focusable="false"><defs><linearGradient id="'+n+'" x1=".32" y1="0" x2=".62" y2="1">'
      +stop(0,'#fff',.19)+stop(.5,'#fff',0)+stop(.5,'#000',0)+stop(1,'#000',.3)+'</linearGradient><linearGradient id="'+n+'e" x1="0" y1="0" x2="0" y2="1">'
      +stop(0,'#fff',.62)+stop(.3,'#cfd4ff',.2)+stop(1,'#8f9ad6',.12)+'</linearGradient></defs><path fill="#333366" d="'+sheetOf+'"/><path fill="#626286" d="M20.65 0H37.84V224.08H20.65Z"/>'
      +'<path fill="url(#'+n+')" d="'+sheetOf+'"/><path fill="none" stroke="url(#'+n+'e)" d="'+sheetOf+'"/>'
      +'<path fill="#fff" d="M79.87 48.03H146.58V57.66H118.05V110.39H126.28V114.75H100.18V110.39H108.41V57.66H79.87Z"/><path fill="#fff" d="M92.92 123.26L87.47 123.26L87.47 121.84L100.02 121.84L100.02 123.26L94.56 123.26L94.56 137.36L92.92 137.36ZM113.98 137.5C112.44 137.5 111.05 137.16 109.8 136.47C108.56 135.78 107.58 134.84 106.88 133.64C106.18 132.44 105.83 131.09 105.83 129.59C105.83 128.1 106.18 126.76 106.88 125.56C107.58 124.37 108.56 123.42 109.8 122.73C111.05 122.05 112.44 121.7 113.98 121.7C115.52 121.7 116.91 122.05 118.14 122.73C119.38 123.41 120.35 124.35 121.06 125.56C121.77 126.76 122.13 128.1 122.13 129.59C122.13 131.09 121.77 132.45 121.06 133.66C120.35 134.85 119.38 135.8 118.14 136.48C116.91 137.16 115.52 137.5 113.98 137.5ZM113.98 136.03C115.21 136.03 116.32 135.76 117.31 135.2C118.3 134.64 119.08 133.87 119.64 132.89C120.2 131.91 120.48 130.81 120.48 129.59C120.48 128.39 120.2 127.29 119.64 126.31C119.08 125.32 118.3 124.55 117.31 124C116.32 123.45 115.21 123.17 113.98 123.17C112.75 123.17 111.64 123.45 110.64 124C109.65 124.55 108.87 125.32 108.3 126.31C107.72 127.29 107.44 128.39 107.44 129.59C107.44 130.81 107.72 131.91 108.3 132.89C108.87 133.87 109.65 134.64 110.64 135.2C111.64 135.76 112.75 136.03 113.98 136.03ZM133.39 123.26L127.94 123.26L127.94 121.84L140.48 121.84L140.48 123.26L135.03 123.26L135.03 137.36L133.39 137.36ZM90.43 165.63L90.43 168.28L75.03 168.28L75.03 147.04L90.01 147.04L90.01 149.68L78.06 149.68L78.06 156.2L88.71 156.2L88.71 158.78L78.06 158.78L78.06 165.63ZM118.62 147.04L118.62 168.28L115.59 168.28L115.59 158.81L103.38 158.81L103.38 168.28L100.35 168.28L100.35 147.04L103.38 147.04L103.38 156.17L115.59 156.17L115.59 147.04ZM149.67 168.28L149.64 152.81L141.97 165.7L140.58 165.7L132.89 152.88L132.89 168.28L129.98 168.28L129.98 147.04L132.47 147.04L141.33 161.96L150.08 147.04L152.56 147.04L152.59 168.28Z"/></svg>';};
  return {zone,zonesOf,wish,paper,size,draw:(set,name)=>sets[set]?.[name]?svg(sets[set][name],boxes[set]):'',camera:svg(camera),meeting,has:(set,name)=>!!sets[set]?.[name],sets:Object.fromEntries(Object.entries(sets).map(([k,v])=>[k,Object.keys(v)]))};
})();
globalThis.TOTEHM_ART=TOTEHM_ART;
