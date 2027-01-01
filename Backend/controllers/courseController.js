const Course = require("../models/Course.model");
const User = require("../models/User");
const {sessionFilter}=require("../lib/session");
const MAX_COURSES=100;
const metadataFields="_id name title category";
const legacyFields=metadataFields+" price image videoId createdAt updatedAt";
const validId=id=>typeof id==="string"&&/^[a-f0-9]{24}$/i.test(id);
const validVideo=id=>typeof id==="string"&&/^[A-Za-z0-9_-]{11}$/.test(id);
const text=(value,max)=>typeof value==="string"?value.trim().slice(0,max):"";
const metadata=c=>({_id:String(c._id),name:text(c.name,120),title:text(c.title,180),category:text(c.category,80)});
const unavailable=res=>res.status(503).json({message:"Course service unavailable. Try again later."});
const list=fields=>Course.find().select(fields).sort({_id:1}).limit(MAX_COURSES+1).maxTimeMS(5000).lean();
async function getCourse(_req,res){
    // Transitional compatibility for previously public legacy clients. Do not
    // infer a paid entitlement or silently remove old video references.
    res.set("Cache-Control","no-store");
    try {
        const rows=await list(legacyFields);
        if(rows.length>MAX_COURSES)return res.status(503).json({message:"Course catalog exceeds the supported limit."});
        res.json(rows);
    } catch {return unavailable(res);}
}
async function getCourseById(req,res){
    res.set("Cache-Control","no-store");
    if(!validId(req.params.id))return res.status(400).json({message:"Invalid course ID format"});
    try{
        const course=await Course.findById(req.params.id).select(legacyFields).maxTimeMS(5000).lean();
        if(!course)return res.status(404).json({message:"Course not found"});
        res.json(course);
    }catch{return unavailable(res);}
}
async function publicCatalog(req,res){
    res.set("Cache-Control","no-store");
    if(Object.keys(req.query).length)return res.status(400).json({message:"Unsupported catalog query"});
    try{
        const rows=await list(metadataFields);
        if(rows.length>MAX_COURSES)return res.status(503).json({message:"Course catalog exceeds the supported limit."});
        res.json({courses:rows.map(metadata)});
    }catch{return unavailable(res);}
}
function videoCourse(dev){
    return async(req,res)=>{
        res.set("Cache-Control","no-store");
        if(Object.keys(req.query).length)return res.status(400).json({message:"Unsupported course query"});
        const filter=sessionFilter(req,dev);
        if(!filter)return res.status(401).json({message:"Sign in required"});
        try{
            const user=await User.exists(filter).maxTimeMS(5000);
            if(!user)return res.status(401).json({message:"Sign in required"});
            if(!validId(req.params.id))return res.status(400).json({message:"Invalid course ID format"});
            const course=await Course.findById(req.params.id).select(metadataFields+" videoId").maxTimeMS(5000).lean();
            if(!course)return res.status(404).json({message:"Course not found"});
            return res.json({course:metadata(course),videoId:validVideo(course.videoId)?course.videoId:null});
        }catch{return unavailable(res);}
    };
}
module.exports={getCourse,getCourseById,publicCatalog,videoCourse,validVideo};
