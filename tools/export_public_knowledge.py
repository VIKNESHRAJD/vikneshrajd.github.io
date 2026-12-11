#!/usr/bin/env python3
"""Copy only the already-public knowledge records to the Worker bundle."""
from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
def load(name):return json.loads((root/name).read_text().split('=',1)[1].strip().removesuffix(';'))
docs=load('knowledge.js'); translations=load('tamil-data.js')
assert isinstance(docs,list) and len(docs)<=50
for d in docs:
    assert all(isinstance(d.get(k),str) for k in ('id','title','text','url')) and isinstance(d.get('keywords'),list)
    assert len(d['text'])<=3500 and all(isinstance(k,str) for k in d['keywords'])
# Only aliases needed by server; no admin content, secrets, audio or files.
aliases={d['id']:{'aliases':[a for a in translations.get(d['id'],{}).get('aliases',[]) if isinstance(a,str)]} for d in docs}
p=root/'public-backend/snapshot.mjs';p.write_text('export const KNOWLEDGE = '+json.dumps(docs,ensure_ascii=False,indent=2)+';\nexport const TAMIL = '+json.dumps(aliases,ensure_ascii=False,indent=2)+';\n')
print(f'Exported {len(docs)} already-public records. Review snapshot.mjs before deploying.')
