#!/usr/bin/env python3
import argparse,json,re,uuid
from pathlib import Path
p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True);g.add_argument('--database-id');g.add_argument('--url');a=p.parse_args();root=Path(__file__).resolve().parents[1]
if a.database_id:
 try: db=str(uuid.UUID(a.database_id))
 except ValueError:p.error('Use the exact database UUID printed by Wrangler.')
 path=root/'visitor-backend/wrangler.jsonc';cfg=json.loads(path.read_text());cfg['d1_databases']=[{'binding':'VISITOR_DB','database_name':'vr-visitor-inbox','database_id':db}];path.write_text(json.dumps(cfg,indent=2)+'\n');print('D1 binding configured.')
else:
 url=a.url.rstrip('/')
 if url=='off':url=''
 elif not re.fullmatch(r'https://vikneshraj-visitor-inbox\.[a-z0-9-]+\.workers\.dev',url):p.error('Use the exact HTTPS URL of the visitor Worker (or off).')
 (root/'visitor-config.js').write_text('export const VISITOR_URL = '+json.dumps(url)+';\n');print('Visitor endpoint configured.' if url else 'Visitor endpoint disabled.')
