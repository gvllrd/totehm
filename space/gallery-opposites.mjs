export const OPPOSITE_FRAME=Object.freeze({height:3.36,ratio:200/356,border:.05,color:0x14141c});

// Keep the same artwork order in the gallery and the standalone catalogue.
export const OPPOSITES = [
 {id:'totehm',title:'TOTEHM vs Tommy Hilfiger',image:'/assets/totehmvstommy.png',action:'TotehmPaper',href:'/get_higher?paper=1'},
 {id:'higher',title:'HIGHER vs Supreme',image:'/assets/highervssupreme.png',action:'HIGHER Streetwear',href:'https://www.higher.boutique/?mode=totehmize'},
 {id:'get-higher',title:'GET HIGHER vs Just Do It',image:'/assets/getHighervsJustdoit.png',action:'Get Higher',href:'/get_higher'},
 {id:'world',title:'MAKE THE WORLD HIGHER AGAIN vs Make America Great Again',image:'/assets/makeworldHigher.png',action:'TOTEHM',href:'https://www.totehm.com/totehm'},
 {id:'figher',title:'FIGHER CLUB vs Fight Club',image:'/assets/figherclub.png',action:'Figher Club',href:'https://www.figher.club/'},
 {id:'ehm',title:'EHM vs H&M',image:'/assets/ehmvshm.png',action:'Decode a Totehm Cloth',href:'https://www.higher.boutique/?decode'}
];
export const oppositeById=id=>OPPOSITES.find(work=>work.id===id);
