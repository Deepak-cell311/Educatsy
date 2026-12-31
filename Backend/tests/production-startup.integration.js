const {test}=require("node:test");
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const {mkdtempSync,rmSync,mkdirSync}=require("node:fs");
const {join}=require("node:path");
const {tmpdir}=require("node:os");
const {once}=require("node:events");
const {setTimeout:delay}=require("node:timers/promises");
const {configuration}=require("../server");
const mongo=process.env.AAROH_QA_MONGOD;
if(process.env.AAROH_DISPOSABLE_TEST!=="yes"||!mongo)throw Error("Explicit disposable Mongo executable required");
const base="http://127.0.0.1:5019";
const uri="mongodb://127.0.0.1:27039/aaroh_startup_disposable";
const origin="https://qa.example.invalid";
const env={PATH:process.env.PATH,NODE_ENV:"production",HOST:"127.0.0.1",PORT:"5019",MONGO_URI:uri,FRONTEND_ORIGINS:origin};
const children=[];
const launch=(file,args,extra={})=>{
  const child=spawn(file,args,{...extra,stdio:["ignore","pipe","pipe"]});children.push(child);
  let output="";for(const stream of [child.stdout,child.stderr])stream.on("data",chunk=>{output=(output+chunk).slice(-16000)});
  child.output=()=>output;
  return child;
};
async function stop(child,signal="SIGTERM"){
  if(child.exitCode!==null||child.signalCode!==null)return;
  const exited=once(child,"exit");child.kill(signal);await exited;
}
async function response(path,options={}){
  return fetch(base+path,{...options,signal:AbortSignal.timeout(6500)});
}
async function until(test,timeout=25000){
  const end=Date.now()+timeout;
  do{try{if(await test())return;}catch{}await delay(250);}while(Date.now()<end);
  assert.fail("Expected readiness state not reached");
}
test("production configuration, startup, database outage/recovery and graceful stop", {timeout:100000},async t=>{
  const dir=mkdtempSync(join(tmpdir(),"aaroh-startup-"));
  t.after(async()=>{for(const c of children.reverse())await stop(c,"SIGKILL");rmSync(dir,{recursive:true,force:true})});
  const config=configuration(env);
  assert(config.origins.has(origin));assert(config.origins.has("https://educatsy.vercel.app"));assert.equal(config.dev,false);
  for(const patch of [{PORT:"65536"},{PORT:"2e3"},{MONGO_URI:""},{FRONTEND_ORIGINS:"https://qa.example.invalid/path"},{FRONTEND_ORIGINS:"http://localhost:3000"},{AAROH_DEV_COOKIE:"1"}])assert.throws(()=>configuration({...env,...patch}));
  let server=launch(process.execPath,["server.js"],{env:{...env,MONGO_URI:""}});
  assert.equal((await once(server,"exit"))[0],1);
  assert.match(server.output(),/Server initialization failed/);
  server=launch(process.execPath,["server.js"],{env});
  await delay(1000);
  await assert.rejects(()=>response("/livez"));
  assert.equal((await once(server,"exit"))[0],1);
  assert.match(server.output(),/Server initialization failed/);
  const db=join(dir,"db");mkdirSync(db);
  const bootMongo=()=>launch(mongo,["--dbpath",db,"--bind_ip","127.0.0.1","--port","27039","--nounixsocket","--setParameter","diagnosticDataCollectionEnabled=false","--logpath",join(dir,"mongo.log")]);
  let database=bootMongo();
  server=launch(process.execPath,["server.js"],{env});
  await until(async()=>(await response("/healthz")).status===200);
  const live=await response("/livez");assert.equal(live.status,200);assert.equal(live.headers.get("cache-control"),"no-store");
  const healthy=await response("/healthz");assert.deepEqual(await healthy.json(),{status:"ready"});assert.equal(healthy.headers.get("cache-control"),"no-store");
  assert.equal(await (await response("/")).text(),"Api is running.....");
  let preflight=await response("/api/user/signup",{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"POST"}});
  assert.equal(preflight.headers.get("access-control-allow-origin"),origin);
  preflight=await response("/api/user/signup",{method:"OPTIONS",headers:{Origin:"https://other.example.invalid","Access-Control-Request-Method":"POST"}});
  assert.equal(preflight.headers.get("access-control-allow-origin"),null);
  const payload={email:"startup-qa@example.invalid",username:"Fictional",password:"Test-Only-Password123!"};
  const signup=await response("/api/user/signup",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(payload)});
  assert.equal(signup.status,200);
  await stop(database);
  await until(async()=>(await response("/healthz")).status===503);
  assert.equal((await response("/livez")).status,200);
  const unavailable=await response("/");assert.equal(unavailable.status,503);assert.equal(unavailable.headers.get("cache-control"),"no-store");
  let failed=await response("/api/catalog");assert.equal(failed.status,503);
  await until(async()=>{failed=await response("/api/user/signup",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({...payload,email:"unavailable@example.invalid"})});return failed.status===503&&failed.headers.get("retry-after")==="2"});
  assert.equal(failed.headers.get("cache-control"),"no-store");
  database=bootMongo();
  await until(async()=>(await response("/healthz")).status===200);
  let login=await response("/api/learning/session",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({email:payload.email,password:payload.password})});
  assert.equal(login.status,200);assert.match(login.headers.get("set-cookie"),/^__Host-aaroh_session=.*Secure/);
  login=await response("/api/user/login",{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify({email:"unavailable@example.invalid",password:payload.password})});
  assert.equal(login.status,400);
  assert(!server.output().includes(payload.email));assert(!server.output().includes(payload.password));
  await stop(server);
  assert.equal(server.exitCode,0);
  await assert.rejects(()=>response("/livez"));
});
