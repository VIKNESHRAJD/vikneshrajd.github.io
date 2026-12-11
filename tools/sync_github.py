#!/usr/bin/env python3
"""Build a public-only GitHub snapshot. No third-party dependencies."""
import argparse, json, os, re, sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen
from urllib.error import HTTPError
ROOT=Path(__file__).resolve().parents[1]
OWNER='VIKNESHRAJD'

def api(path):
    headers={'Accept':'application/vnd.github+json','User-Agent':'Vikneshraj-Portfolio','X-GitHub-Api-Version':'2022-11-28'}
    if os.getenv('GITHUB_TOKEN'):headers['Authorization']='Bearer '+os.environ['GITHUB_TOKEN']
    with urlopen(Request('https://api.github.com'+path,headers=headers),timeout=15) as response:
        return json.load(response)

def collect(get=api):
    profile=get('/users/'+OWNER)
    repos=[]; complete=False
    for page in range(1,21):
        batch=get(f'/users/{OWNER}/repos?type=owner&sort=pushed&direction=desc&per_page=100&page={page}')
        if not isinstance(batch,list):raise ValueError('Expected repository list')
        repos.extend(r for r in batch if r.get('private') is False and r.get('owner',{}).get('login','').lower()==OWNER.lower())
        if len(batch)<100:complete=True;break
    repos=list({r['id']:r for r in repos}.values())
    repos.sort(key=lambda r:r.get('pushed_at') or '',reverse=True)
    releases=[]; checked=0; errors=0
    candidates=[r for r in repos if not r.get('fork') and not r.get('archived')][:20]
    for r in candidates:
        try:
            items=get(f'/repos/{OWNER}/{quote(r["name"],safe="")}/releases?per_page=5')
            if not isinstance(items,list):raise ValueError('Expected releases')
            checked+=1
            for item in items:
                if item.get('draft') or not item.get('published_at'):continue
                releases.append({'repo':r['name'],'tag':item['tag_name'],'name':item.get('name') or item['tag_name'],'published_at':item['published_at'],'url':item['html_url'],'prerelease':bool(item.get('prerelease'))})
        except (OSError,ValueError,KeyError) as exc:
            errors+=1
            print(f'Release lookup failed for {r["name"]}: {type(exc).__name__}',file=sys.stderr)
            if isinstance(exc,HTTPError) and exc.code in (403,429):break
    releases.sort(key=lambda r:r['published_at'],reverse=True)
    return {'schema':1,'owner':OWNER,'generated_at':datetime.now(timezone.utc).isoformat(),'complete':complete,'profile':{k:profile[k] for k in ('public_repos','followers','following')},'repos':[{k:r.get(k) for k in ('name','description','html_url','language','stargazers_count','forks_count','pushed_at','fork','archived','topics')} for r in repos], 'releases':releases[:30],'release_scope':{'checked':checked,'eligible':len(candidates),'errors':errors}}

def main():
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,default=ROOT/'github-data.json');args=p.parse_args()
    data=collect();args.output.parent.mkdir(parents=True,exist_ok=True)
    tmp=args.output.with_suffix('.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');tmp.replace(args.output)
    print(f'Synchronized {len(data["repos"])} public repositories and {len(data["releases"])} release records.')
if __name__=='__main__':main()
