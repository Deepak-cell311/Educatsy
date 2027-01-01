"""Browser QA against built static files only. Never connects to hosted API."""
import argparse
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
parser=argparse.ArgumentParser()
parser.add_argument('--build-dir', type=Path, required=True)
parser.add_argument('--chromium', required=True)
parser.add_argument('--screenshots', type=Path, required=True)
args=parser.parse_args()
root=args.build_dir.resolve()
assert (root/'starter-demo.html').is_file()
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(root),**kw)
    def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
out=args.screenshots.resolve();out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
    for width,height in [(390,844),(1440,900)]:
        ctx=browser.new_context(viewport={'width':width,'height':height})
        requests=[];errors=[];prohibited=[]
        def route(r):
            url=r.request.url
            if url==origin+'/starter-demo.html' or url.startswith(origin+'/assets/') or url==origin+'/aaroh.svg':
                requests.append(url);r.continue_()
            else:
                prohibited.append(url);r.abort()
        ctx.route('**/*',route)
        page=ctx.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
        page.add_init_script("""try {
          localStorage.setItem('Users','synthetic-canary');
          localStorage.setItem('aarohlearn-demo-progress-v1','{"old":true}');
        } catch {}""")
        # Instrument browser APIs too, including requests blocked by the CSP.
        page.add_init_script("""window.__networkAttempts=[];
          for(const [obj,key] of [[window,'fetch'],[XMLHttpRequest.prototype,'open'],[navigator,'sendBeacon']]){
            const fn=obj[key]; if(typeof fn==='function') obj[key]=function(...args){window.__networkAttempts.push(key);return fn.apply(this,args)}
          }""")
        page.goto(origin+'/starter-demo.html')
        expect(page.get_by_role('heading',name='Learn by doing.')).to_be_visible()
        def overflow():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'overflow'
        overflow()
        page.screenshot(path=str(out/f'starter-{width}.png'),full_page=True)
        quiz=page.get_by_role('region',name='Knowledge check')
        quiz.get_by_role('button',name='chmod',exact=True).click()
        expect(page.get_by_role('region',name='Targeted practice')).to_be_visible()
        expect(page.get_by_role('button',name='Mark demo lesson complete')).to_be_disabled()
        quiz.get_by_role('button',name='pwd',exact=True).click()
        page.get_by_role('button',name='Mark demo lesson complete').click()
        expect(page.get_by_text('1/12',exact=True)).to_be_visible()
        page.get_by_role('button',name='What is chmod?').click()
        page.get_by_role('button',name='Open lesson source').click()
        expect(page.get_by_role('heading',name='Permissions',exact=True)).to_be_visible()
        page.get_by_role('button',name='4. Lab: Fix a service health check').click()
        page.get_by_label('Working directory').select_option('/tmp')
        expect(page.get_by_text('Wrong or missing service log')).to_be_visible()
        page.get_by_label('Log path').select_option('/srv/payments/logs/app.log')
        expect(page.get_by_text('Correct service log')).to_be_visible()
        overflow()
        page.get_by_role('button',name='Development · 4 lessons Modern Web Development',exact=False).click()
        page.get_by_role('button',name='4. Lab: Fit a responsive course grid').click()
        page.get_by_label('Layout').select_option('auto')
        expect(page.get_by_text('2 columns · Fits the simulated container')).to_be_visible()
        overflow()
        page.get_by_role('button',name='Data · 4 lessons SQL & Data Fundamentals',exact=False).click()
        page.get_by_role('button',name='4. Lab: Filter a learner table').click()
        page.get_by_label('Status',exact=True).select_option('active')
        page.get_by_label('Minimum score').select_option('70')
        page.get_by_label('Order').select_option('desc')
        expect(page.get_by_text('2 matching rows · Target query matched')).to_be_visible()
        expect(page.locator('.al-lab-table tbody tr')).to_have_count(2)
        overflow()
        page.screenshot(path=str(out/f'starter-sql-{width}.png'),full_page=True)
        assessment=page.get_by_role('region',name='Check what you know')
        assessment.get_by_role('button',name='Start assessment').click()
        check=assessment.get_by_role('button',name='Check assessment')
        expect(check).to_be_disabled()
        answers=['reports/daily.csv','SIGTERM','A button','503 Service Unavailable','Unique learner primary key','Roll back the uncommitted changes']
        for answer in answers[:-1]:
            assessment.get_by_role('radio',name=answer,exact=True).check()
        expect(check).to_be_disabled()
        assessment.get_by_role('radio',name=answers[-1],exact=True).check()
        expect(check).to_be_enabled()
        check.click()
        expect(assessment.get_by_text('Practice score: 5/6')).to_be_visible()
        expect(page.get_by_text('1/12',exact=True)).to_be_visible()
        overflow()
        page.screenshot(path=str(out/f'assessment-{width}.png'),full_page=True)
        assessment.get_by_role('button',name='Review Paths and files').click()
        expect(page.get_by_role('heading',name='Paths and files',exact=True)).to_be_visible()
        assert page.evaluate('document.activeElement.getAttribute("aria-label")')=='Selected starter lesson'
        expect(assessment.get_by_text('Practice score: 5/6')).to_be_visible()
        assessment.get_by_role('button',name='Try assessment again').click()
        expect(assessment.get_by_text('0 of 6 answered')).to_be_visible()
        expect(check).to_be_disabled()
        assessment.get_by_role('radio',name='SIGTERM',exact=True).check()
        page.get_by_label('Ask a lesson question').fill('How do I change my password?')
        page.get_by_role('button',name='Ask',exact=True).click()
        expect(page.get_by_text('Demo help')).to_be_visible()
        assert page.get_by_role('link').count()==0
        assert page.evaluate("localStorage.getItem('Users')")=='synthetic-canary'
        assert page.evaluate("localStorage.getItem('aarohlearn-demo-progress-v1')")=='{"old":true}'
        assert page.evaluate('window.__networkAttempts')==[], 'network API attempted'
        page.get_by_role('button',name='Reset demo').click()
        expect(page.get_by_text('0/12',exact=True)).to_be_visible()
        expect(assessment.get_by_role('button',name='Start assessment')).to_be_visible()
        page.reload()
        expect(page.get_by_text('0/12',exact=True)).to_be_visible()
        expect(assessment.get_by_role('button',name='Start assessment')).to_be_visible()
        assert page.evaluate('window.__networkAttempts')==[]
        assert not prohibited,prohibited
        assert not errors,errors
        print(f'{width}x{height}: PASS isolated static demo, 3 labs, coaching, completion/reset, assessment/review/reset, assistant, no account/storage mutation/network attempts/page errors/overflow; {len(requests)} static requests')
        ctx.close()
    browser.close()
server.shutdown()
