#!/usr/bin/env python3
from pathlib import Path
from urllib.parse import urlsplit
import json, re, argparse
p=argparse.ArgumentParser();p.add_argument('url',help='Deployed HTTPS workers.dev URL, or off');a=p.parse_args();url=a.url.rstrip('/')
if url=='off':url=''
else:
    u=urlsplit(url)
    if u.scheme!='https' or not re.fullmatch(r'[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev',u.netloc) or u.path or u.query or u.fragment:p.error('Use the exact HTTPS workers.dev origin printed by Wrangler (no path), or off.')
root=Path(__file__).resolve().parents[1];(root/'public-ai-config.js').write_text('export const PUBLIC_AI_URL = '+json.dumps(url)+';\n');print('Public AI '+('configured: '+url if url else 'disabled'))
