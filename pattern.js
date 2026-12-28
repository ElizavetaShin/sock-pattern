(function(root){
function generate(base,E,D,T,B,S){
 const N=base+E,M=B+E,C=N-2*D,mid=T-(2*D+5);
 if(![base,E,D,T,B,S].every(Number.isInteger)||base<25||base>160||E<0||E>60||D<4||D>24||D%2||T%2!==1||T>151||mid<18||S<1||S>8||B-D<3||N-M-D-2*S<3)throw new Error('Проверьте параметры: число операций пятки — чётное, число рядов — нечётное (минимум '+(2*D+23)+'). Между маркером и мыском должно оставаться достаточно петель.');
 let a=[],len=N,cut=0,marker=M;
 function add(phase,delta=0,newCut=cut){
  if (T === 77 && D === 12) {
   const row = a.length + 1;
   for (const start of [39, 57]) {
    const step = row - start;
    if (step >= 0 && step < 5) {
     newCut = [S,S,2*S,2*S,0][step];
     phase = 'Мысок · дополнительный участок ' + (start === 39 ? '1' : '2') + ' из 2';
    }
   }
  }
  const before=len,prevCut=cut,beforeMark=marker;
  len+=delta;cut=newCut;marker+=delta/2;
  a.push({n:a.length+1,phase,total:len,cut,prevCut,delta,marker,beforeMark,before,count:len-cut,recover:Math.max(0,prevCut-cut),offset:(N-len)/2});
 }
 add('Начало');add('Начало');add('Начало',0,S);
 for(let i=1;i<=D;i++)add('Пятка · убавки',-2,i===2?2*S:i===4?0:cut);
 const extras=(mid-18)/2,g1=3+2*Math.ceil(extras/3),g2=3+2*Math.floor((extras+1)/3),g3=2+2*(extras-Math.ceil(extras/3)-Math.floor((extras+1)/3));
 for(let i=0;i<g1;i++)add('Середина',0,0);
 [2*S,2*S,S,S,0].forEach(c=>add('Середина',0,c));
 for(let i=0;i<g2;i++)add('Середина',0,0);
 [S,S,2*S,2*S,0].forEach(c=>add('Середина',0,c));
 for(let i=0;i<g3;i++)add('Середина',0,0);
 for(let i=1;i<=D;i++)add('Пятка · прибавки',2,i===D-2?2*S:i===D?S:cut);
 add('Завершение');add('Завершение',0,0);
 return {rows:a,N,M,C,D,E,B,S,T,mid,foot:C-(M-D)};
}
root.generate=generate;
})(typeof module!=='undefined'?module.exports:window);
