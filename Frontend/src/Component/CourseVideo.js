import React,{useState} from "react";

export default function CourseVideo({videoId}){
    const [loaded,setLoaded]=useState(false);
    if(typeof videoId!=="string"||!/^[A-Za-z0-9_-]{11}$/.test(videoId))return <p role="status">No valid video is configured for this course.</p>;
    // No external media request until a signed-in learner explicitly selects playback.
    return loaded?<iframe className="al-course-player" title="Course video" src={"https://www.youtube-nocookie.com/embed/"+videoId} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>:<div className="al-course-placeholder"><p>YouTube playback is provided by an external publisher.</p><button className="al-button" onClick={()=>setLoaded(true)}>Load video</button></div>;
}
