// A deterministic preview fixture. It is never stored in the GitHub cache.
export function sample(){
  let seed=8205;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  return {sample:true,stats:{commits:347,prs:26,issues:14,stars:51,repos:12,followers:38},
    languages:{Python:45,JavaScript:24,HTML:14,CSS:10,Shell:7},
    days:Array.from({length:365},(_,i)=>[new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),
      (i>=210&&i<229)||i>358||rand()<.45?1+Math.floor(rand()**2*10):0])};
}
export function streaks(days){
  let best=[],current=[],sum=0,last;
  for(const [date,n] of days) {
    if(Date.parse(date)-last!==86400000||!n) current=[];
    if(n) current.push(date);
    if(current.length>=best.length) best=current;
    sum+=n;
    last=Date.parse(date);
  }
  return {best,current,sum};
}
// Largest remainder apportionment keeps every nonempty chart at exactly 100 cells.
export function percentages(languages){
  let rows=Object.entries(languages).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const sum=rows.reduce((s,r)=>s+r[1],0);
  if (!sum) return [];
  if(rows.length>5) rows=[...rows.slice(0,4),['Other',rows.slice(4).reduce((s,r)=>s+r[1],0)]];
  const parts=rows.map(([name,n])=>({name,pct:Math.floor(100*n/sum),remainder:(100*n)%sum}));
  let left=100-parts.reduce((s,r)=>s+r.pct,0);
  for(const row of [...parts].sort((a,b)=>b.remainder-a.remainder).slice(0,left)) row.pct++;
  return parts;
}
