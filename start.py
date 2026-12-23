"""Localhost only. No route serves source files, databases or secrets."""
import argparse, json, os, secrets, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from agent import Tools,agent,dumps
from build import page

def make_server(port=8765,role='hq',model=False):
    if model and (not os.getenv('ZC_URL') or not os.getenv('ZC_MODEL')):raise SystemExit('设置 ZC_URL 与 ZC_MODEL 后才可选择 --model')
    t=Tools(role)
    try:rows=t.visible()
    finally:t.close()
    token=secrets.token_urlsafe(32)
    html=page(rows,role,True,model,token).encode()
    class Handler(BaseHTTPRequestHandler):
        def send(self,code,data,mime='application/json'):
            self.send_response(code);self.send_header('Content-Type',mime+'; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('Cache-Control','no-store')
            self.send_header('X-Frame-Options','DENY')
            self.send_header('X-Content-Type-Options','nosniff')
            self.send_header('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
            self.end_headers();self.wfile.write(data)
        def good(self):return self.headers.get('Host')==self.server.authority
        def do_GET(self):
            if not self.good():return self.send(403,b'{}')
            if self.path!='/':return self.send(404,b'{}')
            return self.send(200,html,'text/html')
        def do_POST(self):
            if self.path!='/api/plan' or not model:return self.send(404,b'{}')
            if (not self.good() or self.headers.get('Origin')!='http://'+self.server.authority or
                self.headers.get('X-Session')!=token or self.headers.get_content_type()!='application/json'):return self.send(403,b'{}')
            try:
                n=int(self.headers.get('Content-Length','0'))
                if not 1<=n<=8000:return self.send(413,b'{}')
                req=json.loads(self.rfile.read(n))
                result=agent(req['question'],req.get('context',{}),role)
            except Exception:return self.send(502,b'{"error":"planner_unavailable"}')
            return self.send(200,dumps(result).encode())
        def log_message(self,*args):pass
    server=ThreadingHTTPServer(('127.0.0.1',port),Handler)
    server.authority='127.0.0.1:'+str(server.server_address[1])
    return server
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--role',default='hq',help='hq, summary, site:甲站')
    p.add_argument('--port',type=int,default=8765);p.add_argument('--model',action='store_true')
    p.add_argument('--no-open',action='store_true')
    a=p.parse_args()
    server=make_server(a.port,a.role,a.model)
    url='http://'+server.authority+'/'
    print('知仓 ·',a.role,url,'按 Ctrl+C 退出')
    if a.model:print('仅勾选模型选项后才会向所配置的服务发送问题及获准查询的业务数据。')
    if not a.no_open:webbrowser.open(url)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
