const glyphs={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,15],
 H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[31,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],
 L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,21,19,17,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],
 T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],
 X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31]
};
function letters(word,title=false,color='#fff5d6',space=2){
 let x=1,d='';
 for(let t of word.toUpperCase()){
   let g=glyphs[t];if(!g){x+=4;continue}
   g.forEach((line,i)=>{for(let j=0;j<5;j++)if(line&(16>>j))d+='M'+(x+j)+' '+(i+1)+'h1v1h-1Z'});
   x+=5+space;
 }
 let w=x-space+1,layer=(dy,stroke,b)=>'<path d="'+d+'" transform="translate(0 '+dy+')" stroke="'+stroke+'" stroke-width="'+b+'"/>';
 return '<svg aria-hidden="true" viewBox="0 0 '+w+' 11" preserveAspectRatio="none" shape-rendering="crispEdges" fill="none" xmlns="http://www.w3.org/2000/svg">'+
 (title?'<defs><linearGradient id="sun" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ffffbd"/><stop offset=".2" stop-color="#ffe962"/><stop offset=".58" stop-color="#ffcf36"/><stop offset=".59" stop-color="#ffae19"/><stop offset=".95" stop-color="#ff8e14"/></linearGradient></defs>':'')+
 layer(1.9,'#081426',1.9)+layer(.1,'#0b1930',1.95)+layer(1.15,title?'#a43d19':'#5486ac',.68)+layer(-.22,'#fff9b6',.43)+'<path d="'+d+'" fill="'+color+'" stroke="'+color+'" stroke-width=".52"/></svg>'
}

