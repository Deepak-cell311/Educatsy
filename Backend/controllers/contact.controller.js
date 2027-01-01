const Contact=require("../models/Contact.model");
const mongoose=require("mongoose");
const clean=(value,min,max)=>{
    if(typeof value!=="string")return null;
    const result=value.trim();
    if(result.length<min||result.length>max||result.includes("\u0000"))return null;
    return result;
};
const contactForm=async(req,res)=>{
    res.set("Cache-Control","no-store");
    const body=req.body;
    if(!body||Array.isArray(body)||Object.keys(body).sort().join(",")!=="email,message,username")return res.status(400).json({message:"Name, email and message are required."});
    const username=clean(body.username,2,80),email=clean(body.email,3,254),message=clean(body.message,5,2000);
    if(!username||!email||!message||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return res.status(400).json({message:"Enter a valid name, email and message."});
    try{
        if(mongoose.connection.readyState!==1)return res.status(503).json({message:"Contact service unavailable. Submission not confirmed."});
        await Contact.create({username,email,message});
        // A database record exists; this does not mean a message was emailed or read.
        return res.status(200).json({message:"Message recorded.",recorded:true});
    }catch{return res.status(503).json({message:"Contact service unavailable. Submission not confirmed."});}
};
module.exports=contactForm;
