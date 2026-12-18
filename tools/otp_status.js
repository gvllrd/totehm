/* Affichage seul : aucun envoi, aucune relance. La réponse remplace le nœud
   et les minuteries d'un essai précédent ne peuvent plus modifier la note. */
function afficherAttenteCode(note){
  const texte=document.createTextNode('Sending code…');
  note.replaceChildren(texte);
  setTimeout(()=>{
    if(texte.parentNode===note) texte.data='Waiting for the server. Please don’t resend.';
  },6000);
  setTimeout(()=>{
    if(texte.parentNode===note) texte.data='Still no confirmation. Check your inbox before retrying.';
  },20000);
}
