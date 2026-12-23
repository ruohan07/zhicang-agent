"""Isolated tests. No unauthorised endpoint is contacted."""
from pathlib import Path
import sys, json, unittest, threading, http.client, os, re, sqlite3
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import agent as code
from start import make_server

class ToolsTest(unittest.TestCase):
    def tool(self,role='hq'):
        t=code.Tools(role);self.addCleanup(t.close);return t
    def test_lookup(self):
        self.assertEqual(self.tool().lookup('错发率怎么算')[0]['id'],'K01')
    def test_summary(self):
        s=self.tool().summarize()
        self.assertEqual((s['rate_leaders'],s['count_leaders'],s['ask_goal']),(['甲站'],['乙站'],True))
    def test_daily(self):
        r=self.tool().summarize('甲站',True)
        self.assertEqual(r['rate_leaders'],['2026-12-14']);self.assertEqual(r['count_leaders'],['2026-12-16'])
        self.assertIsNone(r['rows'][-1]['rate_pct'])
    def test_previous(self):
        self.assertEqual(self.tool().summarize('甲站',period='previous')['rows'][0]['rate_pct'],1.5)
    def test_station_filter(self):
        self.assertEqual({r['site'] for r in self.tool('site:甲站').visible()},{'甲站'})
    def test_deny_cross_site(self):
        self.assertRaises(PermissionError,self.tool('site:甲站').summarize,'乙站')
    def test_deny_details(self):
        self.assertRaises(PermissionError,self.tool('summary').summarize,'乙站',True)
    def test_deny_role(self):
        self.assertRaises(PermissionError,self.tool,'其他')
    def test_sql_readonly(self):
        self.assertRaises(sqlite3.OperationalError,self.tool().db.execute,'CREATE TABLE unused (i INTEGER)')
    def test_decline_invalid_metric(self):
        self.assertRaises(ValueError,self.tool().summarize,metric='foo')
    def test_dashboard_minimizes_data(self):
        s=self.tool('summary').visible()
        self.assertTrue(len(s)==8 and all('d' not in r for r in s))
    def test_template(self):
        from build import page
        s=page(self.tool('site:乙站').visible(),'site:乙站',True)
        boot=json.loads(s.split('const BOOT=')[1].split(';</script>')[0])
        self.assertTrue(boot['lock']);self.assertEqual(len(boot['rows']),8)
        self.assertFalse(any(r['site']!='乙站' for r in boot['rows']))
    def test_client_not_given_secrets(self):
        from build import page
        with patch.dict(os.environ,{'ZC_KEY':'example-only-123'}):self.assertNotIn('example-only-123',page([],lock=True,llm=True))

def reply(name,args):
    return {'role':'assistant','tool_calls':[{'type':'function','id':'c'+name,'function':{'name':name,'arguments':json.dumps(args)}}]}
def mockseq(entries):
    it=iter(entries)
    return lambda messages,tools:next(it)
opt=dict(site='甲站',day=True,metric='count',period='latest')
lookup=reply('lookup',{'query':'优先处理更多错件'})
query=reply('summarize',opt)
show=reply('show',opt)
class ToolLoop(unittest.TestCase):
    def test_roundtrip(self):
        def model(m,t):
            self.assertEqual(len(t),4)
            if len(m)==2:return lookup
            if len(m)==4:
                self.assertIn('K02',m[-1]['content']);return query
            self.assertIn('2026-12-16',m[-1]['content'])
            return show
        r=code.agent('甲站先处理哪一天的错件',{},'hq',model)
        self.assertEqual(r['plan']['m'],'count');self.assertEqual(len(r['trace']),3)
    def test_unauthorized_tool_call(self):
        r=code.agent('明细',{},'summary',mockseq([lookup,query]))
        self.assertEqual(r['plan']['kind'],'deny')
    def test_unverified_plan(self):
        self.assertRaises(ValueError,code.agent,'按件数',{},'hq',mockseq([show]))
    def test_modified_plan(self):
        self.assertRaises(ValueError,code.agent,'按件数',{},'hq',mockseq([lookup,query,reply('show',dict(opt,metric='rate'))]))
    def test_bad_tool(self):
        self.assertRaises(ValueError,code.agent,'业务',{},'hq',mockseq([reply('other',{})]))
    def test_step_limit(self):
        self.assertRaises(TimeoutError,code.agent,'业务',{},'hq',mockseq([lookup]*5))
    def test_missing_tool(self):
        self.assertRaises(ValueError,code.agent,'业务',{},'hq',mockseq([{}]))
    def test_remote_transport(self):
        from io import BytesIO
        with patch.dict(os.environ,{'ZC_URL':'https://example.invalid/v1/chat/completions','ZC_MODEL':'mock'}),patch('urllib.request.build_opener') as op:
            op.return_value.open.return_value=BytesIO(json.dumps({'choices':[{'message':lookup}]}).encode())
            self.assertEqual(code.remote([],[]),lookup)
            req=op.return_value.open.call_args.args[0]
            self.assertEqual(json.loads(req.data)['model'],'mock')
    def test_endpoint_off_by_default(self):
        with patch.dict(os.environ,{},clear=True):
            self.assertRaises(SystemExit,make_server,0,'hq',True)
    def test_post_denied_without_model(self):
        # In-process routing using a loopback port only during the test.
        server=make_server(0,'summary',False)
        t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
        try:
            conn=http.client.HTTPConnection(server.authority,timeout=4)
            conn.request('GET','/');resp=conn.getresponse();self.assertEqual(resp.status,200)
            self.assertIn('"role": "summary"',resp.read().decode())
            conn.request('POST','/api/plan','{}');self.assertEqual(conn.getresponse().status,404);conn.close()
        finally:server.shutdown();server.server_close()
    def test_post_with_fixture(self):
        with patch.dict(os.environ,{'ZC_URL':'https://example.invalid/test','ZC_MODEL':'mock'}):
            server=make_server(0,'hq',True)
        t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
        try:
            conn=http.client.HTTPConnection(server.authority,timeout=4)
            conn.request('GET','/');data=conn.getresponse().read().decode()
            token=json.loads(data.split('const BOOT=')[1].split(';</script>')[0])['token']
            conn.request('POST','/api/plan','{}');r=conn.getresponse();r.read();self.assertEqual(r.status,403)
            with patch('start.agent',side_effect=lambda q,c,r:code.agent(q,c,r,mockseq([lookup,query,show]))):
                conn.request('POST','/api/plan',json.dumps({'question':'甲站先清理几件','context':{}}),
                 {'Origin':'http://'+server.authority,'X-Session':token,'Content-Type':'application/json'})
                r=conn.getresponse();self.assertEqual(r.status,200);self.assertTrue(json.loads(r.read())['plan']['day'])
            conn.close()
        finally:server.shutdown();server.server_close()
if __name__=='__main__':unittest.main(verbosity=2)
