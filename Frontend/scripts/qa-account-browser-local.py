"""Disposable local production build + real Mongo HTTP proxy only."""
import http.server, http.client, threading, os, re, uuid
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
assert os.environ.get("AAROH_DISPOSABLE_TEST") == "yes"
root=Path(__file__).resolve().parents[1]/"build"
assert (root/"index.html").is_file()
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
    def relay(self):
        conn=http.client.HTTPConnection("127.0.0.1",5000,timeout=15)
        n=int(self.headers.get("Content-Length","0"))
        assert n<17000
        headers={k:v for k,v in self.headers.items() if k.lower() not in ("host","connection","accept-encoding")}
        conn.request(self.command,self.path,self.rfile.read(n) if n else None,headers)
        res=conn.getresponse();body=res.read()
        self.send_response(res.status)
        for k,v in res.getheaders():
            if k.lower() not in ("content-length","transfer-encoding","connection","date","server"):self.send_header(k,v)
        self.send_header("Content-Length",str(len(body)));self.end_headers();self.wfile.write(body);conn.close()
    def do_GET(self):
        if self.path.startswith("/api/"): return self.relay()
        if re.fullmatch(r"/(?:home|explore|support|login|signup|Courses|forgetPassword|contact|course/[^/]+|learn/[^/]+)(?:\?.*)?",self.path,re.I):self.path="/index.html"
        return super().do_GET()
    def do_POST(self):
        if self.path.startswith("/api/"):return self.relay()
        self.send_error(404)
    def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(("127.0.0.1",3000),Handler)
threading.Thread(target=s.serve_forever,daemon=True).start()
base="http://127.0.0.1:3000"
out=Path(os.environ.get("QA_SCREENSHOTS","/tmp/aaroh-runtime/screens"));out.mkdir(exist_ok=True)
password="Fictional-browser-passphrase12!"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ["QA_CHROMIUM_PATH"],args=["--no-sandbox"])
    for W,H in [(390,844),(1440,900)]:
        email="qa-browser-"+uuid.uuid4().hex+"@example.invalid"
        errors=[]
        def context():
            c=browser.new_context(viewport={"width":W,"height":H})
            c.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base+"/") else r.abort())
            p=c.new_page();p.on("pageerror",lambda e:errors.append(str(e)))
            return c,p
        c,p=context()
        seeded=p.request.get(base+"/api/catalog").json()["courses"]
        fixture=next(row for row in seeded if row["title"]=="Fictional video course")
        missing=next(row for row in seeded if row["title"]=="Fictional unavailable video")
        assert p.request.get(base+"/api/catalog/"+fixture["_id"]+"/video").status==401
        p.goto(base+"/course/"+fixture["_id"])
        expect(p.get_by_role("heading",name="Sign in")).to_be_visible()
        def click_quiz(page,id,choice):
            page.goto(base+"/learn/"+id)
            page.get_by_role("button",name=choice,exact=True).click()
            expect(page.get_by_role("button",name="Mark complete")).to_be_enabled()
            page.get_by_role("button",name="Mark complete").click()
            expect(page.get_by_role("button",name="Lesson completed ✓")).to_be_visible()
        def signin(page):
            page.goto(base+"/login");page.get_by_label("Email",exact=True).fill(email)
            page.get_by_label("Password",exact=True).fill(password);page.get_by_role("button",name="Sign in",exact=True).click()
            expect(page.get_by_role("heading",name="Your learning progress.")).to_be_visible()
        p.goto(base);p.evaluate("localStorage.setItem('Users',JSON.stringify({_id:'forged',email:'forged@example.invalid',username:'Faked'}))")
        p.goto(base+"/Courses")
        expect(p.get_by_role("heading",name="Sign in")).to_be_visible()
        assert p.evaluate("localStorage.getItem('Users')") is None
        p.screenshot(path=str(out/f"signin-{W}.png"),full_page=True)
        click_quiz(p,"linux-devops","pwd")
        p.get_by_role("button",name="Save lesson",exact=True).click()
        expect(p.get_by_role("button",name="Remove saved lesson")).to_be_visible()
        p.goto(base+"/explore?view=progress")
        p.get_by_label("Learning goal").select_option("DevOps")
        p.get_by_label("Available minutes").select_option("10")
        p.get_by_role("button",name="Save study preferences").click()
        expect(p.get_by_text("Study preferences saved.")).to_be_visible()
        p.reload()
        expect(p.get_by_label("Learning goal")).to_have_value("DevOps")
        expect(p.get_by_label("Available minutes")).to_have_value("10")
        p.goto(base+"/signup")
        expect(p.get_by_role("heading",name="Create your account")).to_be_visible()
        p.screenshot(path=str(out/f"signup-{W}.png"),full_page=True)
        p.get_by_label("Full name").fill("Fictional learner")
        p.get_by_label("Email",exact=True).fill(email);p.get_by_label("Password",exact=True).fill(password)
        p.get_by_role("button",name="Create account").click()
        expect(p.get_by_text("Account created. Sign in to continue.")).to_be_visible()
        signin(p)
        expect(p.get_by_text("No started paths yet.",exact=False)).to_be_visible()
        assert p.request.get(base+"/api/learning/session").json()["progress"]=={}
        assert p.request.get(base+"/api/learning/session").json()["bookmarks"]==[]
        expect(p.get_by_label("Learning goal")).to_have_value("Any skill")
        # Wrong answer offers separate practice; no lesson progress is saved by practice.
        p.goto(base+"/learn/data-foundations")
        p.get_by_role("button",name="An arbitrary label",exact=True).click()
        coach=p.get_by_role("region",name="Targeted practice")
        expect(coach).to_be_visible()
        assert coach.locator("h4").evaluate("el=>parseFloat(getComputedStyle(el).fontSize)")>=16
        coach.get_by_role("button",name="A comment",exact=True).click()
        expect(coach.get_by_role("status")).to_contain_text("try this practice question again")
        coach.get_by_role("button",name="A student ID primary key",exact=True).click()
        expect(coach.get_by_role("status")).to_contain_text("regardless of duplicate names")
        expect(p.get_by_role("button",name="Mark complete")).to_be_disabled()
        assert p.request.get(base+"/api/learning/session").json()["progress"]=={}
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.screenshot(path=str(out/f"targeted-practice-{W}.png"),full_page=True)
        click_quiz(p,"data-foundations","Primary key")
        assert p.request.get(base+"/api/learning/session").json()["progress"]=={"data-foundations-0":True}
        p.goto(base+"/learn/data-foundations?lesson=4")
        expect(p.get_by_role("heading",name="Lab: Filter a learner table")).to_be_visible()
        p.get_by_label("Status",exact=True).select_option("active")
        p.get_by_label("Minimum score").select_option("70")
        p.get_by_label("Order",exact=True).select_option("desc")
        expect(p.get_by_text("2 matching rows · Target query matched")).to_be_visible()
        p.get_by_role("button",name="ORDER BY score DESC",exact=True).click()
        p.get_by_role("button",name="Mark complete").click()
        expect(p.get_by_role("button",name="Lesson completed ✓")).to_be_visible()
        expected={"data-foundations-0":True,"data-foundations-3":True}
        assert p.request.get(base+"/api/learning/session").json()["progress"]==expected
        assert all("session" not in k.lower() for k in p.evaluate("Object.keys(localStorage)"))
        assert "aaroh_session_dev" not in p.evaluate("document.cookie")
        p.reload();expect(p.get_by_role("button",name="Lesson completed ✓")).to_be_visible()
        p.goto(base+"/explore?view=progress")
        expect(p.get_by_role("link",name="SQL & Data Fundamentals",exact=True)).to_be_visible()
        expect(p.get_by_role("link",name="Linux & DevOps Foundations",exact=True)).to_have_count(0)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        expect(p.get_by_text("2/12",exact=True)).to_be_visible()
        p.get_by_label("Learning goal").select_option("Data")
        expect(p.get_by_role("link",name="Query filters",exact=True)).to_be_visible()
        expect(p.get_by_role("link",name="Lab: Filter a learner table",exact=True)).to_have_count(0)
        p.get_by_label("Available minutes").select_option("30")
        p.get_by_role("button",name="Save study preferences").click()
        expect(p.get_by_text("Study preferences saved.")).to_be_visible()
        p.goto(base+"/learn/data-foundations?lesson=4")
        p.get_by_role("button",name="Save lesson",exact=True).click()
        expect(p.get_by_role("button",name="Remove saved lesson")).to_be_visible()
        p.goto(base+"/explore?view=progress")
        expect(p.get_by_label("Learning goal")).to_have_value("Data")
        expect(p.get_by_label("Available minutes")).to_have_value("30")
        expect(p.get_by_role("link",name="Lab: Filter a learner table",exact=True)).to_be_visible()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.screenshot(path=str(out/f"account-progress-{W}.png"),full_page=True)
        c2,p2=context();signin(p2)
        expect(p2.get_by_role("link",name="SQL & Data Fundamentals",exact=True)).to_be_visible()
        assert p.request.get(base+"/api/learning/session").status==401
        assert p2.request.get(base+"/api/learning/session").json()["progress"]==expected
        expect(p2.get_by_label("Learning goal")).to_have_value("Data")
        expect(p2.get_by_label("Available minutes")).to_have_value("30")
        saved=p2.get_by_role("link",name="Lab: Filter a learner table",exact=True)
        expect(saved).to_be_visible()
        saved.click()
        p2.get_by_role("button",name="Remove saved lesson").click()
        expect(p2.get_by_role("button",name="Save lesson",exact=True)).to_be_visible()
        assert p2.request.get(base+"/api/learning/session").json()["bookmarks"]==[]
        # Same-origin course read: no fake stats, no external request by default.
        p2.goto(base+"/Courses")
        expect(p2.get_by_role("heading",name="Video courses")).to_be_visible()
        expect(p2.get_by_role("heading",name="Fictional video course")).to_be_visible()
        assert p2.get_by_text("100 Students",exact=True).count()==0
        p2.get_by_label("Search video courses").fill("not-listed")
        expect(p2.get_by_text("No matching video courses.")).to_be_visible()
        p2.get_by_label("Search video courses").fill("Fictional video course")
        expect(p2.get_by_role("link",name="Open course")).to_have_count(1)
        p2.get_by_role("link",name="Open course").click()
        expect(p2.get_by_role("heading",name="Fictional video course")).to_be_visible()
        expect(p2.locator("iframe")).to_have_count(0)
        p2.get_by_role("button",name="Load video").click()
        expect(p2.locator("iframe")).to_have_attribute("src","https://www.youtube-nocookie.com/embed/qaVideo0001")
        # Context-level network deny means no external content was actually fetched.
        assert p2.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p2.goto(base+"/course/"+missing["_id"])
        expect(p2.get_by_text("No valid video is configured for this course.")).to_be_visible()
        p2.goto(base+"/Contact")
        expect(p2.get_by_role("heading",name="Contact support")).to_be_visible()
        expect(p2.get_by_label("Email",exact=True)).to_have_value(email)
        p2.get_by_label("Message").fill("Fictional browser support request")
        with p2.expect_response(lambda r:r.request.method=="POST" and r.url==base+"/api/form/contact") as sent:
            p2.get_by_role("button",name="Record support message").click()
        assert sent.value.status==200 and sent.value.json()["recorded"] is True
        expect(p2.get_by_role("status")).to_contain_text("Message recorded")
        expect(p2.get_by_label("Message")).to_have_value("")
        assert p2.evaluate("document.documentElement.scrollWidth<=innerWidth")
        # Guest cannot use the new course player endpoint after server logout.
        old=c2.cookies()
        if W==390:p2.get_by_role("button",name="Open navigation").click()
        p2.get_by_role("button",name="Sign out",exact=True).click()
        expect(p2.get_by_role("heading",name="Sign in")).to_be_visible()
        assert p2.request.get(base+"/api/learning/session").status==401
        c2.add_cookies(old)
        assert p2.request.get(base+"/api/learning/session").status==401
        assert p2.request.get(base+"/api/catalog/"+fixture["_id"]+"/video").status==401
        assert not errors,errors
        print(f"PASS {W}x{H} real guest separation, signup/login, server progress, study preferences and bookmarks, new lab, same-origin course/search/video gate, stored contact, reload/new context, token revocation, logout, no page errors",flush=True)
        c.close();c2.close()
    browser.close()
s.shutdown()
