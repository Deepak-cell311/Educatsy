import React,{useEffect,useRef,useState} from "react";
import {Link} from "react-router-dom";
import {useAuth} from "../context/authprovider";
import {Header} from "../learning/LearningApp";
import {accountRequest} from "../services/account";
import "../learning/legacy-learning.css";

export default function Contact(){
    const {authUser}=useAuth();
    const [form,setForm]=useState({username:"",email:"",message:""}),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
    const lock=useRef(false),active=useRef(false);
    useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
    useEffect(()=>{if(authUser)setForm(prev=>({...prev,username:prev.username||authUser.username,email:prev.email||authUser.email}));},[authUser]);
    const update=e=>{setForm(v=>({...v,[e.target.name]:e.target.value}));setNotice("");setError("");};
    async function submit(e){
        e.preventDefault();if(lock.current)return;lock.current=true;setBusy(true);setNotice("");setError("");
        try{
            const data=await accountRequest("form/contact",form,12000);
            if(data.recorded!==true)throw new Error("Unconfirmed");
            if(active.current){setNotice("Message recorded. Email delivery and a support response are not automated.");setForm(v=>({...v,message:""}));}
        }catch(err){
            if(active.current)setError(err.status===400?"Check your name, email and message.":err.status===429?"Too many submissions. Try again later.":"Submission not confirmed. It may have been recorded; avoid sending the same message again immediately.");
        }finally{lock.current=false;if(active.current)setBusy(false);}
    }
    return <div className="al-app"><Header/><main className="al-wrap al-legacy">
        <Link to="/support" className="al-legacy-back">← AI Assist</Link>
        <h1>Contact support</h1><p className="al-legacy-intro">Ask AI Assist for course guidance first, or leave a message. This demo stores messages; it does not send email, promise a human response or request passwords or payment details.</p>
        <form className="al-legacy-form" onSubmit={submit}>
            <label className="al-legacy-label">Your name<input name="username" value={form.username} onChange={update} required minLength={2} maxLength={80} disabled={busy}/></label>
            <label className="al-legacy-label">Email<input name="email" value={form.email} onChange={update} type="email" required maxLength={254} disabled={busy}/></label>
            <label className="al-legacy-label">Message<textarea name="message" value={form.message} onChange={update} required minLength={5} maxLength={2000} rows={6} disabled={busy}/></label>
            <button className="al-button" disabled={busy}>{busy?"Recording…":"Record support message"}</button>
            {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
        </form>
    </main></div>;
}
