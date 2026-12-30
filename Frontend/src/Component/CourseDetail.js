import React,{useEffect,useState} from "react";
import {Link,useParams} from "react-router-dom";
import {Header} from "../learning/LearningApp";
import {accountRequest} from "../services/account";
import CourseVideo from "./CourseVideo";
import "../learning/legacy-learning.css";

export default function CourseDetail(){
    const {id}=useParams();const [result,setResult]=useState(null),[error,setError]=useState(""),[unauthorized,setUnauthorized]=useState(false),[attempt,setAttempt]=useState(0);
    useEffect(()=>{
        let active=true;setResult(null);setError("");setUnauthorized(false);
        if(!/^[a-f0-9]{24}$/i.test(id)){setError("Invalid course ID.");return ()=>{active=false;};}
        accountRequest("catalog/"+id+"/video",undefined,12000).then(data=>{
            if(!data.course || data.course._id!==id.toLowerCase())throw Error("Invalid course response");
            if(active)setResult(data);
        }).catch(err=>{
            if(active){setUnauthorized(err.status===401);setError(err.status===401?"Your session expired. Sign in again.":err.status===404?"This course is not available.":"Course service unavailable. Try again shortly.");}
        });
        return()=>{active=false;};
    },[id,attempt]);
    return <div className="al-app"><Header/><main className="al-wrap al-legacy">
        <Link to="/Courses" className="al-legacy-back">← Video courses</Link>
        {error?<div role="alert"><h1>{error}</h1>{unauthorized?<Link to="/login" className="al-button">Sign in</Link>:<button className="al-button al-outline" onClick={()=>setAttempt(v=>v+1)}>Retry course</button>}</div>:!result?<p role="status">Checking course access…</p>:<>
            <span className="al-legacy-tag">{result.course.category}</span><h1>{result.course.title||result.course.name}</h1><p>{result.course.name}</p>
            <CourseVideo key={id} videoId={result.videoId}/>
            <p className="al-legacy-intro">External video availability and playback depend on its publisher. This library does not represent paid entitlement or guaranteed playback.</p>
        </>}
    </main></div>;
}
