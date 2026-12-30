import React, {useState} from "react";
import {Link,useNavigate,useLocation} from "react-router-dom";
import {useAuth} from "../context/authprovider";
import {accountRequest} from "../services/account";
import "../learning/learning.css";
export default function AccountPage({signup=false}) {
  const {login} = useAuth();
  const navigate = useNavigate();
  const {state}=useLocation();
  const [username,setUsername] = useState(""),[email,setEmail] = useState(""),[password,setPassword] = useState(""),[busy,setBusy] = useState(false),[error,setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);setError("");
    try {
      if (signup) {
        if (new TextEncoder().encode(password).length > 72) throw new Error("Password must be at most 72 UTF-8 bytes");
        await accountRequest("user/signup",{username:username.trim(),email:email.trim(),password});
        navigate("/login",{state:{registered:true}});
      } else {
        await login({email:email.trim(),password});
        navigate("/explore?view=progress");
      }
    } catch(e){setError(e.message || "Unable to complete request");}
    finally {setBusy(false);}
  }
  return <main className="al-app al-auth-screen">
    <div className="al-auth-shell">
      <aside className="al-auth-aside">
        <Link className="al-logo" to="/"><span className="al-logo-mark">A</span><span>Aaroh<span>Learn</span></span></Link>
        <h1>Build a skill.<br/>Pick up where you left off.</h1>
        <p>Save lessons to your account and resume your learning across devices.</p>
        <ul><li>Original technology starter lessons</li><li>Practice knowledge checks</li><li>Course and account help</li></ul>
      </aside>
      <section className="al-auth-card">
        <Link to="/" className="al-back">← Learning hub</Link>
        <h2>{signup?"Create your account":"Sign in"}</h2>
        <p>{signup?"Start learning for free.":"Continue your learning progress."}</p>
        {!signup&&state?.registered&&<p role="status">Account created. Sign in to continue.</p>}
        <form onSubmit={submit}>
          {signup&&<label>Full name<input required maxLength={100} autoComplete="name" value={username} onChange={e=>setUsername(e.target.value)}/></label>}
          <label>Email<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
          <label>Password<input required type="password" minLength={signup?12:undefined} autoComplete={signup?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)}/></label>
          {signup&&<p className="al-muted">At least 12 characters, up to 72 UTF-8 bytes.</p>}
          {error&&<p role="alert" className="al-auth-error">{error}</p>}
          <button className="al-button" disabled={busy}>{busy?"Please wait…":signup?"Create account":"Sign in"}</button>
        </form>
        <p>{signup?<>Already registered? <Link to="/login">Sign in</Link></>:<>New to AarohLearn? <Link to="/signup">Create an account</Link></>}</p>
        {!signup&&<Link to="/forgetPassword">Change your known password</Link>}
        <p className="al-muted">No payment required. Guest progress stays separate from account progress.</p>
      </section>
    </div>
  </main>;
}
