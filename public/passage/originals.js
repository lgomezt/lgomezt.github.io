// The original photos also serve as substitutes when individual plates are absent.
function originalLayer(img, plate){
 const use=(name,style)=>{
  img.src='media/'+name+'.webp'
  Object.assign(img.style,style)
 }
 switch(plate){
 case 'stall':use('market',{objectPosition:'center 0%',filter:'brightness(.64)',transform:'scale(3.25)',transformOrigin:'50% 0'});break
 case 'canopy':use('falls',{maskImage:'radial-gradient(ellipse 64% 94% at 50% 75%,transparent 70%,black 99%)',objectFit:'cover'});break
 case 'ocean':use('tail',{objectPosition:'50% 0%',objectFit:'fill',height:'168%'});break
 case 'breach':
  use('whale',{objectFit:'fill',clipPath:'polygon(14% 73%,18% 66%,22% 57%,25% 46%,30% 40%,36% 36%,49% 34%,55% 37%,58% 43%,52% 53%,45% 61%,45% 71%,54% 76%,71% 84%,82% 90%,10% 90%,16% 83%,23% 79%,24% 72%,16% 75%)'})
  img.parentElement.classList.add('original-whale')
  break
 case 'swell':use('tail',{objectFit:'fill',height:'280%',transform:'translateY(-63%)',maskImage:'linear-gradient(transparent 85%,black 87%)'});break
 }
}
