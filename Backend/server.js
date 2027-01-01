/* AarohLearn API. Start listening only after the database and account indexes are ready. */
require("dotenv").config({quiet:true});
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("node:path");
const swaggerJSDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

function configuration(env) {
  const host = env.HOST || "0.0.0.0";
  const rawPort = env.PORT || "5000";
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port < 1 || port > 65535) throw Error("Invalid port");
  if (typeof env.MONGO_URI !== "string" || !/^mongodb(?:\+srv)?:\/\//.test(env.MONGO_URI)) throw Error("Missing database URI");
  const dev = env.NODE_ENV !== "production" && env.AAROH_DEV_COOKIE === "1" && host === "127.0.0.1";
  if (env.AAROH_DEV_COOKIE === "1" && !dev) throw Error("Invalid development cookie configuration");
  const origins = new Set(["https://educatsy.vercel.app"]);
  for (const input of (env.FRONTEND_ORIGINS || "").split(",").map(x=>x.trim()).filter(Boolean)) {
    const parsed = new URL(input);
    const local = dev && parsed.protocol === "http:" && ["localhost","127.0.0.1"].includes(parsed.hostname);
    if (input !== parsed.origin || (parsed.protocol !== "https:" && !local)) throw Error("Invalid frontend origin");
    origins.add(input);
  }
  if (dev) { origins.add("http://localhost:3000"); origins.add("http://127.0.0.1:3000"); }
  return {host,port,mongoURI:env.MONGO_URI,dev,origins};
}

mongoose.set("bufferCommands", false);
// Avoid implicit collection/index creation before the connection is open.
mongoose.set("autoCreate", false);
mongoose.set("autoIndex", false);
const {credentialThrottle,sameOrigin} = require("./lib/request-guards");
const createLearningRouter = require("./routes/learningRoutes");
const createCatalogRouter = require("./routes/catalogRoutes");
const userRoute = require("./routes/userRoutes");
const contactRoute = require("./routes/Contact.router");
const courseRoute = require("./routes/courseRoutes");
const User = require("./models/User");
const Course = require("./models/Course.model");
const Contact = require("./models/Contact.model");

function createApp({origins,dev}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({origin:Array.from(origins),methods:["GET","POST","HEAD","OPTIONS"],credentials:true}));
  app.get("/livez", (_req,res)=>res.set("Cache-Control","no-store").json({status:"alive"}));
  async function readiness(_req,res,legacy) {
    res.set("Cache-Control","no-store");
    try {
      if (mongoose.connection.readyState !== 1) throw Error("Unavailable");
      await mongoose.connection.db.command({ping:1},{timeoutMS:2000});
      if (legacy) return res.send("Api is running.....");
      return res.json({status:"ready"});
    } catch { return res.status(503).set("Retry-After","2").json({status:"unavailable"}); }
  }
  app.get("/healthz",(req,res)=>readiness(req,res,false));
  app.get("/",(req,res)=>readiness(req,res,true));
  app.use("/api",(_req,res,next)=>{
    // Never queue writes while the DB is disconnected. Driver selection/socket
    // deadlines handle failures between this check and the actual operation.
    if (mongoose.connection.readyState !== 1) return res.status(503).set("Cache-Control","no-store").set("Retry-After","2").json({message:"Database unavailable. Try again later."});
    next();
  });
  app.use(express.json({limit:"16kb"}));
  app.use(express.urlencoded({extended:false,limit:"16kb"}));
  app.use(express.static(path.join(__dirname,"public")));
  const spec = swaggerJSDoc({definition:{openapi:"3.0.0",info:{title:"AarohLearn API",version:"1.0.0",description:"Learning platform API"},servers:[{url:"/"}]},apis:[path.join(__dirname,"routes","*.js")]});
  app.use("/api-docs",swaggerUi.serve,swaggerUi.setup(spec));
  const throttle = credentialThrottle();
  app.use("/api/learning",createLearningRouter({origins,dev,throttle}));
  app.use(["/api/user/login","/api/user/signup","/api/user/change-password"],sameOrigin(origins),throttle);
  app.use("/api/user",userRoute);
  app.post("/api/form/contact",sameOrigin(origins),credentialThrottle({max:5,total:120}));
  app.use("/api/form",contactRoute);
  app.use("/api/course",courseRoute);
  app.use("/api/catalog",createCatalogRouter({dev}));
  app.use("/api",(_req,res)=>res.status(404).json({message:"Not found"}));
  app.use((err,_req,res,_next)=>res.status(err.type==="entity.too.large"?413:400).json({message:"Invalid request"}));
  app.use("*",(_req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
  return app;
}

async function start() {
  const config = configuration(process.env);
  await mongoose.connect(config.mongoURI,{serverSelectionTimeoutMS:5000,connectTimeoutMS:5000,socketTimeoutMS:8000,heartbeatFrequencyMS:1000,maxPoolSize:15});
  await Promise.all([User,Course,Contact].map(async model=>{
    await model.createCollection();
    await model.createIndexes();
  }));
  const app=createApp(config);
  const server=await new Promise((resolve,reject)=>{
    const s=app.listen(config.port,config.host,()=>resolve(s));
    s.once("error",reject);
  });
  server.requestTimeout=15000;
  server.headersTimeout=10000;
  console.log("Server listening");
  let draining=false;
  async function shutdown() {
    if (draining) return;
    draining=true;
    const deadline=setTimeout(()=>{server.closeAllConnections();process.exit(1);},12000);
    deadline.unref();
    try {
      const closing=new Promise(resolve=>server.close(resolve));
      server.closeIdleConnections();
      await closing;
      await mongoose.disconnect();
      clearTimeout(deadline);
      process.exit(0);
    } catch {process.exit(1);}
  }
  process.once("SIGTERM",shutdown);
  process.once("SIGINT",shutdown);
}
if (require.main === module) start().catch(async()=>{
  console.error("Server initialization failed");
  try {await mongoose.disconnect();} finally {process.exit(1);}
});
module.exports={configuration,createApp};
