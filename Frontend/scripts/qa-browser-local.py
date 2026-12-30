import argparse
import http.server, threading, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
parser = argparse.ArgumentParser(description='Run local-only frontend smoke with a disposable HTTP server')
parser.add_argument('--build-dir', type=Path, required=True)
parser.add_argument('--chromium', required=True)
parser.add_argument('--screenshots', type=Path, required=True)
args = parser.parse_args()
root = args.build_dir.resolve()
assert (root / 'index.html').is_file(), 'Build index.html missing'
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw): super().__init__(*a,directory=str(root),**kw)
 def do_GET(self):
  route=self.path.split('?')[0]
  if route in ('/explore','/support','/home','/Home','/Courses','/login','/signup','/forgetPassword','/About','/Contact') or re.match(r'^/(learn|course)/[^/]+$',route): self.path='/index.html'
  return super().do_GET()
 def log_message(self,*a): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
out=args.screenshots.resolve();out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=args.chromium,args=['--no-sandbox'])
 for width,height in [(1440,900),(390,844)]:
  context=browser.new_context(viewport={'width':width,'height':height})
  external=[]
  def route(r):
   if r.request.url.startswith(url+'/'): r.continue_()
   else: external.append(r.request.url.split('/')[2]);r.abort()
  context.route('**/*',route)
  page=context.new_page()
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def overflow():
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'viewport overflow'
  page.goto(url);page.get_by_role('heading',name='Explore technology courses').wait_for()
  overflow()
  if width <= 1000:
   toggle=page.get_by_role("button",name="Open navigation")
   assert toggle.is_visible()
   toggle.click()
   assert page.get_by_role("navigation",name="Main navigation").is_visible()
   page.keyboard.press("Escape")
   assert not page.get_by_role("navigation",name="Main navigation").is_visible()
   toggle.click()
   page.get_by_role("navigation",name="Main navigation").get_by_role("link",name="AI Assist").click()
   page.get_by_role("heading",name="How can we help?").wait_for()
   assert not page.get_by_role("navigation",name="Main navigation").is_visible()
   page.goto(url)
  else:
   assert page.get_by_role("navigation",name="Main navigation").get_by_role("link",name="Home").get_attribute("aria-current") == "page"
  page.screenshot(path=str(out/f'AarohLearn-home-{width}.png'),full_page=True)
  page.goto(url+'/explore')
  expect(page.get_by_role('status')).to_have_text('3 learning paths')
  page.get_by_role('button',name='DevOps',exact=True).click()
  expect(page.get_by_role('status')).to_have_text('1 learning path')
  page.get_by_role('searchbox',name='Search courses').fill('qwerty')
  page.get_by_text('No matching paths.',exact=False).wait_for()
  page.get_by_role('searchbox',name='Search courses').fill('')
  page.get_by_role('link',name='Start learning').click()
  page.get_by_role('heading',name='Paths and files').wait_for()
  page.get_by_role('button',name='chmod',exact=True).click()
  assert page.get_by_role('button',name='Mark complete').is_disabled()
  page.get_by_role('button',name='pwd',exact=True).click();page.get_by_role('button',name='Mark complete').click()
  page.get_by_role('button',name='Lesson completed ✓').wait_for()
  page.reload();page.get_by_role('button',name='Lesson completed ✓').wait_for()
  overflow();page.screenshot(path=str(out/f'AarohLearn-lesson-{width}.png'),full_page=True)
  page.goto(url)
  page.get_by_role('link',name='Resume lesson').click()
  page.get_by_role('heading',name='Permissions').wait_for()
  page.goto(url+'/explore?view=progress')
  expect(page.get_by_role('status')).to_have_text('1 learning path')
  page.get_by_label("Learning goal").select_option("DevOps")
  page.get_by_label("Available minutes").select_option("10")
  expect(page.get_by_text("10 of 10 estimated minutes")).to_be_visible()
  expect(page.get_by_role("link",name="Permissions",exact=True)).to_have_attribute("href","/learn/linux-devops?lesson=2")
  page.screenshot(path=str(out/f'AarohLearn-plan-{width}.png'),full_page=True)
  overflow()
  page.goto(url+'/learn/linux-devops?lesson=4')
  page.get_by_label("Working directory").select_option("/tmp")
  expect(page.get_by_text("Wrong or missing service log")).to_be_visible()
  page.get_by_label("Log path").select_option("/srv/payments/logs/app.log")
  expect(page.get_by_text("Correct service log")).to_be_visible();overflow()
  page.goto(url+'/learn/web-development?lesson=4')
  expect(page.get_by_text("3 columns · Horizontal overflow")).to_be_visible()
  page.get_by_label("Layout").select_option("auto")
  expect(page.get_by_text("2 columns · Fits the simulated container")).to_be_visible();overflow()
  page.goto(url+'/learn/data-foundations?lesson=4')
  page.get_by_label("Status",exact=True).select_option("active")
  page.get_by_label("Minimum score").select_option("70")
  page.get_by_label("Order",exact=True).select_option("desc")
  expect(page.get_by_text("2 matching rows · Target query matched")).to_be_visible()
  expect(page.locator(".al-lab-table tbody tr")).to_have_count(2)
  expect(page.locator(".al-lab-table tbody tr").first).to_have_text("AshaYes82")
  overflow();page.screenshot(path=str(out/f'AarohLearn-sql-lab-{width}.png'),full_page=True)
  page.goto(url+'/support');page.get_by_label('Ask Aaroh Assist').fill('what is chmod?')
  page.get_by_role('button',name='Send').click()
  page.get_by_text('Linux & DevOps Foundations — Permissions',exact=True).wait_for()
  page.get_by_label('Ask Aaroh Assist').fill('quantum quasar galactic unicorn')
  page.get_by_role('button',name='Send').click()
  page.get_by_text('I’m not sure',exact=True).wait_for()
  assert page.locator(".al-chat").evaluate("(e) => e.scrollTop + e.clientHeight >= e.scrollHeight - 2"), "chat did not scroll to latest answer"
  overflow();page.screenshot(path=str(out/f'AarohLearn-support-{width}.png'),full_page=True)
  assert not errors, errors
  print(width,height,'PASS home/catalog/filter/quiz/progress/reload/plan/3 labs/assistant/abstain/no-overflow/no-page-error; blocked external origins',sorted(set(external)))
  context.close()
 browser.close()
server.shutdown()
