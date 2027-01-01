/* LA TOTEHM CARD (Wah, 31/12) — « du full screen ultra minimaliste avec une story / vision qui se déroule en musique ». Une carte que l'on glisse :
   1. l'intention : sa couleur sur tout l'écran, l'objet teinté par elle, son slogan, la musique ;
   2. la box, plein écran : rouge-violet pour une Story, bleu clair pour une Vision ; ses mots se déroulent, ou sa voix se joue ;
   3. l'objet dans ses vraies couleurs, puis ses autres photos et vidéos ;
   4. qui raconte, ce qu'est l'objet, et sa certification.
   La même pour les trois catégories de totehm.space (Artworks, Luxury, Object), pour le Discover et pour le Decode.
   `TCARD.open(record, from)` l'ouvre depuis un élément de la page ; `TCARD.face(record)` la dessine en petit, pour les grilles ;
   `TCARD.of`, `TCARD.made` et `TCARD.examples` disent d'où elle vient.
   La musique reste dans le lecteur de sa plateforme (`tools/musique.js`), visible, au toucher seulement. */
const TCARD=(()=>{
  const INT={fight:['Fight','#E24B4A'],flow:['Flow','#e48b31'],enrich:['Enrich','#fcbe21'],love:['Love','#639922'],express:['Express','#1D9E75'],focus:['Focus','#378ADD'],celebrate:['Celebrate','#7F77DD']};
  const BOX={story:['My Story','#743169'],vision:['My Vision','#36498c'],habit:['My Action','#333366'],objective:['My Objective','#36498c'],repulsion:['My Repulsion','#743169']};
  const T='M79.87 48.03H146.58V57.66H118.05V110.39H126.28V114.75H100.18V110.39H108.41V57.66H79.87Z';   // le T du logo
  const NAVY='#333366',KINDS={artwork:'Artwork',luxury:'Luxury',object:'Object'};
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const icon=(d,box=16)=>'<svg viewBox="0 0 '+box+' '+box+'" aria-hidden="true">'+d+'</svg>';
  const PLAY='<path class="plein" d="M5.4 3.4v9.2L12.6 8Z"/>',PAUSE='<path class="plein" d="M4.6 3.6h2.4v8.8H4.6ZM9 3.6h2.4v8.8H9Z"/>',CROSS='<path d="M3 3 L13 13 M13 3 L3 13"/>',LOUD='<path d="M2.6 6.2v3.6h2.2L8 12.6V3.4L4.8 6.2ZM10.2 6a2.8 2.8 0 0 1 0 4M12 4.2a5.4 5.4 0 0 1 0 7.6"/>',MUTE='<path d="M2.6 6.2v3.6h2.2L8 12.6V3.4L4.8 6.2ZM10.6 6.4l3 3.2M13.6 6.4l-3 3.2"/>';
  const key=(cls,label,d)=>{const b=el('button','k2 bq-paper-key '+cls);b.type='button';b.setAttribute('aria-label',label);b.innerHTML=icon(d);return b;};
  const relabel=(b,label,d)=>{b.setAttribute('aria-label',label);b.innerHTML=icon(d);};
  const time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');

  /* ── LE SLOGAN : l'intention, puis Higher, dans les lettres et sur le papier perforé du [Higher] (600 × 200, trous de 14 tous les 80). ── */
  const LETTERS={space:43.2,higher:[526.5,'M85.8 -100.8H119.8L99.6 0H65.7L85.8 -100.8ZM34.3 0H0.3L20.4 -100.8H54.4L34.3 0ZM75.3 -37.2H39.5L45.1 -65.1H80.9L75.3 -37.2ZM115.1 0 130.8 -78.8H163.2L147.5 0H115.1ZM150.5 -85.1Q142 -85.1 137 -89.6Q132 -94 132 -100.5Q132 -108.1 137.7 -113.2Q143.4 -118.2 152.8 -118.2Q161.3 -118.2 166.2 -114Q171.2 -109.9 171.2 -103.4Q171.2 -95.3 165.5 -90.2Q159.8 -85.1 150.5 -85.1ZM199.3 29.4Q187.3 29.4 177.5 26.9Q167.6 24.5 160.3 19.6L174.1 -2.6Q178.8 1 185.8 3.1Q192.8 5.2 199.9 5.2Q209.4 5.2 213.7 1.2Q218 -2.7 219.5 -9.8L221.5 -19.9L227.4 -42.3L232.4 -66.8L234.7 -78.8H265.7L253.2 -15.8Q248.4 8.2 234.5 18.8Q220.6 29.4 199.3 29.4ZM200 -4.3Q191.4 -4.3 183.6 -8.4Q175.8 -12.4 170.9 -20Q166 -27.6 166 -38.3Q166 -47.1 169.3 -54.6Q172.5 -62.2 178.3 -68Q184.2 -73.7 191.9 -77Q199.6 -80.2 208.4 -80.2Q217.2 -80.2 223.7 -76.8Q230.3 -73.3 233.1 -65Q236 -56.7 233.6 -42.3Q231.4 -29.4 226.8 -21Q222.2 -12.5 215.4 -8.4Q208.7 -4.3 200 -4.3ZM210.4 -29.8Q214.6 -29.8 217.7 -31.6Q220.9 -33.4 222.6 -36.7Q224.4 -40 224.4 -44.5Q224.4 -49 221.4 -51.8Q218.4 -54.6 213 -54.6Q208.8 -54.6 205.6 -52.8Q202.5 -51 200.7 -47.7Q198.9 -44.4 198.9 -39.9Q198.9 -35.4 202 -32.6Q205.1 -29.8 210.4 -29.8ZM332.6 -80.2Q342 -80.2 349.1 -76.1Q356.1 -72 359.2 -63.9Q362.3 -55.7 359.9 -43.5L351.2 0H318.7L326.6 -39.6Q327.9 -46.1 326 -49.5Q324.1 -52.8 319 -52.8Q313.5 -52.8 309.7 -49.2Q306 -45.5 304.4 -37.9L296.8 0H264.2L285.6 -106.8H318.1L308.2 -57L302.4 -62.8Q308 -71.9 316.3 -76Q324.6 -80.2 332.6 -80.2ZM412.3 1.4Q399.3 1.4 389.6 -3Q379.9 -7.5 374.4 -15.7Q368.9 -23.9 368.9 -35Q368.9 -48 375 -58.2Q381 -68.4 392 -74.3Q403.1 -80.2 417.7 -80.2Q430.4 -80.2 439.3 -75.7Q448.3 -71.3 453 -63.5Q457.8 -55.7 457.8 -45.5Q457.8 -41.9 457.3 -38.4Q456.8 -35 456 -31.8H394.8L397.9 -47.5H441.1L427.5 -43.3Q428.7 -48 427.5 -51.2Q426.2 -54.4 423.4 -56.2Q420.5 -58 416.3 -58Q410.4 -58 406.9 -54.9Q403.5 -51.7 402 -46.7Q400.5 -41.6 400.5 -36.1Q400.5 -28.8 404.4 -25.7Q408.4 -22.6 416 -22.6Q420.5 -22.6 424.9 -24Q429.4 -25.3 433.2 -28.1L446.7 -8.4Q438.6 -2.9 429.9 -0.7Q421.2 1.4 412.3 1.4ZM458.6 0 474.3 -78.8H505L500.5 -56.4L497.5 -62.8Q502.4 -72.1 511.1 -76.2Q519.8 -80.2 531.1 -80.2L525.3 -51.4Q523.3 -51.7 521.6 -51.8Q520 -52 518.3 -52Q510.2 -52 505.2 -48.4Q500.3 -44.8 498.5 -36.4L491.2 0H458.6Z'],
    words:{fight:[409.2,'M43.5 -57.9H87.8L82.7 -32.3H38.4ZM34.3 0H0.3L20.4 -100.8H102.4L97.2 -75.2H49.2ZM92 0 107.7 -78.8H140.1L124.4 0ZM127.4 -85.1Q118.9 -85.1 114 -89.6Q109 -94 109 -100.5Q109 -108.1 114.7 -113.2Q120.4 -118.2 129.7 -118.2Q138.2 -118.2 143.2 -114Q148.2 -109.9 148.2 -103.4Q148.2 -95.3 142.5 -90.2Q136.8 -85.1 127.4 -85.1ZM176.3 29.4Q164.3 29.4 154.4 26.9Q144.6 24.5 137.2 19.6L151.1 -2.6Q155.8 1 162.8 3.1Q169.8 5.2 176.8 5.2Q186.3 5.2 190.7 1.2Q195 -2.7 196.4 -9.8L198.4 -19.9L204.3 -42.3L209.4 -66.8L211.7 -78.8H242.6L230.1 -15.8Q225.4 8.2 211.5 18.8Q197.6 29.4 176.3 29.4ZM177 -4.3Q168.3 -4.3 160.6 -8.4Q152.8 -12.4 147.9 -20Q143 -27.6 143 -38.3Q143 -47.1 146.2 -54.6Q149.5 -62.2 155.3 -68Q161.1 -73.7 168.8 -77Q176.5 -80.2 185.3 -80.2Q194.1 -80.2 200.7 -76.8Q207.2 -73.3 210.1 -65Q213 -56.7 210.5 -42.3Q208.4 -29.4 203.8 -21Q199.2 -12.5 192.4 -8.4Q185.6 -4.3 177 -4.3ZM187.3 -29.8Q191.5 -29.8 194.7 -31.6Q197.9 -33.4 199.6 -36.7Q201.3 -40 201.3 -44.5Q201.3 -49 198.4 -51.8Q195.4 -54.6 189.9 -54.6Q185.8 -54.6 182.6 -52.8Q179.4 -51 177.6 -47.7Q175.8 -44.4 175.8 -39.9Q175.8 -35.4 178.9 -32.6Q182 -29.8 187.3 -29.8ZM309.6 -80.2Q319 -80.2 326 -76.1Q333.1 -72 336.2 -63.9Q339.3 -55.7 336.8 -43.5L328.2 0H295.6L303.6 -39.6Q304.8 -46.1 303 -49.5Q301.1 -52.8 295.9 -52.8Q290.4 -52.8 286.7 -49.2Q283 -45.5 281.4 -37.9L273.7 0H241.2L262.5 -106.8H295.1L285.1 -57L279.4 -62.8Q285 -71.9 293.3 -76Q301.5 -80.2 309.6 -80.2ZM380 1.4Q369.9 1.4 362.9 -2.3Q355.8 -6 352.9 -13.3Q350.1 -20.6 352.1 -30.8L365.2 -96.5H397.7L384.6 -31Q383.9 -26.9 385.5 -25.1Q387.1 -23.2 390.4 -23.2Q392.4 -23.2 394.1 -23.7Q395.7 -24.2 397.6 -25.1L401.3 -3.2Q396.9 -0.7 391.3 0.4Q385.8 1.4 380 1.4ZM346 -55 350.8 -78.8H410.3L405.5 -55Z'],
      flow:[376.4,'M43.5 -57.9H87.8L82.7 -32.3H38.4ZM34.3 0H0.3L20.4 -100.8H102.4L97.2 -75.2H49.2ZM92 0 113.3 -106.8H145.9L124.6 0ZM185.2 1.4Q172.2 1.4 162.6 -3.1Q152.9 -7.6 147.7 -15.8Q142.4 -24 142.4 -35Q142.4 -48 148.8 -58.2Q155.1 -68.4 166.2 -74.3Q177.3 -80.2 191.5 -80.2Q204.6 -80.2 214.2 -75.7Q223.8 -71.1 229 -63Q234.3 -54.9 234.3 -43.8Q234.3 -30.8 228 -20.6Q221.6 -10.4 210.6 -4.5Q199.6 1.4 185.2 1.4ZM187.1 -23.9Q191.4 -23.9 194.5 -26.1Q197.7 -28.4 199.5 -32.5Q201.3 -36.6 201.3 -42.2Q201.3 -47.2 198.3 -51Q195.3 -54.9 189.6 -54.9Q185.5 -54.9 182.2 -52.6Q179 -50.4 177.2 -46.3Q175.4 -42.2 175.4 -36.6Q175.4 -31 178.5 -27.4Q181.6 -23.9 187.1 -23.9ZM254.3 0 241.6 -78.8H271.3L280.1 -14.8H264.7L299.2 -78.8H327.2L336.1 -14.8H320.8L355.2 -78.8H385.5L343 0H310.9L302.8 -50.7H312.5L286.3 0Z'],
      enrich:[500.8,'M44.1 -63.4H89L84.1 -38.9H39.2ZM38.7 -25.6H89.3L84.1 0H0.3L20.4 -100.8H102.4L97.2 -75.2H48.7ZM164.6 -80.2Q174.4 -80.2 181.4 -76.1Q188.4 -72 191.3 -63.9Q194.3 -55.7 191.8 -43.5L183.2 0H150.6L158.5 -39.6Q159.8 -46.1 158 -49.5Q156.1 -52.8 150.9 -52.8Q145.4 -52.8 141.7 -49.2Q138 -45.5 136.4 -37.9L128.7 0H96.2L111.9 -78.8H142.6L138.1 -56.7L134.4 -62.8Q140 -71.9 148.2 -76Q156.5 -80.2 164.6 -80.2ZM197.3 0 213 -78.8H243.6L239.2 -56.4L236.2 -62.8Q241.1 -72.1 249.8 -76.2Q258.5 -80.2 269.7 -80.2L264 -51.4Q261.9 -51.7 260.3 -51.8Q258.6 -52 256.9 -52Q248.8 -52 243.9 -48.4Q238.9 -44.8 237.2 -36.4L229.8 0ZM262.9 0 278.6 -78.8H311L295.3 0ZM298.4 -85.1Q289.9 -85.1 284.9 -89.6Q279.9 -94 279.9 -100.5Q279.9 -108.1 285.6 -113.2Q291.3 -118.2 300.7 -118.2Q309.2 -118.2 314.1 -114Q319.1 -109.9 319.1 -103.4Q319.1 -95.3 313.4 -90.2Q307.7 -85.1 298.4 -85.1ZM356.1 1.4Q343.2 1.4 333.5 -3.1Q323.9 -7.6 318.5 -15.8Q313.2 -24 313.2 -35Q313.2 -48 319.5 -58.2Q325.9 -68.4 337.1 -74.3Q348.3 -80.2 362.9 -80.2Q377 -80.2 387.4 -74Q397.7 -67.8 401.9 -57.2L374.3 -44.5Q372.2 -50 368.9 -52.3Q365.5 -54.6 361.3 -54.6Q357 -54.6 353.5 -52.3Q350.1 -50.1 348.1 -46.2Q346.2 -42.3 346.2 -37Q346.2 -31.4 349.3 -27.8Q352.5 -24.2 358.6 -24.2Q363.3 -24.2 366.9 -26.5Q370.5 -28.8 373.2 -34.3L397 -20.4Q391.2 -10.1 380.7 -4.3Q370.1 1.4 356.1 1.4ZM467.4 -80.2Q476.8 -80.2 483.8 -76.1Q490.9 -72 494 -63.9Q497.1 -55.7 494.6 -43.5L486 0H453.5L461.4 -39.6Q462.7 -46.1 460.8 -49.5Q458.9 -52.8 453.7 -52.8Q448.3 -52.8 444.5 -49.2Q440.8 -45.5 439.2 -37.9L431.6 0H399L420.3 -106.8H452.9L442.9 -57L437.2 -62.8Q442.8 -71.9 451.1 -76Q459.4 -80.2 467.4 -80.2Z'],
      love:[367.9,'M0.3 0 20.4 -100.8H54.4L39.6 -26.4H85.1L79.8 0ZM134.4 1.4Q121.4 1.4 111.7 -3.1Q102.1 -7.6 96.8 -15.8Q91.6 -24 91.6 -35Q91.6 -48 97.9 -58.2Q104.3 -68.4 115.3 -74.3Q126.4 -80.2 140.7 -80.2Q153.8 -80.2 163.4 -75.7Q172.9 -71.1 178.2 -63Q183.5 -54.9 183.5 -43.8Q183.5 -30.8 177.1 -20.6Q170.8 -10.4 159.8 -4.5Q148.8 1.4 134.4 1.4ZM136.2 -23.9Q140.5 -23.9 143.7 -26.1Q146.9 -28.4 148.7 -32.5Q150.5 -36.6 150.5 -42.2Q150.5 -47.2 147.5 -51Q144.4 -54.9 138.8 -54.9Q134.6 -54.9 131.4 -52.6Q128.2 -50.4 126.4 -46.3Q124.6 -42.2 124.6 -36.6Q124.6 -31 127.7 -27.4Q130.8 -23.9 136.2 -23.9ZM205.8 0 189.8 -78.8H221.9L233.7 -14.7H216.9L254.7 -78.8H286.8L239.5 0ZM320.8 1.4Q307.9 1.4 298.2 -3Q288.4 -7.5 283 -15.7Q277.5 -23.9 277.5 -35Q277.5 -48 283.5 -58.2Q289.6 -68.4 300.6 -74.3Q311.6 -80.2 326.3 -80.2Q339 -80.2 347.9 -75.7Q356.8 -71.3 361.6 -63.5Q366.3 -55.7 366.3 -45.5Q366.3 -41.9 365.8 -38.4Q365.3 -35 364.6 -31.8H303.4L306.4 -47.5H349.6L336.1 -43.3Q337.2 -48 336 -51.2Q334.8 -54.4 331.9 -56.2Q329 -58 324.9 -58Q319 -58 315.5 -54.9Q312 -51.7 310.5 -46.7Q309 -41.6 309 -36.1Q309 -28.8 313 -25.7Q316.9 -22.6 324.6 -22.6Q329 -22.6 333.5 -24Q338 -25.3 341.7 -28.1L355.2 -8.4Q347.2 -2.9 338.5 -0.7Q329.8 1.4 320.8 1.4Z'],
      express:[611.6,'M44.1 -63.4H89L84.1 -38.9H39.2ZM38.7 -25.6H89.3L84.1 0H0.3L20.4 -100.8H102.4L97.2 -75.2H48.7ZM87.1 0 134.9 -49 130.3 -32.7 106 -78.8H140.1L153.8 -51.6H138.8L164 -78.8H199.6L153.8 -31.1L156.7 -47.8L182.2 0H147.6L133.8 -27.8H149.3L123.8 0ZM245.8 1.4Q236.7 1.4 229.9 -2.3Q223.1 -6 220.1 -15Q217.2 -23.9 219.6 -39.3Q221.8 -52.1 226.5 -61.3Q231.3 -70.4 238.5 -75.3Q245.8 -80.2 255.3 -80.2Q263.2 -80.2 270.6 -76Q278.1 -71.7 282.9 -63.6Q287.7 -55.6 287.7 -43.8Q287.7 -34.1 284.4 -25.8Q281.1 -17.6 275.3 -11.4Q269.4 -5.3 261.9 -1.9Q254.3 1.4 245.8 1.4ZM183.5 27.9 204.8 -78.8H235.4L233.3 -68.1L228 -39.3L223.8 -10.8L216 27.9ZM240.5 -24.2Q244.8 -24.2 248 -26.4Q251.1 -28.7 252.9 -32.7Q254.7 -36.7 254.7 -42.2Q254.7 -47.7 251.6 -51.1Q248.5 -54.6 243.1 -54.6Q238.9 -54.6 235.7 -52.3Q232.4 -50.1 230.6 -46.1Q228.8 -42 228.8 -36.6Q228.8 -31.1 231.9 -27.6Q235 -24.2 240.5 -24.2ZM289.9 0 305.6 -78.8H336.2L331.8 -56.4L328.8 -62.8Q333.6 -72.1 342.4 -76.2Q351.1 -80.2 362.3 -80.2L356.5 -51.4Q354.5 -51.7 352.9 -51.8Q351.2 -52 349.5 -52Q341.4 -52 336.5 -48.4Q331.5 -44.8 329.8 -36.4L322.4 0ZM401.8 1.4Q388.8 1.4 379.1 -3Q369.4 -7.5 363.9 -15.7Q358.4 -23.9 358.4 -35Q358.4 -48 364.5 -58.2Q370.5 -68.4 381.5 -74.3Q392.5 -80.2 407.2 -80.2Q419.9 -80.2 428.8 -75.7Q437.8 -71.3 442.5 -63.5Q447.3 -55.7 447.3 -45.5Q447.3 -41.9 446.8 -38.4Q446.3 -35 445.5 -31.8H384.3L387.4 -47.5H430.6L417 -43.3Q418.2 -48 417 -51.2Q415.7 -54.4 412.8 -56.2Q410 -58 405.8 -58Q399.9 -58 396.4 -54.9Q393 -51.7 391.5 -46.7Q390 -41.6 390 -36.1Q390 -28.8 393.9 -25.7Q397.9 -22.6 405.5 -22.6Q410 -22.6 414.4 -24Q418.9 -25.3 422.6 -28.1L436.2 -8.4Q428.1 -2.9 419.4 -0.7Q410.7 1.4 401.8 1.4ZM481 1.4Q470.4 1.4 461 -0.6Q451.6 -2.7 446.4 -5.8L457.6 -27.9Q463.5 -24.3 471 -22.5Q478.4 -20.7 485 -20.7Q490.5 -20.7 492.6 -21.8Q494.6 -22.9 494.6 -24.5Q494.6 -26.2 491.8 -27Q488.9 -27.8 484.3 -28.4Q479.8 -28.9 474.8 -30.1Q469.7 -31.2 465.2 -33.5Q460.7 -35.7 457.8 -39.7Q454.9 -43.8 454.9 -50.4Q454.9 -60.6 460.9 -67.2Q466.8 -73.7 476.9 -77Q487 -80.2 499.2 -80.2Q507.9 -80.2 515.9 -78.7Q523.9 -77.2 530.1 -74.3L518.8 -52.1Q512.6 -55.7 506.5 -56.9Q500.4 -58 495.4 -58Q489.7 -58 487.6 -56.8Q485.4 -55.6 485.4 -54.1Q485.4 -52.4 488.3 -51.6Q491.2 -50.7 495.6 -50Q500.1 -49.4 505.2 -48.3Q510.3 -47.2 514.8 -45Q519.3 -42.8 522.1 -38.7Q525 -34.7 525 -28.1Q525 -18.3 519 -11.7Q513.1 -5 503.1 -1.8Q493.1 1.4 481 1.4ZM562.3 1.4Q551.8 1.4 542.4 -0.6Q532.9 -2.7 527.8 -5.8L539 -27.9Q544.9 -24.3 552.3 -22.5Q559.7 -20.7 566.4 -20.7Q571.8 -20.7 573.9 -21.8Q576 -22.9 576 -24.5Q576 -26.2 573.1 -27Q570.2 -27.8 565.7 -28.4Q561.2 -28.9 556.1 -30.1Q551.1 -31.2 546.6 -33.5Q542 -35.7 539.1 -39.7Q536.3 -43.8 536.3 -50.4Q536.3 -60.6 542.2 -67.2Q548.2 -73.7 558.3 -77Q568.4 -80.2 580.6 -80.2Q589.2 -80.2 597.2 -78.7Q605.2 -77.2 611.4 -74.3L600.2 -52.1Q594 -55.7 587.9 -56.9Q581.8 -58 576.7 -58Q571.1 -58 568.9 -56.8Q566.8 -55.6 566.8 -54.1Q566.8 -52.4 569.7 -51.6Q572.5 -50.7 577 -50Q581.5 -49.4 586.6 -48.3Q591.7 -47.2 596.2 -45Q600.6 -42.8 603.5 -38.7Q606.4 -34.7 606.4 -28.1Q606.4 -18.3 600.4 -11.7Q594.4 -5 584.4 -1.8Q574.4 1.4 562.3 1.4Z'],
      focus:[459.8,'M43.5 -57.9H87.8L82.7 -32.3H38.4ZM34.3 0H0.3L20.4 -100.8H102.4L97.2 -75.2H49.2ZM136.8 1.4Q123.8 1.4 114.2 -3.1Q104.5 -7.6 99.3 -15.8Q94 -24 94 -35Q94 -48 100.4 -58.2Q106.7 -68.4 117.8 -74.3Q128.9 -80.2 143.1 -80.2Q156.2 -80.2 165.8 -75.7Q175.4 -71.1 180.6 -63Q185.9 -54.9 185.9 -43.8Q185.9 -30.8 179.6 -20.6Q173.2 -10.4 162.2 -4.5Q151.2 1.4 136.8 1.4ZM138.7 -23.9Q143 -23.9 146.2 -26.1Q149.3 -28.4 151.1 -32.5Q152.9 -36.6 152.9 -42.2Q152.9 -47.2 149.9 -51Q146.9 -54.9 141.3 -54.9Q137.1 -54.9 133.8 -52.6Q130.6 -50.4 128.8 -46.3Q127 -42.2 127 -36.6Q127 -31 130.1 -27.4Q133.2 -23.9 138.7 -23.9ZM234.3 1.4Q221.3 1.4 211.7 -3.1Q202 -7.6 196.7 -15.8Q191.4 -24 191.4 -35Q191.4 -48 197.7 -58.2Q204 -68.4 215.3 -74.3Q226.5 -80.2 241.1 -80.2Q255.2 -80.2 265.5 -74Q275.9 -67.8 280.1 -57.2L252.4 -44.5Q250.4 -50 247 -52.3Q243.6 -54.6 239.5 -54.6Q235.2 -54.6 231.7 -52.3Q228.2 -50.1 226.3 -46.2Q224.4 -42.3 224.4 -37Q224.4 -31.4 227.5 -27.8Q230.7 -24.2 236.7 -24.2Q241.5 -24.2 245.1 -26.5Q248.7 -28.8 251.4 -34.3L275.2 -20.4Q269.4 -10.1 258.8 -4.3Q248.3 1.4 234.3 1.4ZM311 1.4Q301.5 1.4 294.6 -2.7Q287.6 -6.8 284.6 -14.9Q281.7 -23 284.1 -35.3L292.8 -78.8H325.3L317.4 -39.2Q316.1 -32.7 318 -29.3Q319.8 -25.9 324.7 -25.9Q330.2 -25.9 333.9 -29.6Q337.5 -33.3 339 -40.9L346.6 -78.8H379.2L363.5 0H332.8L337.2 -22L341 -16Q335.4 -6.9 327.2 -2.7Q319.1 1.4 311 1.4ZM410.5 1.4Q400 1.4 390.6 -0.6Q381.2 -2.7 376 -5.8L387.2 -27.9Q393.1 -24.3 400.5 -22.5Q408 -20.7 414.6 -20.7Q420 -20.7 422.1 -21.8Q424.2 -22.9 424.2 -24.5Q424.2 -26.2 421.3 -27Q418.5 -27.8 413.9 -28.4Q409.4 -28.9 404.4 -30.1Q399.3 -31.2 394.8 -33.5Q390.2 -35.7 387.4 -39.7Q384.5 -43.8 384.5 -50.4Q384.5 -60.6 390.5 -67.2Q396.4 -73.7 406.5 -77Q416.6 -80.2 428.8 -80.2Q437.5 -80.2 445.5 -78.7Q453.5 -77.2 459.6 -74.3L448.4 -52.1Q442.2 -55.7 436.1 -56.9Q430 -58 424.9 -58Q419.3 -58 417.2 -56.8Q415 -55.6 415 -54.1Q415 -52.4 417.9 -51.6Q420.8 -50.7 425.2 -50Q429.7 -49.4 434.8 -48.3Q439.9 -47.2 444.4 -45Q448.8 -42.8 451.7 -38.7Q454.6 -34.7 454.6 -28.1Q454.6 -18.3 448.6 -11.7Q442.7 -5 432.6 -1.8Q422.6 1.4 410.5 1.4Z'],
      celebrate:[762.5,'M57.6 2.3Q42 2.3 30.4 -3.4Q18.7 -9.1 12.3 -19.2Q5.9 -29.4 5.9 -42.8Q5.9 -56 10.6 -67.1Q15.3 -78.2 23.8 -86.3Q32.3 -94.3 43.9 -98.7Q55.6 -103.1 69.6 -103.1Q84.1 -103.1 95.3 -97.9Q106.6 -92.7 112 -82.9L87.6 -63.8Q84.4 -69.4 79.3 -72.5Q74.3 -75.6 67.4 -75.6Q61.3 -75.6 56.4 -73.4Q51.4 -71.1 47.8 -67Q44.2 -62.9 42.2 -57.3Q40.2 -51.7 40.2 -44.9Q40.2 -39 42.8 -34.6Q45.4 -30.1 50 -27.6Q54.7 -25.2 60.9 -25.2Q66.8 -25.2 72.5 -27.9Q78.2 -30.7 83.4 -36.9L103.4 -17.7Q94.2 -6.5 82.9 -2.1Q71.6 2.3 57.6 2.3ZM151.2 1.4Q138.2 1.4 128.5 -3Q118.8 -7.5 113.3 -15.7Q107.9 -23.9 107.9 -35Q107.9 -48 113.9 -58.2Q120 -68.4 131 -74.3Q142 -80.2 156.7 -80.2Q169.3 -80.2 178.3 -75.7Q187.2 -71.3 192 -63.5Q196.7 -55.7 196.7 -45.5Q196.7 -41.9 196.2 -38.4Q195.7 -35 195 -31.8H133.8L136.8 -47.5H180L166.5 -43.3Q167.6 -48 166.4 -51.2Q165.2 -54.4 162.3 -56.2Q159.4 -58 155.2 -58Q149.3 -58 145.9 -54.9Q142.4 -51.7 140.9 -46.7Q139.4 -41.6 139.4 -36.1Q139.4 -28.8 143.4 -25.7Q147.3 -22.6 154.9 -22.6Q159.4 -22.6 163.9 -24Q168.3 -25.3 172.1 -28.1L185.6 -8.4Q177.6 -2.9 168.8 -0.7Q160.1 1.4 151.2 1.4ZM197.6 0 218.9 -106.8H251.4L230.1 0ZM291.5 1.4Q278.5 1.4 268.8 -3Q259.1 -7.5 253.6 -15.7Q248.1 -23.9 248.1 -35Q248.1 -48 254.2 -58.2Q260.2 -68.4 271.2 -74.3Q282.2 -80.2 296.9 -80.2Q309.6 -80.2 318.5 -75.7Q327.5 -71.3 332.2 -63.5Q337 -55.7 337 -45.5Q337 -41.9 336.5 -38.4Q336 -35 335.2 -31.8H274L277.1 -47.5H320.3L306.7 -43.3Q307.9 -48 306.6 -51.2Q305.4 -54.4 302.5 -56.2Q299.7 -58 295.5 -58Q289.6 -58 286.1 -54.9Q282.7 -51.7 281.2 -46.7Q279.6 -41.6 279.6 -36.1Q279.6 -28.8 283.6 -25.7Q287.6 -22.6 295.2 -22.6Q299.7 -22.6 304.1 -24Q308.6 -25.3 312.3 -28.1L325.9 -8.4Q317.8 -2.9 309.1 -0.7Q300.4 1.4 291.5 1.4ZM337.8 0 359.1 -106.8H391.7L383.9 -68L376.8 -39.5L372 -15.8L368.8 0ZM394.6 1.4Q386.8 1.4 380.6 -1.2Q374.4 -3.9 370.9 -10.2Q367.3 -16.4 367.3 -27.1Q367.3 -37.2 369.6 -46.7Q372 -56.2 376.6 -63.7Q381.2 -71.3 388.1 -75.7Q395 -80.2 404.1 -80.2Q412 -80.2 419.4 -76Q426.8 -71.7 431.6 -63.6Q436.5 -55.6 436.5 -43.8Q436.5 -34.1 433.2 -25.8Q429.8 -17.6 424 -11.4Q418.2 -5.3 410.6 -1.9Q403.1 1.4 394.6 1.4ZM389.2 -24.2Q393.6 -24.2 396.7 -26.4Q399.9 -28.7 401.7 -32.7Q403.5 -36.7 403.5 -42.2Q403.5 -47.7 400.4 -51.1Q397.3 -54.6 391.8 -54.6Q387.6 -54.6 384.4 -52.3Q381.2 -50.1 379.4 -46.1Q377.6 -42 377.6 -36.6Q377.6 -31.1 380.7 -27.6Q383.8 -24.2 389.2 -24.2ZM438.6 0 454.3 -78.8H485L480.5 -56.4L477.5 -62.8Q482.4 -72.1 491.1 -76.2Q499.8 -80.2 511.1 -80.2L505.3 -51.4Q503.3 -51.7 501.6 -51.8Q500 -52 498.2 -52Q490.2 -52 485.2 -48.4Q480.2 -44.8 478.5 -36.4L471.2 0ZM539.6 1.4Q531.8 1.4 524.3 -2.8Q516.8 -7.1 512 -15.2Q507.2 -23.3 507.2 -35Q507.2 -44.8 510.5 -53Q513.8 -61.2 519.6 -67.3Q525.5 -73.4 533 -76.8Q540.6 -80.2 549.1 -80.2Q558.3 -80.2 565.1 -76.5Q571.8 -72.7 574.8 -63.9Q577.7 -55 575.3 -39.5Q573.3 -26.8 568.4 -17.6Q563.6 -8.4 556.4 -3.5Q549.2 1.4 539.6 1.4ZM551.8 -24.2Q556.1 -24.2 559.3 -26.4Q562.5 -28.7 564.3 -32.7Q566.1 -36.7 566.1 -42.2Q566.1 -47.7 563 -51.1Q559.9 -54.6 554.4 -54.6Q550.2 -54.6 547 -52.3Q543.7 -50.1 541.9 -46.1Q540.1 -42 540.1 -36.6Q540.1 -31.1 543.2 -27.6Q546.3 -24.2 551.8 -24.2ZM559.4 0 561.6 -10.7 566.9 -39.5 571.1 -68 573.3 -78.8H605.8L590.1 0ZM642.1 1.4Q632 1.4 625 -2.3Q617.9 -6 615 -13.3Q612.1 -20.6 614.2 -30.8L627.3 -96.5H659.8L646.7 -31Q646 -26.9 647.6 -25.1Q649.2 -23.2 652.5 -23.2Q654.5 -23.2 656.1 -23.7Q657.8 -24.2 659.7 -25.1L663.4 -3.2Q658.9 -0.7 653.4 0.4Q647.9 1.4 642.1 1.4ZM608.1 -55 612.9 -78.8H672.3L667.6 -55ZM715.4 1.4Q702.4 1.4 692.7 -3Q683 -7.5 677.5 -15.7Q672 -23.9 672 -35Q672 -48 678.1 -58.2Q684.1 -68.4 695.2 -74.3Q706.2 -80.2 720.9 -80.2Q733.5 -80.2 742.5 -75.7Q751.4 -71.3 756.1 -63.5Q760.9 -55.7 760.9 -45.5Q760.9 -41.9 760.4 -38.4Q759.9 -35 759.2 -31.8H698L701 -47.5H744.2L730.7 -43.3Q731.8 -48 730.6 -51.2Q729.4 -54.4 726.5 -56.2Q723.6 -58 719.4 -58Q713.5 -58 710.1 -54.9Q706.6 -51.7 705.1 -46.7Q703.6 -41.6 703.6 -36.1Q703.6 -28.8 707.5 -25.7Q711.5 -22.6 719.1 -22.6Q723.6 -22.6 728.1 -24Q732.5 -25.3 736.3 -28.1L749.8 -8.4Q741.7 -2.9 733 -0.7Q724.3 1.4 715.4 1.4Z']}};
  function paper(w,h,r,xs,ys){
    const arc=(dx,dy)=>'a'+r+' '+r+' 0 0 0 '+dx+' '+dy;let d='M0 0',x=0;
    for(const c of xs){d+='H'+(c-r)+arc(2*r,0);}
    d+='H'+w;for(const c of ys){d+='V'+(c-r)+arc(0,2*r);}
    d+='V'+h;for(const c of [...xs].reverse()){d+='H'+(c+r)+arc(-2*r,0);}
    d+='H0';for(const c of [...ys].reverse()){d+='V'+(c+r)+arc(0,-2*r);}
    return d+'Z';
  }
  const every=(from,to,step)=>Array.from({length:Math.round((to-from)/step)+1},(_,i)=>from+i*step);
  function slogan(intention){
    const word=LETTERS.words[intention],[hw,hd]=LETTERS.higher,name=(word?INT[intention][0]+' ':'')+'Higher';
    const text=(word?word[0]+LETTERS.space:0)+hw,w=120+80*Math.ceil((text+68-120)/80),x=(w-text)/2;
    return '<svg class="tc-higher" viewBox="0 0 '+w+' 200" style="--long:'+w/600+'" role="img" aria-label="'+name+'"><path fill="'+NAVY+'" d="'+paper(w,200,14,every(60,w-60,80),[70,130])+'"/>'
      +'<g fill="#fff" transform="translate('+x.toFixed(1)+' 144.4)">'+(word?'<path d="'+word[1]+'"/>':'')+'<path transform="translate('+(word?word[0]+LETTERS.space:0).toFixed(1)+' 0)" d="'+hd+'"/></g></svg>';
  }

  /* ── LA MUSIQUE : le lecteur officiel, posé au toucher, toujours visible. Pause, reprise et volume passent par les messages que chaque
     lecteur accepte. S'il n'a jamais répondu, la touche l'enlève et le repose : elle dit toujours vrai. ── */
  function player(host,url,{heard=()=>{},turned=()=>{}}={}){
    const m=typeof MUSIQUE==='undefined'?null:MUSIQUE.lire(url);if(!m)return null;
    const yt=m.platform==='YouTube',sc=m.platform==='SoundCloud',home=new URL(m.src).origin;
    let frame=null,answers=false,on=false;
    const turn=v=>{if(on!==v){on=v;turned(v);}};
    const post=v=>{try{frame?.contentWindow?.postMessage(v,home);}catch(_){}};
    const say=(func,...args)=>post(yt?JSON.stringify({event:'command',func,args}):sc?JSON.stringify({method:func,value:args[0]??null}):{command:func});
    function set(){
      answers=false;frame=el('iframe');frame.title=m.platform;frame.allow='autoplay; encrypted-media; picture-in-picture';frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src=m.src+(yt?'&enablejsapi=1&origin='+encodeURIComponent(location.origin):sc?'&show_comments=false&show_reposts=false&hide_related=true':'');
      frame.addEventListener('load',()=>{if(yt)post(JSON.stringify({event:'listening',id:1}));else if(!sc)say('play');});
      host.dataset.platform=m.platform;host.replaceChildren(frame);turn(true);
    }
    const unset=()=>{host.replaceChildren();delete host.dataset.platform;frame=null;turn(false);};
    function message(e){
      if(!frame||e.source!==frame.contentWindow||e.origin!==home)return;
      let d=e.data;if(typeof d==='string')try{d=JSON.parse(d);}catch(_){return;}
      if(!d||typeof d!=='object')return;
      answers=true;
      if(yt){const s=d.info?.playerState??(d.event==='onStateChange'?d.info:null);if(s===1||s===3)turn(true);else if(s===2||s===0||s===5||s===-1)turn(false);
        const v=d.info?.videoData;if(v?.title)heard({title:String(v.title),artist:String(v.author||'')});}
      else if(sc){
        if(d.method==='ready'){for(const value of ['play','pause'])post(JSON.stringify({method:'addEventListener',value}));say('getCurrentSound');}
        else if(d.method==='play')turn(true);else if(d.method==='pause')turn(false);
        else if(d.method==='getCurrentSound'&&d.value?.title)heard({title:String(d.value.title),artist:String(d.value.user?.username||'')});
      }else if(d.type==='ready')say('play');
      else if(d.type==='playback_update'&&typeof d.payload?.isPaused==='boolean')turn(!d.payload.isPaused);
    }
    addEventListener('message',message);set();
    return {
      platform:m.platform,playing:()=>on,
      toggle(){if(!frame)return set();if(!answers)return unset();const v=!on;say(yt?v?'playVideo':'pauseVideo':sc?v?'play':'pause':v?'resume':'pause');turn(v);},
      /* Une voix parle : la musique passe derrière elle. Là où le volume ne se règle pas, elle attend. */
      behind(quiet){if(!frame)return;if(yt||sc)say('setVolume',quiet?16:100);else if(on||!quiet)say(quiet?'pause':'resume');},
      stop(){removeEventListener('message',message);unset();}
    };
  }

  /* ── LES MOTS : une phrase par ligne. ── */
  const lines=text=>String(text||'').split(/\n+/).flatMap(p=>p.match(/[^.!?…]+(?:[.!?…]+["”’)]*\s*|$)/g)||[p]).map(s=>s.trim()).filter(Boolean);

  /* ── LE LECTEUR ── `from` : ce qu'on a touché, ou une fonction qui le retrouve quand la grille s'est redessinée. ── */
  let now=null;
  function open(record,from=null,{onclose,at:first_=''}={}){
    if(now)return now;
    let r=record;const int=INT[r.intention]||null,[boxName,boxColour]=BOX[r.view]||BOX.vision,media=(r.media||[]).filter(m=>m&&m.src),first=media.find(m=>m.type!=='video');
    const d=el('dialog','tc');d.setAttribute('aria-label',r.name+', TOTEHM Card');d.dataset.kind=r.kind;
    d.style.setProperty('--int',int?int[1]:boxColour);d.style.setProperty('--box',boxColour);
    const rail=el('div','tc-rail'),bars=el('nav','tc-bars'),foot=el('div','tc-foot'),stage=el('div','tc-player');foot.dataset.hoverArt='';
    rail.tabIndex=0;rail.setAttribute('role','group');rail.setAttribute('aria-label','Slide to read');bars.setAttribute('aria-label','Slides');
    const slides=[],gone=[];
    const add=(kind,colour,label)=>{const s=el('section','tc-s tc-'+kind);s.setAttribute('aria-label',label);s.style.setProperty('--fond',colour);const inn=el('div','tc-in');s.append(inn);rail.append(s);slides.push({kind,colour,label,s,inn});return inn;};
    /* Une image privée arrive quand elle est signée ; si elle manque, la place reste nue et se dit. */
    const picture=(m,cls)=>{
      const img=new Image();img.className=cls;img.alt=m.alt||'';img.decoding='async';img.draggable=false;img.referrerPolicy='no-referrer';if(m.zoom)img.style.setProperty('--z',m.zoom);
      img.onerror=()=>{img.replaceWith(el('span','tc-miss','Image unavailable'));};
      Promise.resolve(typeof m.src==='function'?m.src():m.src).then(src=>{if(!src)throw 0;img.src=src;}).catch(()=>img.onerror?.());
      return img;
    };

    /* 1 · L'INTENTION */
    const front=add('int',int?int[1]:boxColour,int?int[0]+' Higher':r.name);let object=null;
    if(first){
      object=el('button','tc-obj'+(first.cut?' is-cut':''));object.type='button';object.setAttribute('aria-label','See '+r.name+' in its own colours');object.setAttribute('aria-pressed','false');
      const whole=()=>{const i=object.lastElementChild,k=i?.naturalWidth/(i?.naturalHeight||1)/(innerWidth/innerHeight);if(k)object.classList.toggle('is-whole',!first.cut&&(k<.62||k>2.6));};
      object.append(picture(first,'tc-duo'),picture({...first,alt:''},'tc-true'));object.addEventListener('load',whole,true);addEventListener('resize',whole);gone.push(()=>removeEventListener('resize',whole));front.append(object);
      object.onclick=()=>reveal(object.getAttribute('aria-pressed')!=='true');
    }
    const label=el('div','tc-slogan');label.innerHTML=slogan(int?r.intention:'');front.append(label);

    /* 2 · LA BOX */
    const box=add('box',boxColour,boxName);let speech=null;
    box.append(el('h2','tc-h',boxName));
    const said=lines(r.words);
    if(r.voice)speech=voice(box,r.voice);
    else{
      const words=el('div','tc-words'),long=String(r.words||'').length;words.dataset.size=long<90?'l':long<260?'m':'s';words.dir='auto';words.tabIndex=0;let t=0;
      for(const line of said){
        const p=el('p','tc-l');
        for(const w of line.split(/\s+/)){const s=el('span','',w);s.style.setProperty('--t',t+'ms');s.dataset.t=t;p.append(s,' ');t+=290+(/[.!?…]["”’)]*$/.test(w)?520:/[,;:—–]$/.test(w)?210:0);}
        words.append(p);
      }
      words.dataset.end=t+500;box.append(words);
    }

    /* 3 · L'OBJET, ET CE QU'IL A VÉCU */
    for(const m of media){
      const inn=add('med','#000',m.alt||(m.type==='video'?'Video':'Photo'));
      if(m.type==='video'){
        const v=el('video','tc-film');v.playsInline=true;v.muted=true;v.loop=true;v.preload='metadata';v.setAttribute('aria-label',m.alt||'Video');
        Promise.resolve(typeof m.src==='function'?m.src():m.src).then(src=>{if(!src)throw 0;v.src=src;if(slides[at]?.inn===inn)v.play().catch(()=>{});}).catch(()=>v.replaceWith(el('span','tc-miss','Video unavailable')));
        const sound=key('tc-son','Turn the sound on',MUTE);sound.onclick=()=>{v.muted=!v.muted;relabel(sound,v.muted?'Turn the sound on':'Turn the sound off',v.muted?MUTE:LOUD);tune?.behind(!v.muted);if(v.paused)v.play().catch(()=>{});};
        inn.append(v,sound);
      }else inn.append(picture(m,'tc-photo'+(m.cut?' is-cut':'')));
      if(m.text)inn.append(el('p','tc-said',m.text));
    }

    /* 4 · QUI RACONTE, CE QUE C'EST. `panel` : le dossier d'une demande ; `tools` : ce que son membre peut en faire. */
    const id=add('id',NAVY,'Who and what');
    function who(){
      id.replaceChildren(el('h2','tc-name',r.name));
      if(r.title&&r.title!==r.name)id.append(el('p','tc-title',r.title));
      if(r.panel)id.append(r.panel);
      if(r.owner){
        const line=el(r.ownerUrl?'a':'p','tc-who');if(r.ownerUrl){line.href=r.ownerUrl;line.rel='noopener';}
        const words=el('span');words.append(el('small','',boxName.replace('My ','')+' by'),el('b','',r.owner));
        line.innerHTML='<svg class="tc-t" viewBox="0 0 224.88 224.08" aria-hidden="true"><path fill="#fff" d="'+paper(224.88,224.08,13.86,[56.42,112.44,168.46],[56.02,112.04,168.06])+'"/><path fill="'+NAVY+'" d="'+T+'" transform="translate(0 30.6)"/></svg>';
        line.append(words);if(r.ownerUrl)line.insertAdjacentHTML('beforeend',icon('<path d="M6 3l5 5-5 5"/>'));id.append(line);
      }
      const facts=el('dl','tc-facts');
      for(const [k,v] of r.facts||[]){if(!v)continue;const row=el('div');row.append(el('dt','',k),el('dd','',v));facts.append(row);}
      if(facts.childElementCount)id.append(facts);
      if(r.certified){
        const seal=el('div','tc-seal');seal.innerHTML='<svg viewBox="0 0 224.88 224.08" aria-hidden="true"><path d="'+paper(224.88,224.08,13.86,[56.42,112.44,168.46],[56.02,112.04,168.06])+'"/><path class="m" d="M66 114L99 146L160 80"/></svg>';
        const words=el('p');words.append(el('b','','TOTEHM Certification'),el('span','',r.certified.text));if(r.certified.seal)words.append(el('span','','Seal '+r.certified.seal));seal.append(words);id.append(seal);
      }
      const acts=el('div','tc-acts');
      for(const a of r.actions||[]){const b=el(a.href?'a':'button',a.main?'cta':'quiet',a.label);if(a.href)b.href=a.href;else b.type='button';if(a.act)b.onclick=e=>a.act({event:e,close,button:b});acts.append(b);}
      if(acts.childElementCount)id.append(acts);
      if(r.tools)id.append(r.tools);
      if(r.note)id.append(el('p','tc-note',r.note));
    }
    who();
    /* Une Card certifiée sous les yeux de son membre : le sceau se pose, une fois. */
    function update(next){
      const fresh=next.certified&&!r.certified;r=next;who();if(!fresh)return;
      const seal=id.querySelector('.tc-seal');seal.classList.add('is-new');seal.tabIndex=-1;seal.focus({preventScroll:true});seal.scrollIntoView({block:'center',behavior:calm.matches?'auto':'smooth'});
    }

    /* LE BAS DE LA CARTE, le même sur toutes les pages : la musique, son titre, son artiste, puis son lecteur. */
    let tune=null;const track=r.music&&typeof MUSIQUE!=='undefined'&&MUSIQUE.lire(r.music.url)?r.music:null;
    if(track){
      const play=key('tc-play','Play the music',PLAY),line=el('p','tc-track'),title=el('b'),artist=el('span');line.append(title,artist);
      const tell=t=>{title.textContent=t.title||track.title||(int?int[0]+' has its music':'Its music');artist.textContent=t.artist||track.artist||'';};
      tell({});foot.append(play,line,stage);
      play.onclick=()=>{
        if(tune)tune.toggle();
        else tune=player(stage,track.url,{heard:t=>{if(!track.title)tell(t);},turned:on=>relabel(play,on?'Pause the music':'Play the music',on?PAUSE:PLAY)});
        d.classList.toggle('has-player',!!stage.firstChild);const b=play.getBoundingClientRect();if(!shown)reveal(true,[b.left+b.width/2,b.top+b.height/2]);
      };
    }else{d.classList.add('no-music');if(r.example)foot.append(el('p','tc-example','Example'));}
    const off=key('k2-x tc-x','Close TOTEHM Card',CROSS);

    /* LES VRAIES COULEURS s'ouvrent en cercle, depuis la touche ou depuis l'objet. */
    let shown=false;
    function reveal(on,from){
      if(!object||on===shown)return;shown=on;object.setAttribute('aria-pressed',String(on));
      const box_=object.getBoundingClientRect(),x=from?from[0]-box_.left:box_.width/2,y=from?from[1]-box_.top:box_.height/2;
      object.style.setProperty('--x',x+'px');object.style.setProperty('--y',y+'px');object.style.setProperty('--r',Math.hypot(Math.max(x,box_.width-x),Math.max(y,box_.height-y))+'px');
      object.classList.toggle('is-true',on);
    }

    /* LES MOTS SE DÉROULENT, un par un, au pas d'une lecture à voix basse. Toucher une phrase y va ; faire défiler rend la main. */
    let telling=0,told=false;
    function unroll(p=null){
      const host=box.querySelector('.tc-words'),all=[...host?.querySelectorAll('span')||[]];clearInterval(telling);if(!host)return;told=true;
      if(calm.matches||all.length<2)return;
      const since=performance.now()-(p?Number(p.firstElementChild.dataset.t):0);let seen=null;
      host.classList.remove('is-telling');void host.offsetWidth;host.style.setProperty('--since',(since-performance.now())+'ms');host.classList.add('is-telling');
      telling=setInterval(()=>{
        const t=performance.now()-since,word=all.findLast(w=>Number(w.dataset.t)<=t);
        if(t>Number(host.dataset.end)){clearInterval(telling);host.classList.remove('is-telling');return;}
        const y=word?word.offsetTop:0;if(y===seen)return;seen=y;
        host.scrollTo({top:y-host.clientHeight*.4,behavior:'smooth'});
      },120);
    }
    box.addEventListener('click',e=>{const p=e.target.closest('.tc-l');if(p&&told)unroll(p);});
    for(const kind of ['wheel','touchmove'])box.addEventListener(kind,e=>{
      const host=e.target.closest('.tc-words.is-telling');if(!host||kind==='wheel'&&Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
      if(host.scrollHeight>host.clientHeight+2){clearInterval(telling);host.classList.remove('is-telling');}
    },{passive:true});

    /* LA VOIX : tout le papier la prend. Les trous s'ouvrent en rond autour de la touche, au volume de la voix. */
    function voice(host,v){
      const field=el('canvas','tc-field'),say_=key('tc-say','Play '+boxName,PLAY),left=el('p','tc-time',v.seconds?time(v.seconds):''),sound=new Audio();
      field.setAttribute('aria-hidden','true');host.append(field,say_,left);sound.preload='none';
      const past=new Float32Array(90);let ctx=null,ear=null,buf=null,run=0,ready=null,w=0,h=0;
      const size=()=>{const k=Math.min(devicePixelRatio||1,2),b=field.getBoundingClientRect();w=b.width;h=b.height;field.width=w*k;field.height=h*k;field.getContext('2d').setTransform(k,0,0,k,0,0);draw();};
      function draw(){
        const c=field.getContext('2d'),gap=Math.max(30,Math.min(w,h)/10.5),cx=w/2,cy=h/2,nx=Math.ceil(w/gap/2),ny=Math.ceil(h/gap/2);c.clearRect(0,0,w,h);c.fillStyle='#000';
        for(let i=-nx;i<=nx;i++)for(let j=-ny;j<=ny;j++){
          const far=Math.hypot(i,j);if(far<1.7||j*gap>38&&j*gap<88&&Math.abs(i*gap)<44)continue;
          const v=past[Math.min(past.length-1,Math.round(far*2.6))],r=gap*(.055+.4*v);
          c.beginPath();c.arc(cx+i*gap,cy+j*gap,r,0,7);c.fill();
        }
      }
      function tick(){
        run=requestAnimationFrame(tick);let level=0;
        if(ear){ear.getByteTimeDomainData(buf);for(const s of buf)level+=(s-128)**2;level=Math.min(1,Math.sqrt(level/buf.length)/26);}
        past.copyWithin(1,0);past[0]=past[0]*.55+level*.45;draw();
        if(sound.duration)left.textContent=time(Math.max(0,sound.duration-sound.currentTime));
      }
      const rest=()=>{cancelAnimationFrame(run);run=0;past.fill(0);draw();relabel(say_,'Play '+boxName,PLAY);tune?.behind(false);};
      sound.onended=()=>{rest();left.textContent=time(v.seconds||sound.duration||0);};sound.onpause=()=>{if(!sound.ended)rest();};
      say_.onclick=async()=>{
        if(!sound.paused)return sound.pause();
        /* Le contexte audio s'ouvre dans le geste ; la voix arrive ensuite, en mémoire, pour que son niveau se lise. */
        if(!ctx&&!calm.matches){const A=window.AudioContext||window.webkitAudioContext;if(A){ctx=new A();ctx.resume?.();}}
        ready??=Promise.resolve(typeof v.src==='function'?v.src():v.src).then(src=>fetch(src)).then(x=>{if(!x.ok)throw 0;return x.blob();}).then(b=>{sound.src=URL.createObjectURL(b);
          if(ctx){try{ear=ctx.createAnalyser();ear.fftSize=512;buf=new Uint8Array(ear.fftSize);const s=ctx.createMediaElementSource(sound);s.connect(ear);ear.connect(ctx.destination);}catch(_){ear=null;}}});
        say_.disabled=true;
        try{await ready;await ctx?.resume?.();await sound.play();relabel(say_,'Pause '+boxName,PAUSE);tune?.behind(true);if(!calm.matches)tick();}
        catch(_){ready=null;left.textContent='This voice is unavailable.';}
        say_.disabled=false;
      };
      return {size,stop(){sound.pause();cancelAnimationFrame(run);ctx?.close?.();if(sound.src)URL.revokeObjectURL(sound.src);},hush(){if(!sound.paused)sound.pause();}};
    }

    slides.forEach((x,i)=>{
      const b=el('button');b.type='button';b.setAttribute('aria-label',x.label);b.onclick=()=>go(i);bars.append(b);
    });
    let at=0,width=1,due=0;
    const go=(i,behavior=calm.matches?'auto':'smooth')=>{still();rail.scrollTo({left:Math.max(0,Math.min(slides.length-1,i))*width,behavior});};
    /* Une fois, la page d'après se laisse voir, puis revient : la carte se glisse. Le premier geste l'arrête, ou l'en dispense. */
    let used=false,peeking=0;
    const still=()=>{used=true;if(peeking){cancelAnimationFrame(peeking);peeking=0;rail.style.scrollSnapType='';}};
    for(const k of ['pointerdown','touchstart','wheel','keydown'])d.addEventListener(k,still,{capture:true,passive:true});
    function peek(){
      if(calm.matches||leaving||used||at)return;
      const since=performance.now()+380,far=Math.min(54,width*.12);
      const step=t=>{const p=Math.max(0,Math.min(1,(t-since)/1150)),e=p<.5?2*p*p:1-2*(1-p)*(1-p);rail.scrollLeft=far*Math.sin(Math.PI*e);if(p<1)peeking=requestAnimationFrame(step);else still();};
      rail.style.scrollSnapType='none';peeking=requestAnimationFrame(step);
    }
    function arrive(i){
      const old=slides[at],to=slides[i];at=i;
      d.dataset.slide=to.kind;[...bars.children].forEach((b,j)=>{b.classList.toggle('is-seen',j<=i);if(j===i)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
      slides.forEach((x,j)=>{x.s.inert=j!==i;});
      if(old!==to){old.inn.querySelector('video')?.pause();speech?.hush();}
      to.inn.querySelector('video')?.play().catch(()=>{});
      if(to.kind==='box'&&!r.voice&&!told)unroll();
      if(to.kind==='box'&&speech)speech.size();
    }
    function slide(){
      due=0;const p=rail.scrollLeft/width,i=Math.round(p);
      if(!calm.matches)slides.forEach((x,j)=>x.inn.style.setProperty('--p',Math.max(-1,Math.min(1,j-p)).toFixed(4)));
      if(i!==at)arrive(i);
    }
    rail.addEventListener('scroll',()=>{due||=requestAnimationFrame(slide);},{passive:true});
    /* Un sixième de page glissé suffit à la tourner, même lentement. */
    let held=0;
    rail.addEventListener('touchstart',()=>{held=at;},{passive:true});
    rail.addEventListener('touchend',()=>{const p=rail.scrollLeft/width-held;if(Math.abs(p)>.16)requestAnimationFrame(()=>go(held+Math.sign(p)));},{passive:true});
    const measure=()=>{width=rail.clientWidth||1;rail.scrollLeft=at*width;speech?.size();};
    addEventListener('resize',measure);
    /* La molette et les flèches tournent une page à la fois ; un texte plus long que l'écran garde sa molette. */
    let wait=0;
    d.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey)return;
      const side=Math.abs(e.deltaX)>Math.abs(e.deltaY),y=side?e.deltaX:e.deltaY,host=e.target.closest?.('.tc-words,.tc-id .tc-in');
      if(!side&&host&&host.scrollHeight>host.clientHeight+2)return;
      e.preventDefault();const t=performance.now();
      if(t>wait&&Math.abs(y)>3){go(at+Math.sign(y));wait=t+620;}
    },{passive:false});
    d.addEventListener('keydown',e=>{
      if(e.target.closest('input,textarea'))return;
      const to={ArrowRight:at+1,PageDown:at+1,ArrowLeft:at-1,PageUp:at-1,Home:0,End:slides.length-1}[e.key];
      if(to!==undefined){e.preventDefault();go(to);}
    });
    /* À la souris, la moitié droite avance, la gauche revient ; au doigt, on glisse. Un dossier et des outils se touchent, eux. */
    rail.addEventListener('click',e=>{
      if(e.pointerType==='touch'||e.target.closest('a,button,video,summary,details,.tc-l')||r.panel?.contains(e.target)||r.tools?.contains(e.target))return;
      if(matchMedia('(hover:hover) and (pointer:fine)').matches)go(at+(e.clientX>innerWidth/2?1:-1));
    });

    /* OUVRIR, FERMER : la carte sort de ce qu'on a touché, et y rentre. */
    const place=()=>{const o=typeof from==='function'?from():from,b=o?.isConnected?o.getBoundingClientRect():null;return b&&b.width>2&&b.bottom>0&&b.top<innerHeight?`inset(${Math.max(0,b.top)}px ${Math.max(0,innerWidth-b.right)}px ${Math.max(0,innerHeight-b.bottom)}px ${Math.max(0,b.left)}px)`:'';};
    const grow=back=>{const clip=place();if(calm.matches)return Promise.resolve();
      return d.animate(clip?[{clipPath:clip},{clipPath:'inset(0px 0px 0px 0px)'}]:[{opacity:0},{opacity:1}],{duration:clip?back?420:640:240,easing:'cubic-bezier(.36,.03,.13,1)',direction:back?'reverse':'normal',fill:'both'}).finished.catch(()=>{});};
    let leaving=null;
    function close(){
      return leaving??=(async()=>{
        still();clearInterval(telling);speech?.stop();tune?.stop();tune=null;for(const v of d.querySelectorAll('video'))v.pause();
        d.classList.add('is-leaving');await grow(true);
        removeEventListener('resize',measure);for(const f of gone)f();now=null;d.close();d.remove();onclose?.();
      })();
    }
    off.onclick=close;d.oncancel=e=>{e.preventDefault();close();};
    d.append(rail,bars,off,foot);document.body.append(d);
    d.showModal();at=Math.max(0,slides.findIndex(x=>x.kind===first_));measure();arrive(at);slide();rail.focus({preventScroll:true});
    grow(false).then(()=>{for(const a of d.getAnimations())a.cancel();peek();});
    now={record,close,go,update,state:()=>({name:r.name,slide:slides[at].kind,at,slides:slides.map(x=>x.kind),true:shown,music:tune?tune.platform:null,playing:!!tune?.playing(),leaving:!!leaving})};
    return now;
  }

  /* ── LA CARTE EN PETIT, pour les grilles : le papier perforé, l'intention pour fond, l'objet dans sa fenêtre, les premiers mots de la box. ── */
  let faces=0;
  function face(r,{state='',label='',due=false}={}){
    const int=INT[r.intention],[boxName,boxColour]=BOX[r.view]||BOX.vision,first=(r.media||[]).find(m=>m.type!=='video'&&m.src);
    const track=r.music?.title&&!state?r.music.title:'';
    const b=el('button','tcf'+(state?' is-made':'')+(due?' is-due':''));b.type='button';b.dataset.kind=r.kind;b.dataset.hoverArt='';b.style.setProperty('--int',int?int[1]:boxColour);b.style.setProperty('--box',boxColour);b.style.setProperty('--n',faces++%7);
    b.setAttribute('aria-label',label||[r.name,'TOTEHM Card',KINDS[r.kind],state,track&&'with '+track].filter(Boolean).join(', '));
    const top=el('span','tcf-top'),art=el('span','tcf-art'),low=el('span','tcf-box'),end=el('span','tcf-end');
    top.append(el('b','',r.name||KINDS[r.kind]),el('i','',int?int[0]:''));
    if(first){const img=new Image();img.alt='';img.decoding='async';img.loading='lazy';img.draggable=false;if(first.cut)img.className='is-cut';img.onerror=()=>img.remove();
      Promise.resolve(typeof first.src==='function'?first.src():first.src).then(src=>{if(src)img.src=src;else img.remove();}).catch(()=>img.remove());art.append(img);}
    else if(r.drawing)art.innerHTML=r.drawing;
    low.append(el('b','',boxName),el('em','',r.voice?'Voice, '+time(r.voice.seconds||0):lines(r.words).slice(0,3).join(' ')));
    end.append(el('span','',KINDS[r.kind]||''),el('span',track?'tcf-air':'',state||track||r.year||''));
    b.append(top,art,low,end);
    if(r.certified)b.insertAdjacentHTML('beforeend','<svg class="tcf-seal" viewBox="0 0 224.88 224.08" aria-hidden="true"><path fill="'+NAVY+'" d="'+paper(224.88,224.08,13.86,[56.42,112.44,168.46],[56.02,112.04,168.06])+'"/><path fill="#fff" d="'+T+'" transform="translate(0 30.6)"/></svg>');
    return lit(b);
  }
  /* La lumière suit le doigt : un reflet blanc, jamais un arc-en-ciel. */
  function lit(b){
    b.addEventListener('pointermove',e=>{const q=b.getBoundingClientRect(),x=(e.clientX-q.left)/q.width,y=(e.clientY-q.top)/q.height;b.style.setProperty('--mx',(x*100).toFixed(1)+'%');b.style.setProperty('--my',(y*100).toFixed(1)+'%');
      if(!calm.matches){b.style.setProperty('--ry',((x-.5)*10).toFixed(2)+'deg');b.style.setProperty('--rx',((.5-y)*8).toFixed(2)+'deg');}});
    for(const out of ['pointerleave','pointercancel','pointerup'])b.addEventListener(out,()=>{for(const p of ['--mx','--my','--rx','--ry'])b.style.removeProperty(p);});
    return b;
  }
  /* LA PLACE D'UNE CARTE À VENIR : le même papier, noir, et un « + ». */
  function empty(label,word=''){
    const b=el('button','tcf is-made is-empty'),art=el('span','tcf-art');b.type='button';b.dataset.hoverArt='';b.setAttribute('aria-label',label);
    art.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 8v32M8 24h32"/></svg>';b.append(art);if(word)b.append(el('span','tcf-end',word));
    return lit(b);
  }

  /* ── D'OÙ VIENT UNE CARTE : les deux exemples du Discover, une Card enregistrée, une pièce totehmisée et publiée. Une seule forme.
     `sign(bucket, chemin)` rend l'adresse d'un fichier privé ; une photo qui manque se dit, elle n'arrête jamais la carte. ── */
  const text=v=>typeof v==='string'?v.trim():'',home=name=>name?'https://www.totehm.com/@'+encodeURIComponent(name):'';
  const date=v=>{const d=new Date(text(v));return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});};
  const example=(name,kind,intention,view,title,words,facts,shots,note)=>({name,kind,intention,view,title,words,facts,note,example:true,owner:'wah',ownerUrl:home('wah'),
    media:shots.map(([file,alt,cut,zoom])=>({type:'image',src:'/assets/story/'+file+'.webp',alt,cut:!!cut,zoom}))});
  const examples={
    road:example('0.road','artwork','love','vision','On the Road',
      'I dream of walking through Paris at dusk, hand in hand with the love of my life. The rain has stopped. A courtyard door swings open and for a moment I can’t tell where the scent of jasmine ends and your perfume begins. You pull me into the doorway. I feel you smile against my lips.',
      [['Artist','Emmanuelle Levesque'],['Technique','Oil on canvas'],['Signature','Laser-engraved brass']],
      /* Plein écran, l'œuvre se cadre sur sa peinture : son passe-partout ne fait pas de bande. */
      [['art-cut','On the Road, oil on canvas',false,1.28],['art-plaque','Its brass plaque, engraved 0.road']],
      'An original artwork starts at €1,500, with the TOTEHM Paper at €500. No commission or artist partnership is implied.'),
    timekiller:example('0.timekiller','luxury','focus','story','Hermès, Sac à dépêches 21',
      'No more social media. One short video turns into an hour I’ll never get back. I can’t remember a single clip. I can still hear myself saying “just a second” to someone I love. Put the phone down. Be there.',
      [['Artist','Anastasia Vandycheva'],['Technique','Acrylic on Epsom calfskin'],['Signature','Laser-engraved terracotta leather']],
      [['bag-cut','The painted Sac à dépêches 21',true],['bag-plaque','Its leather label, engraved 0.timekiller']],
      'Painting your own piece starts at €500, with the TOTEHM Paper at €500. Artist participation unconfirmed. No affiliation with Hermès.')
  };
  /* Une Card enregistrée : `totehm_card` et `totehm_card_mine`. */
  const FACTS={maker:'Made by',model:'Model',year:'Year',material:'Material',size:'Size',number:'Serial number',place:'Where it has been',day:'The day',people:'With'};
  /* Une Story dit d'où vient l'objet, une Vision où il va. */
  const factsOf=(f,view)=>Object.entries(FACTS).map(([k,label])=>[k==='place'&&view==='vision'?'Where it goes':label,text(f?.[k])]);
  function of(c,sign){
    if(!c||!text(c.name)||!BOX[c.view]||!INT[c.intention])return null;
    const file=path=>()=>sign('totehm-cards',path),f=c.facts||{},owner=text(c.owner),sure=c.certified,at=date(sure?.at),later=date(sure?.sealed_at),title=text(c.title);
    return {name:c.name,kind:KINDS[c.kind]?c.kind:'object',title,intention:c.intention,view:c.view,words:text(c.words),owner,ownerUrl:home(owner),year:text(f.year),card:c,
      voice:text(c.voice?.path)?{src:file(c.voice.path),seconds:Number(c.voice.seconds)||0}:null,music:c.music||null,
      media:(Array.isArray(c.media)?c.media:[]).filter(m=>text(m?.path)).map(m=>({type:m.type==='video'?'video':'image',src:file(m.path),alt:text(m.text)||title,text:text(m.text)})),
      facts:factsOf(f,c.view),
      certified:sure&&at?{text:'Certified by its owner on '+at+', with Paper '+sure.paper_no+' of 777.'+(later&&later!==at?' Last changed on '+later+'.':''),seal:text(sure.seal).slice(0,12).replace(/(.{4})(?=.)/g,'$1 ')}:null};
  }
  /* Une pièce totehmisée : la réponse de `totehmization_decode`. Seul ce qui est publié se montre. */
  const LINKED={repulsion:'Learned from',habit:'Actions',objective:'Objectives',story:'Story',vision:'Vision'};
  function made(d,sign){
    const id=text(d?.public_id),view={stories:'story',visions:'vision',habits:'habit',objectives:'objective',repulsions:'repulsion'}[d?.view],published=date(d?.published_at);
    if(d?.found!==true||d.manual!==true||d.public!==true||d.level!=='public'||d.stage!=='shipped'||!['artwork','luxury'].includes(d.line)||!id||!view||!text(d.name)||!text(d.text)||!published)return null;
    const whole=path=>path.startsWith(id+'/')&&path.split('/').every(s=>s&&s!=='.'&&s!=='..'&&!/[\\\x00-\x1f]/.test(s)),owner=text(d.owner),title=text(d.title);
    return {name:d.name,kind:d.line,title,intention:(Array.isArray(d.is)?d.is:[]).find(i=>INT[i])||'',view,words:d.text,owner,ownerUrl:home(owner),
      media:['original','final','front','back','illustration','detail','patch'].map(slot=>text(d.exhibits?.[slot])).filter(whole).map(path=>({type:'image',src:()=>sign('creation-gallery',path),alt:title||d.name})),
      facts:[['Artist',text(d.artist)],['Technique',text(d.technique)],['Made on',text(d.garment)],['Size',text(d.dimensions)],['Finished',date(d.created_at)||text(d.created_at)],
        ...Object.entries(LINKED).map(([k,label])=>[label,(Array.isArray(d.matter?.[k])?d.matter[k]:[]).map(m=>text(m?.text)).filter(Boolean).join('\n')])],
      certified:{text:'Made here from this '+BOX[view][0].replace('My ','')+', published on '+published+'.'}};
  }

  return {open,face,empty,examples,of,made,factsOf,slogan,lines,paper,INT,BOX,KINDS,update:next=>now?.update(next),close:()=>now?.close(),state:()=>now?.state()||null};
})();
globalThis.TCARD=TCARD;
