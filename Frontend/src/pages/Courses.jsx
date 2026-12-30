import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {Header} from "../learning/LearningApp";
import {accountRequest} from "../services/account";
import "../learning/legacy-learning.css";

export default function Courses(){
    const [courses,setCourses]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[attempt,setAttempt]=useState(0);
    const [query,setQuery]=useState("");
    useEffect(()=>{
        let active=true;setLoading(true);setError("");setCourses([]);
        accountRequest("catalog",undefined,12000).then(data=>{
            if(!Array.isArray(data.courses))throw new Error("Catalog unavailable");
            if(active)setCourses(data.courses);
        }).catch(()=>{if(active)setError("The video catalog is unavailable. Try again shortly.");}).finally(()=>{if(active)setLoading(false);});
        return()=>{active=false;};
    },[attempt]);
    const filtered=courses.filter(c=>[c.name,c.title,c.category].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
    return <div className="al-app"><Header/><main className="al-wrap al-legacy">
        <Link to="/explore" className="al-legacy-back">← Back to learning</Link>
        <h1>Video courses</h1><p className="al-legacy-intro">Explore the existing video library. Ratings, enrollment counts and paid access are not verified or advertised.</p>
        <label className="al-legacy-label">Search video courses<input value={query} onChange={e=>setQuery(e.target.value)} maxLength={120} placeholder="Search title or category"/></label>
        {loading?<p role="status">Loading video catalog…</p>:error?<div role="alert"><p>{error}</p><button className="al-button al-outline" onClick={()=>setAttempt(v=>v+1)}>Retry catalog</button></div>:filtered.length?<div className="al-legacy-grid">
            {filtered.map(c=><article key={c._id} className="al-legacy-card"><div className="al-video-mark" aria-hidden="true">▶</div><span className="al-legacy-tag">{c.category||"Video course"}</span><h2>{c.title||c.name||"Video course"}</h2><p>{c.name}</p><Link className="al-button" to={"/course/"+c._id}>Open course</Link></article>)}
        </div>:<p role="status">{courses.length?"No matching video courses.":"No video courses are currently listed."}</p>}
    </main></div>;
}
