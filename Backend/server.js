/* LMS Server */

require('dotenv').config()
const express = require("express");
const mongoose = require("mongoose");
const app = express();
const cors = require("cors");
const path = require("path");
const swaggerJSDoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(express.static(path.join(__dirname, "public")));

const swaggerOptions={
  definition:{openapi:"3.0.0",
  info:{
    title:"Sample API with swagger",
    version:"1.0.0",
    description:"Swagger intigration with Node.js"
  },
  servers:[{
    url:`https://educatsy-3rtz.onrender.com/`
  }]},
  apis:["./routes/*.js"]
};

const swaggerspec= swaggerJSDoc(swaggerOptions);

app.use("/api-docs",swaggerUi.serve,swaggerUi.setup(swaggerspec));
/* ROUTES */

const userRoute = require("./routes/userRoutes"); // importing signup from the userRoute
const contactRoute = require('./routes/Contact.router')
const courseRoute = require('./routes/courseRoutes');
const { title } = require("process");
const { version } = require("os");

const { credentialThrottle, sameOrigin } = require("./lib/request-guards");
const createLearningRouter = require("./routes/learningRoutes");
const createCatalogRouter = require("./routes/catalogRoutes");
const host = process.env.HOST || "0.0.0.0";
const dev = process.env.NODE_ENV !== "production" && process.env.AAROH_DEV_COOKIE === "1" && host === "127.0.0.1";
if (process.env.AAROH_DEV_COOKIE === "1" && !dev) throw new Error("Development cookie requires loopback non-production server");
const origins = new Set(["https://educatsy.vercel.app", ...(process.env.FRONTEND_ORIGINS || "").split(",").map(x=>x.trim()).filter(Boolean)]);
if (dev) { origins.add("http://localhost:3000"); origins.add("http://127.0.0.1:3000"); }
app.use(cors({ origin: Array.from(origins), methods: ["GET","POST","HEAD","OPTIONS"], credentials:true }));
const throttle = credentialThrottle();
app.use("/api/learning",createLearningRouter({origins,dev,throttle}));
// Legacy credentials remain compatible with the old deployed UI; mutations are
// same-origin allowlisted and all expensive credential checks share the limiter.
app.use(["/api/user/login","/api/user/signup","/api/user/change-password"],sameOrigin(origins),throttle);

/* MongoDB setup */
const mongoURI = process.env.MONGO_URI 

try {
  mongoose
    .connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
    })
    .then(async () => {
      await require("./models/User").init();
      console.log("Connected to MongoDB");
      app.listen(Number(process.env.PORT || 5000), host, () => console.log("Server listening"));
    })
    .catch((err) => {
      console.error("Could not initialize database")
      process.exit(1)
    });

} catch (err) {
  console.error("Server initialization failed"); process.exit(1)
}

app.get("/", (req, res) => {
  res.send("Api is running.....");
});
app.use((req, res, next) => {
  // Do not log credentials, tokens, bodies, or query strings.
  next();
});
app.use("/api/user", userRoute); // /user/signup -----> signup is comming from the user controller
app.post("/api/form/contact", sameOrigin(origins), credentialThrottle({max:5,total:120}));
app.use("/api/form", contactRoute);
app.use("/api/course", courseRoute);
app.use("/api/catalog", createCatalogRouter({dev}));
app.use("/api", (_req,res)=>res.status(404).json({message:"Not found"}));
app.use((err,_req,res,_next)=>res.status(err.type==="entity.too.large"?413:400).json({message:"Invalid request"}));
app.use('*', (req, res) => {res.sendFile(path.join(__dirname, 'public', 'index.html'))});
