import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../github-sync.js',import.meta.url),'utf8');
const {filterRepos,languageCounts}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const r=[{name:'Beta',description:'deep learning',language:'Python',stargazers_count:2,pushed_at:'2026-01-02',topics:['AI']},{name:'Alpha',language:'R',fork:true,stargazers_count:9,pushed_at:'2026-01-01'},{name:'Gamma',language:null,stargazers_count:1,pushed_at:'2026-01-03'}];
assert.deepEqual(filterRepos(r,{query:'deep ai'}).map(x=>x.name),['Beta']);assert.deepEqual(filterRepos(r,{sort:'stars'}).map(x=>x.name),['Alpha','Beta','Gamma']);assert.deepEqual(filterRepos(r,{forks:false,sort:'recent'}).map(x=>x.name),['Gamma','Beta']);assert.deepEqual(filterRepos(r,{language:'Other'}).map(x=>x.name),['Gamma']);assert.equal(languageCounts(r).length,3);assert.equal(filterRepos(r,{query:'no such repo'}).length,0);console.log('PASS: repository search, topic matching, language filters, fork filters, sorting, counts, empty results');
