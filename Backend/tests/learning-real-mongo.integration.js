const {test} = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const User = require("../models/User");
const origin = "http://127.0.0.1:3000";
const base = "http://127.0.0.1:5000";
const db = "mongodb://127.0.0.1:27029/aaroh_disposable_qa";
if (process.env.AAROH_DISPOSABLE_TEST !== "yes" || process.env.MONGO_URI !== db) throw Error("Requires explicit isolated loopback test database");
const suffix=crypto.randomBytes(8).toString("hex");
const a="qa-a-"+suffix+"@example.invalid", b="qa-b-"+suffix+"@example.invalid";
const password="Synthetic-local-passphrase12!", next="Synthetic-updated-passphrase12!";
async function request(path,{body,cookie,requestOrigin=origin,mime="application/json"}={}) {
  const headers = {};
  if(cookie)headers.Cookie=cookie;
  if(body!==undefined){headers.Origin=requestOrigin;headers["Content-Type"]=mime;}
  const res=await fetch(base+"/api/"+path,{method:body===undefined?"GET":"POST",headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
  const response=await res.json();
  return {status:res.status,data:response,cookie:res.headers.get("set-cookie"),cache:res.headers.get("cache-control"),retry:res.headers.get("retry-after")};
}
const signup = email => request("user/signup",{body:{username:"Fictional learner",email,password}});
const signIn = (email,p=password)=>request("learning/session",{body:{email,password:p}});
const pair = response => response.cookie.split(";")[0];
const save=(c,body)=>request("learning/progress",{cookie:c,body});
test("real HTTP + Mongo learning account/session boundary",async t=>{
  await mongoose.connect(db,{serverSelectionTimeoutMS:5000});
  t.after(()=>mongoose.disconnect());
  let ca,cb,courseId;
  await t.test("signup; reject unauthenticated or forged session",async()=>{
    for(const email of [a,b]) {const r=await signup(email);assert.equal(r.status,200);assert.deepEqual(Object.keys(r.data.user).sort(),["_id","email","username"]);}
    assert.equal((await request("learning/session")).status,401);
    assert.equal((await save("aaroh_session_dev="+"a".repeat(64),{courseId:"linux-devops",lessonIndex:0,choice:0,userId:"forged"})).status,401);
  });
  await t.test("CSRF origin and content-type guard, login opaque cookie and hash-only database",async()=>{
    assert.equal((await request("learning/session",{body:{email:a,password},requestOrigin:"https://not-allowed.example.invalid"})).status,403);
    assert.equal((await request("learning/session",{body:{email:a,password},mime:"text/plain"})).status,415);
    const response=await signIn(a);
    assert.equal(response.status,200);assert.match(response.cookie,/HttpOnly/);assert.match(response.cookie,/SameSite=Strict/);assert.match(response.cookie,/Path=\//);assert.equal(response.cache,"no-store");
    ca=pair(response);
    assert.deepEqual(Object.keys(response.data.user).sort(),["_id","email","username"]);assert.deepEqual(response.data.progress,{});
    const token=ca.split("=")[1];assert.match(token,/^[a-f0-9]{64}$/);
    const raw=await User.findOne({email:a}).lean();
    assert.equal(raw.sessionDigest,crypto.createHash("sha256").update(token).digest("hex"));assert.notEqual(raw.sessionDigest,token);
    assert.equal((await request("learning/session",{cookie:ca+"; "+ca})).status,401);
  });
  await t.test("quiz answer, known course/index and server-owned identity",async()=>{
    for(const body of [{courseId:"linux-devops",lessonIndex:0,choice:1},{courseId:"fake",lessonIndex:0,choice:0},{courseId:"linux-devops",lessonIndex:1000,choice:0},{courseId:{},lessonIndex:0,choice:0}])
      assert.equal((await save(ca,body)).status,422);
    const bId=(await User.findOne({email:b}))._id.toString();
    const result=await save(ca,{courseId:"linux-devops",lessonIndex:0,choice:0,userId:bId});
    assert.equal(result.status,200);assert.deepEqual(result.data.progress,{"linux-devops-0":true});
    const response=await signIn(b);cb=pair(response);assert.deepEqual(response.data.progress,{});
    assert.deepEqual((await request("learning/session",{cookie:cb})).data.progress,{});
  });
  await t.test("concurrent and repeated completions are atomic and isolated",async()=>{
    const responses=await Promise.all([save(ca,{courseId:"linux-devops",lessonIndex:1,choice:1}),save(ca,{courseId:"linux-devops",lessonIndex:2,choice:2}),save(ca,{courseId:"linux-devops",lessonIndex:1,choice:1})]);
    assert(responses.every(r=>r.status===200));
    assert.deepEqual(Object.keys((await request("learning/session",{cookie:ca})).data.progress).sort(),["linux-devops-0","linux-devops-1","linux-devops-2"]);
    assert.equal((await User.findOne({email:a})).learningCompleted.length,3);
    assert.deepEqual((await request("learning/session",{cookie:cb})).data.progress,{});
    assert.equal((await request("learning/progress",{body:{courseId:"data-foundations",lessonIndex:0,choice:0},cookie:ca,requestOrigin:"https://evil.example.invalid"})).status,403);
  });
  await t.test("study preferences and bookmarks validated, scoped and idempotent",async()=>{
    const pref=(cookie,body,opts={})=>request("learning/preferences",{cookie,body,...opts});
    const mark=(cookie,body,opts={})=>request("learning/bookmarks",{cookie,body,...opts});
    const pick={courseId:"data-foundations",lessonIndex:2,saved:true};
    assert.equal((await pref(undefined,{goal:"Data",minutes:10})).status,401);
    assert.equal((await mark(undefined,pick)).status,401);
    assert.equal((await pref(ca,{goal:"Data",minutes:10,userId:"other"})).status,422);
    assert.equal((await pref(ca,{goal:"Data",minutes:"10"})).status,422);
    assert.equal((await pref(ca,{goal:"Unknown",minutes:10})).status,422);
    assert.equal((await mark(ca,{...pick,lessonIndex:4})).status,422);
    assert.equal((await mark(ca,{...pick,saved:"true"})).status,422);
    assert.equal((await mark(ca,{...pick,userId:"other"})).status,422);
    assert.equal((await pref(ca,{goal:"Data",minutes:10},{requestOrigin:"https://foreign.example.invalid"})).status,403);
    assert.deepEqual((await pref(ca,{goal:"Data",minutes:10})).data.preferences,{goal:"Data",minutes:10});
    const results=await Promise.all([mark(ca,pick),mark(ca,pick),mark(ca,{courseId:"linux-devops",lessonIndex:0,saved:true})]);
    assert(results.every(r=>r.status===200));
    const accountA=(await request("learning/session",{cookie:ca})).data;
    assert.deepEqual(accountA.preferences,{goal:"Data",minutes:10});
    assert.deepEqual(accountA.bookmarks.sort(),["data-foundations-2","linux-devops-0"]);
    const accountB=(await request("learning/session",{cookie:cb})).data;
    assert.deepEqual(accountB.preferences,{goal:"Any skill",minutes:20});assert.deepEqual(accountB.bookmarks,[]);
    assert.deepEqual((await mark(ca,{...pick,saved:false})).data.bookmarks,["linux-devops-0"]);
    assert.deepEqual((await mark(ca,{...pick,saved:false})).data.bookmarks,["linux-devops-0"]);
  });
  await t.test("new login rotates old token; old token cannot mutate; durable progress resumes",async()=>{
    const old=ca;const response=await signIn(a);ca=pair(response);assert.notEqual(ca,old);
    assert.deepEqual(response.data.preferences,{goal:"Data",minutes:10});assert.deepEqual(response.data.bookmarks,["linux-devops-0"]);assert.equal(Object.keys(response.data.progress).length,3);assert.equal((await request("learning/session",{cookie:old})).status,401);
    assert.equal((await save(old,{courseId:"data-foundations",lessonIndex:0,choice:0})).status,401);
    assert.equal((await request("learning/preferences",{cookie:old,body:{goal:"Development",minutes:5}})).status,401);
    assert.equal((await request("learning/bookmarks",{cookie:old,body:{courseId:"linux-devops",lessonIndex:0,saved:false}})).status,401);
  });
  await t.test("password change invalidates session; retired reset never changes credentials",async()=>{
    assert.equal((await request("user/reset-password",{body:{email:a,newPassword:next}})).status,410);
    assert.equal((await request("user/change-password",{body:{email:a,currentPassword:password,newPassword:next}})).status,200);
    assert.equal((await request("learning/session",{cookie:ca})).status,401);
    assert.equal((await signIn(a)).status,400);
    const response=await signIn(a,next);ca=pair(response);assert.equal(Object.keys(response.data.progress).length,3);
  });
  await t.test("appended lab answers are known, wrong answers rejected and old progress remains intact",async()=>{
    for(const [courseId,choice] of [["linux-devops",1],["web-development",2],["data-foundations",0]]) {
      assert.equal((await save(ca,{courseId,lessonIndex:3,choice:(choice+1)%3})).status,422);
      assert.equal((await save(ca,{courseId,lessonIndex:4,choice})).status,422);
      assert.equal((await save(ca,{courseId,lessonIndex:3,choice})).status,200);
    }
    assert.deepEqual(Object.keys((await request("learning/session",{cookie:ca})).data.progress).sort(),["data-foundations-3","linux-devops-0","linux-devops-1","linux-devops-2","linux-devops-3","web-development-3"]);
    assert.deepEqual((await request("learning/session",{cookie:cb})).data.progress,{});
  });

  await t.test("legacy catalog compatibility; explicit bounded metadata and session-only new video endpoint",async()=>{
    const Course=require("../models/Course.model");
    const fixture={name:"QA course",title:"Fictional video course",category:"QA learning",price:"0",image:"https://example.invalid/fictional.png",videoId:"qaVideo0001"};
    const good=await Course.collection.insertOne({...fixture,internalNote:"fictional private metadata"});
    const bad=await Course.create({...fixture,title:"Fictional unavailable video",videoId:"https://example.invalid/not-an-id"});
    courseId=String(good.insertedId);
    const result=await request("catalog");
    assert.equal(result.status,200);assert.equal(result.cache,"no-store");assert.equal(result.data.courses.length,2);
    assert.deepEqual(Object.keys(result.data.courses[0]).sort(),["_id","category","name","title"]);
    const legacy=await request("course");
    assert.equal(legacy.status,200);assert.equal(legacy.data.find(c=>c._id===courseId).videoId,fixture.videoId);
    assert.equal(legacy.data.find(c=>c._id===courseId).internalNote,undefined);
    assert.equal((await request("course/"+courseId)).data.videoId,fixture.videoId);
    assert.equal((await request("course/invalid")).status,400);
    assert.equal((await request("course/"+new mongoose.Types.ObjectId())).status,404);
    const path="catalog/"+courseId+"/video";
    assert.equal((await request("catalog?limit=10000")).status,400);
    assert.equal((await request(path)).status,401);
    assert.equal((await request(path,{cookie:"aaroh_session_dev="+"a".repeat(64)})).status,401);
    assert.equal((await request(path,{cookie:ca+"; "+ca})).status,401);
    const signed=await request(path,{cookie:ca});
    assert.equal(signed.status,200);assert.equal(signed.cache,"no-store");
    assert.deepEqual(signed.data,{course:{_id:courseId,name:fixture.name,title:fixture.title,category:fixture.category},videoId:fixture.videoId});
    assert.equal((await request("catalog/"+String(bad._id)+"/video",{cookie:ca})).data.videoId,null);
    assert.equal((await request(path+"?userId=other",{cookie:ca})).status,400);
    assert.equal((await request("catalog/invalid/video",{cookie:ca})).status,400);
    assert.equal((await request("catalog/"+new mongoose.Types.ObjectId()+"/video",{cookie:ca})).status,404);
    // Bounded reads fail explicitly, rather than silently truncating or returning all documents.
    const extras=await Course.insertMany(Array.from({length:100},(_,i)=>({...fixture,title:"Bound test "+i})));
    assert.equal((await request("catalog")).status,503);
    assert.equal((await request("course")).status,503);
    await Course.deleteMany({_id:{$in:extras.map(x=>x._id)}});
    assert.equal((await request("catalog")).data.courses.length,2);
  });
  await t.test("contact message explicit validation, origin/content type, persisted fields and separate limit",async()=>{
    const Contact=require("../models/Contact.model");
    const body={username:" Fictional contact ",email:"qa-contact-"+suffix+"@example.invalid",message:" Fictional support message "};
    const route="form/contact";
    assert.equal((await request(route,{body,requestOrigin:"https://foreign.example.invalid"})).status,403);
    assert.equal((await request(route,{body,mime:"text/plain"})).status,415);
    assert.equal((await request(route,{body:{...body,extra:"untrusted"}})).status,400);
    assert.equal((await request(route,{body:{...body,email:"invalid"}})).status,400);
    assert.equal((await request(route,{body:{...body,username:{"$ne":""}}})).status,400);
    assert.equal((await request(route,{body:{...body,message:"x".repeat(2001)}})).status,400);
    const result=await request(route,{body});
    assert.equal(result.status,200);assert.equal(result.data.recorded,true);assert.equal(result.cache,"no-store");
    const stored=await Contact.findOne({email:body.email}).lean();
    assert.equal(stored.username,"Fictional contact");assert.equal(stored.message,"Fictional support message");
    assert.deepEqual(Object.keys(stored).sort(),["__v","_id","createdAt","email","message","updatedAt","username"]);
    assert.equal(await Contact.countDocuments({email:body.email}),1);
    // Invalid same-email requests consumed three of the five allowed attempts.
    assert.equal((await request(route,{body})).status,200);
    const rejected=await request(route,{body});
    assert.equal(rejected.status,429);assert(Number(rejected.retry)>0);
    assert.equal(await Contact.countDocuments({email:body.email}),2);
  });

  await t.test("expired token fails; logout clears cookie and revokes previously supplied token",async()=>{
    await User.updateOne({email:a},{$set:{sessionExpiresAt:new Date(Date.now()-1000)}});
    assert.equal((await request("learning/session",{cookie:ca})).status,401);
    assert.equal((await request("catalog/"+courseId+"/video",{cookie:ca})).status,401);
    assert.equal((await save(ca,{courseId:"data-foundations",lessonIndex:0,choice:0})).status,401);
    const response=await request("learning/logout",{cookie:cb,body:{}});assert.equal(response.status,200);assert.match(response.cookie,/Expires=Thu, 01 Jan 1970/);
    assert.equal((await request("learning/session",{cookie:cb})).status,401);
    assert.equal((await request("catalog/"+courseId+"/video",{cookie:cb})).status,401);
    assert.equal((await User.findOne({email:b})).sessionDigest,undefined);
  });
  await t.test("legacy and new credential endpoints share bounded throttling",async()=>{
    const email="throttle-"+suffix+"@example.invalid";
    for(let i=0;i<20;i++)assert.equal((await request(i%2?"learning/session":"user/login",{body:{email,password:"wrong"}})).status,400);
    const r=await request("learning/session",{body:{email,password:"wrong"}});
    assert.equal(r.status,429);assert(Number(r.retry)>0);
  });
});
