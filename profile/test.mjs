import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SaxesParser} from 'saxes';
import {streaks,percentages,sample} from './data.mjs';

test('streaks cross months, stop on gaps, and include today only if active',()=>{
  const {best,current,sum}=streaks([['2025-12-31',2],['2026-01-01',1],['2026-01-02',0],['2026-01-04',3]]);
  assert.equal(best.length,2);assert.equal(current.length,1);assert.equal(sum,6);
  assert.equal(streaks([['2026-01-01',0]]).best.length,0);
  assert.equal(streaks([['2026-01-01',3],['2026-01-02',0]]).current.length,0);
  assert.equal(streaks(sample().days.map(([d])=>[d,1])).best.length,365);
});
test('language apportionment',()=>{
  for(const lang of [{a:1,b:1,c:1},{a:2000,b:1,c:9,d:5,e:2,f:4},sample().languages]){
    const result=percentages(lang);
    assert.equal(result.reduce((s,v)=>s+v.pct,0),100);
    assert.ok(result.length<=5);
  }
  assert.deepEqual(percentages({}),[]);
});
test('all README images have two self-contained, valid SVGs with motion fallback',()=>{
  const md=readFileSync('README.md','utf8');
  const pictures=[...md.matchAll(/<picture>(.*?)<\/picture>/g)];
  assert.ok(pictures.length>=12);
  for(const [,html] of pictures){
    assert.match(html,/alt="[^"]+"/);
    const files=[...html.matchAll(/(?:src|srcset)="([^"]+)"/g)];
    assert.equal(files.length,2);
    for(const [,filename] of files){
      const svg=readFileSync(filename,'utf8');
      new SaxesParser({xmlns:true}).write(svg).close();
      assert.match(svg,/prefers-reduced-motion:reduce/);
      assert.match(svg,/data:font\/woff2;base64,d09GMg/);
      assert.doesNotMatch(svg.replace(/<image [^>]*href="data:image\/png;base64,[a-zA-Z0-9+/=]+"\/>/g,'').replace(/base64,[^)]*/g,''),/<script|<image|onload=|:hover|NaN|undefined|url\(http/i);
    }
  }
});
