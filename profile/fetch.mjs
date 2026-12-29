import {readFile, mkdir, writeFile, rename} from 'node:fs/promises';
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping any cached data. Otherwise the preview uses labelled sample data.');
  process.exit(0);
}
const {username: login} = JSON.parse(await readFile(new URL('config.json',import.meta.url)));
async function query(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method:'POST', headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','User-Agent':'profile-cards'},
    body:JSON.stringify({query, variables}), signal:AbortSignal.timeout(60000)
  });
  if (!response.ok) throw Error('GitHub GraphQL HTTP '+response.status);
  const {data, errors} = await response.json();
  if(errors?.length) throw Error(errors.map(e=>e.message).join('\n'));
  return data;
}
const to = new Date(), from = new Date(to);
from.setUTCHours(0,0,0,0);
from.setUTCDate(from.getUTCDate()-364);
const {user} = await query(`query($login:String!, $from:DateTime!, $to:DateTime!) {
  user(login:$login) {
    followers { totalCount }
    contributionsCollection(from:$from,to:$to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`, {login,from,to});
if (!user) throw Error('Unknown GitHub login');
const c = user.contributionsCollection;
const days = c.contributionCalendar.weeks.flatMap(w=>w.contributionDays)
  .filter(d=>d.date>=from.toISOString().slice(0,10)&&d.date<=to.toISOString().slice(0,10))
  .map(d=>[d.date,d.contributionCount]);
if(!days.length) throw Error(' empty calendar');
const stats={commits:c.totalCommitContributions, prs:c.totalPullRequestContributions,
  issues:c.totalIssueContributions,stars:0,repos:0,followers:user.followers.totalCount};
const languages=Object.create(null);
const fields='edges { size node { name } } pageInfo { hasNextPage endCursor }';
let after=null;
do {
  const {user:{repositories:page}}=await query(`query($login:String!, $after:String) {
    user(login:$login) {
      repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:[OWNER],orderBy:{field:NAME,direction:ASC}) {
        nodes { id stargazerCount languages(first:50) { ${fields} } }
        pageInfo { hasNextPage endCursor }
      }
    }
  }`,{login,after});
  for(const repo of page.nodes) {
    stats.repos++;
    stats.stars+=repo.stargazerCount;
    let lang=repo.languages;
    for (;;) {
      for(const {node,size} of lang.edges) languages[node.name]=(languages[node.name]||0)+size;
      if(!lang.pageInfo.hasNextPage) break;
      const {node}=await query(`query($id:ID!, $after:String!) {
        node(id:$id) { ... on Repository { languages(first:50,after:$after) { ${fields} } } }
      }`,{id:repo.id,after:lang.pageInfo.endCursor});
      lang=node.languages;
    }
  }
  after=page.pageInfo.hasNextPage?page.pageInfo.endCursor:null;
} while(after);
const dir = new URL('data/',import.meta.url);
await mkdir(dir,{recursive:true});
await writeFile(new URL('pending.json',dir),JSON.stringify({login,days,stats,languages},null,2));
await rename(new URL('pending.json',dir),new URL('github.json',dir));
console.log('Fetched '+days.length+' calendar days for '+login);
