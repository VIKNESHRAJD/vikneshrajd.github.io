#!/usr/bin/env python3
"""Private local editor: never bind to a public interface."""
import argparse,json,secrets,threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from admin_content import ROOT,load,save,revision
from intelligence import collect,atomic
from research_agent import run_action
from semantic import action as semantic_action
from command_center import action as command_action
from workflow_agents import action as workflow_action, Scheduler, studio_lock
from research_engine import action as research_engine_action
from engineering import action as engineering_action
from cognitive import action as cognitive_action
from visitor_dashboard import action as visitor_dashboard_action
import vr_security
import vr_devices
ASSETS=Path(__file__).parent/'admin'
import vr_twin
class Handler(BaseHTTPRequestHandler):
    def allowed(self):return self.headers.get('Host') in (f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}')
    def send(self,status,data,mime='application/json; charset=utf-8'):
        if isinstance(data,dict):data=json.dumps(data,ensure_ascii=False).encode()
        self.send_response(status);self.send_header('Content-Type',mime);self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff');self.send_header('X-Frame-Options','DENY');self.send_header('Referrer-Policy','no-referrer');self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");self.end_headers();self.wfile.write(data)
    def do_GET(self):
        if not self.allowed():return self.send(403,{'error':'Invalid host'})
        route=urlsplit(self.path).path
        if route=='/api/intelligence':
            with self.server.lock:
                try:
                    p=self.server.root/'intelligence-data.json'
                    if not p.exists():return self.send(200,{'status':'No saved snapshot. Rebuild to generate one.'})
                    d=json.loads(p.read_text());return self.send(200,{'status':f"{len(d['briefs'])} briefs · {len(d['nodes'])} nodes · {d['generated_at']}"})
                except Exception:return self.send(500,{'error':'Snapshot unreadable'})
        if route=='/api/content':
            with self.server.lock:
                try:return self.send(200,{'content':load(self.server.root),'revision':revision(self.server.root),'token':self.server.token})
                except Exception as exc:return self.send(500,{'error':str(exc)})
        paths={'/vr-design-admin.css':('vr-design-admin.css','text/css; charset=utf-8'),'/vr-appearance.js':('vr-appearance.js','text/javascript; charset=utf-8'),'/visitors':('visitors.html','text/html; charset=utf-8'),'/visitors.css':('visitors.css','text/css; charset=utf-8'),'/visitors.js':('visitors.js','text/javascript; charset=utf-8'),'/command-refine.css':('command-refine.css','text/css; charset=utf-8'),'/cognitive':('cognitive.html','text/html; charset=utf-8'),'/cognitive.css':('cognitive.css','text/css; charset=utf-8'),'/cognitive.js':('cognitive.js','text/javascript; charset=utf-8'),'/engineering':('engineering.html','text/html; charset=utf-8'),'/engineering.css':('engineering.css','text/css; charset=utf-8'),'/engineering.js':('engineering.js','text/javascript; charset=utf-8'),'/research-engine':('research-engine.html','text/html; charset=utf-8'),'/research-engine.css':('research-engine.css','text/css; charset=utf-8'),'/research-engine.js':('research-engine.js','text/javascript; charset=utf-8'),'/workflow-agents':('agents.html','text/html; charset=utf-8'),'/agents.css':('agents.css','text/css; charset=utf-8'),'/agents.js':('agents.js','text/javascript; charset=utf-8'),'/command':('command.html','text/html; charset=utf-8'),'/command.css':('command.css','text/css; charset=utf-8'),'/command.js':('command.js','text/javascript; charset=utf-8'),'/semantic':('semantic.html','text/html; charset=utf-8'),'/semantic.css':('semantic.css','text/css; charset=utf-8'),'/semantic.js':('semantic.js','text/javascript; charset=utf-8'),'/research-agent':('research-agent.html','text/html; charset=utf-8'),'/research-agent.css':('research-agent.css','text/css; charset=utf-8'),'/research-agent.js':('research-agent.js','text/javascript; charset=utf-8'),'/intelligence-admin.js':('intelligence-admin.js','text/javascript; charset=utf-8'),'/':('index.html','text/html; charset=utf-8'),'/admin.css':('admin.css','text/css; charset=utf-8'),'/admin.js':('admin.js','text/javascript; charset=utf-8')}
        if route not in paths:return self.send(404,{'error':'Not found'})
        filename,mime=paths[route];return self.send(200,(ASSETS/filename).read_bytes(),mime)
    def do_POST(self):
        origin=f'http://{self.headers.get("Host")}'
        if not self.allowed() or self.headers.get('Origin')!=origin or not secrets.compare_digest(self.headers.get('X-Admin-Token',''),self.server.token):return self.send(403,{'error':'Local same-origin token required'})
        if self.path=='/api/visitors':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=4000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size));return self.send(200,visitor_dashboard_action(self.server.root,data))
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Visitor dashboard unavailable. Check local configuration.'})
        if self.path=='/api/cognitive':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            if not self.server.research_lock.acquire(blocking=False):return self.send(429,{'error':'Another local AI or workflow operation is running'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=40000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size));return self.send(200,cognitive_action(self.server.root,data))
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Local cognitive service unavailable. Check private databases and Ollama.'})
            finally:self.server.research_lock.release()
        if self.path=='/api/engineering':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            if not self.server.research_lock.acquire(blocking=False):return self.send(429,{'error':'Local AI or engineering workflow already running'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=40000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size));return self.send(200,engineering_action(self.server.root,data))
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Engineering service unavailable. Check Git, Docker or local Ollama.'})
            finally:self.server.research_lock.release()
        if self.path=='/api/research-engine':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=40000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size));return self.send(200,research_engine_action(self.server.root,data))
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Local research store unavailable.'})
        if self.path=='/api/workflows':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=12000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size));result=workflow_action(self.server.root,data)
                scheduler=getattr(self.server,'workflow_scheduler',None)
                result['scheduler']={'enabled':scheduler is not None,'error':scheduler.error if scheduler else ''}
                return self.send(200,result)
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Local workflow store unavailable.'})
        if self.path=='/api/command':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            if not self.server.research_lock.acquire(blocking=False):return self.send(429,{'error':'Another local workflow is running'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=64000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size))
                if not isinstance(data,dict):return self.send(400,{'error':'JSON object required'})
                with self.server.lock:return self.send(200,command_action(self.server.root,data))
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Local command centre unavailable. Check local files and Ollama.'})
            finally:self.server.research_lock.release()
        if self.path=='/api/semantic':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            if not self.server.research_lock.acquire(blocking=False):return self.send(429,{'error':'Research workflow already running'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=12000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size))
                if not isinstance(data,dict):return self.send(400,{'error':'JSON object required'})
                return self.send(200,semantic_action(self.server.root,data))
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Local semantic service unavailable. Check index and local Ollama. Keyword search works without Ollama.'})
            finally:self.server.research_lock.release()
        if self.path=='/api/research-agent':
            if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
            if not self.server.research_lock.acquire(blocking=False):return self.send(429,{'error':'Research workflow already running'})
            try:
                size=int(self.headers.get('Content-Length','0'))
                if not 0<size<=40000:return self.send(413,{'error':'Invalid request size'})
                data=json.loads(self.rfile.read(size))
                if not isinstance(data,dict):return self.send(400,{'error':'JSON object required'})
                return self.send(200,run_action(self.server.root,data))
            except (ValueError,KeyError,TypeError,AttributeError) as exc:return self.send(400,{'error':str(exc)[:300]})
            except Exception:return self.send(503,{'error':'Research service unavailable. Check network for discovery or local Ollama and model for analysis.'})
            finally:self.server.research_lock.release()
        if self.path=='/api/intelligence':
            with self.server.lock:
                try:
                    d=collect(self.server.root);atomic(self.server.root/'intelligence-data.json',d);return self.send(200,{'status':f"Rebuilt: {len(d['briefs'])} briefs · {len(d['nodes'])} nodes · {d['generated_at']}"})
                except Exception:return self.send(500,{'error':'Could not rebuild snapshot; check source files.'})
        if self.path!='/api/save':return self.send(404,{'error':'Not found'})
        if self.headers.get_content_type()!='application/json':return self.send(415,{'error':'JSON required'})
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0<size<=600000:return self.send(413,{'error':'Invalid request size'})
            payload=json.loads(self.rfile.read(size))
            with self.server.lock:result=save(payload['content'],payload['revision'],self.server.root)
            return self.send(200,result)
        except (ValueError,KeyError,TypeError) as exc:return self.send(400,{'error':str(exc)})
        except Exception as exc:return self.send(500,{'error':str(exc)})
def make_server(port,root=ROOT):
    server=ThreadingHTTPServer(('127.0.0.1',port),Handler);server.root=root;server.token=secrets.token_urlsafe(32);server.lock=threading.Lock();server.research_lock=threading.Lock();return server
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--port',type=int,default=8035);p.add_argument('--enable-workflows',action='store_true',help='Run approved local workflows and recurring schedules');a=p.parse_args()
    with studio_lock(ROOT):
        owner=vr_security.startup(ROOT)
        server=make_server(a.port);vr_security.configure(server,Handler,owner);vr_devices.configure(server);vr_twin.configure(server);scheduler=Scheduler(server) if a.enable_workflows else None;server.workflow_scheduler=scheduler
        try:
            if scheduler:scheduler.start()
            print(f'Private portfolio studio: http://127.0.0.1:{server.server_port}/ · Workflow scheduler {"enabled" if scheduler else "disabled"}',flush=True)
            server.serve_forever()
        except KeyboardInterrupt:pass
        finally:
            if scheduler:scheduler.close()
            server.server_close()
if __name__=='__main__':main()
