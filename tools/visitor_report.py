#!/usr/bin/env python3
"""Owner-only queries through your authenticated Wrangler account; no public read endpoint."""
import argparse,subprocess,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('view',choices=['summary','daily','devices','pages','inbox']);p.add_argument('--limit',type=int,default=50);a=p.parse_args();n=max(1,min(a.limit,500));queries={
'summary':"SELECT COALESCE(SUM(views),0) AS page_views,COALESCE(SUM(sessions),0) AS approximate_tab_sessions,(SELECT COUNT(*) FROM contacts) AS retained_messages FROM page_stats",
'daily':f"SELECT day,SUM(views) AS views,SUM(sessions) AS sessions FROM page_stats GROUP BY day ORDER BY day DESC LIMIT {n}",
'devices':"SELECT device,SUM(views) AS views FROM page_stats GROUP BY device ORDER BY views DESC",
'pages':f"SELECT page,SUM(views) AS views FROM page_stats GROUP BY page ORDER BY views DESC LIMIT {n}",
'inbox':f"SELECT id,created_at,name,email,phone,topic,message,other_purpose,rating,feedback FROM contacts ORDER BY created_at DESC LIMIT {n}"}
root=Path(__file__).resolve().parents[1]/'visitor-backend';subprocess.run(['npx','wrangler','d1','execute','vr-visitor-inbox','--remote','--command',queries[a.view],'--json'],cwd=root,check=True)
