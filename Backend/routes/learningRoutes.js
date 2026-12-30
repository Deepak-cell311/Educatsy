const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { account,progress,preferences,bookmarks,sessionFilter,issueSession,clearSessionCookie } = require("../lib/session");
const { sameOrigin } = require("../lib/request-guards");
// Stable starter course/lesson indexes. This public practice quiz isn't an exam;
// the server checks the submitted choice and only stores known completion keys.
const answers = Object.freeze({
  "linux-devops": Object.freeze([0,1,2,1]),
  "web-development": Object.freeze([1,0,2,2]),
  "data-foundations": Object.freeze([0,1,2,0])
});
const dummyHash = bcrypt.hashSync("unused-session-dummy-comparison",10);
module.exports = function learningRoutes({origins,dev,throttle}) {
  const router = express.Router();
  router.use(sameOrigin(origins));
  const wrap = fn => async (req,res) => {
    try { await fn(req,res); }
    catch { res.status(503).json({message:"Account service unavailable. Try again later."}); }
  };
  const unauthorized = res => res.status(401).json({message:"Sign in required"});
  router.post("/session",throttle,wrap(async (req,res)=>{
    const {email,password} = req.body || {};
    if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" || !password || Buffer.byteLength(password,"utf8") > 72) {
      return res.status(400).json({message:"Invalid credentials"});
    }
    const user = await User.findOne({email});
    const matches = await bcrypt.compare(password,user ? user.password : dummyHash);
    if (!user || !matches) return res.status(400).json({message:"Invalid credentials"});
    const result = await issueSession(user,res,dev);
    if (!result) return res.status(400).json({message:"Invalid credentials"});
    res.json(result);
  }));
  router.get("/session",wrap(async (req,res)=>{
    const filter = sessionFilter(req,dev);
    const user = filter && await User.findOne(filter);
    if (!user) return unauthorized(res);
    res.json(account(user));
  }));
  router.post("/logout",wrap(async (req,res)=>{
    const filter = sessionFilter(req,dev);
    if (filter) await User.updateOne(filter,{$unset:{sessionDigest:1,sessionExpiresAt:1}});
    clearSessionCookie(res,dev);
    res.json({message:"Signed out"});
  }));
  router.post("/progress",wrap(async(req,res)=>{
    const filter = sessionFilter(req,dev);
    if (!filter) return unauthorized(res);
    const {courseId,lessonIndex,choice} = req.body || {};
    if (typeof courseId !== "string" || !Object.hasOwn(answers,courseId) ||
        !Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= answers[courseId].length ||
        !Number.isInteger(choice) || choice !== answers[courseId][lessonIndex]) {
      return res.status(422).json({message:"Complete a valid knowledge check first."});
    }
    // Identity and expiry are checked in the same atomic update. No client account ID is used.
    const user = await User.findOneAndUpdate(filter,{$addToSet:{learningCompleted:courseId+"-"+lessonIndex}},{new:true});
    if (!user) return unauthorized(res);
    res.json({progress:progress(user)});
  }));
  router.post("/preferences",wrap(async(req,res)=>{
    const filter = sessionFilter(req,dev);
    if (!filter) return unauthorized(res);
    const {goal,minutes} = req.body || {};
    if (Object.keys(req.body || {}).length !== 2 || !["Any skill","DevOps","Development","Data"].includes(goal) || ![5,10,20,30].includes(minutes)) {
      return res.status(422).json({message:"Choose a supported goal and time."});
    }
    const user = await User.findOneAndUpdate(filter,{$set:{studyGoal:goal,studyMinutes:minutes}},{new:true,runValidators:true});
    if (!user) return unauthorized(res);
    res.json({preferences:preferences(user)});
  }));
  router.post("/bookmarks",wrap(async(req,res)=>{
    const filter = sessionFilter(req,dev);
    if (!filter) return unauthorized(res);
    const {courseId,lessonIndex,saved} = req.body || {};
    if (Object.keys(req.body || {}).length !== 3 || typeof courseId !== "string" || !Object.hasOwn(answers,courseId) ||
        !Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= answers[courseId].length || typeof saved !== "boolean") {
      return res.status(422).json({message:"Choose a known lesson and save or remove it."});
    }
    const key = courseId+"-"+lessonIndex;
    // At most one entry per known lesson. Repeated requests are idempotent.
    const update = saved ? {$addToSet:{savedLessons:key}} : {$pull:{savedLessons:key}};
    const user = await User.findOneAndUpdate(filter,update,{new:true});
    if (!user) return unauthorized(res);
    res.json({bookmarks:bookmarks(user)});
  }));
  return router;
};
