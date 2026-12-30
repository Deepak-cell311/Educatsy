import React, { createContext, useState, useContext, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { accountRequest } from "../services/account";

export const AuthContext = createContext();
export default function Authprovider({ children }) {
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [authStatus, setAuthStatus] = useState("loading");
  const version = useRef(0);
  const studyRequests = useRef(new Set());
  const [accountError,setAccountError] = useState("");
  useEffect(() => {
    // Invalidate unverified identity from earlier releases; never read it.
    try { localStorage.removeItem("Users"); } catch {}
    const request = ++version.current;
    let active = true;
    accountRequest("learning/session",undefined,8000).then(result => {
      if (!active || request !== version.current) return;
      setAccount(result);
      setAuthStatus("authenticated");
    }).catch(error => {
      if (!active || request !== version.current) return;
      setAccount(null);
      setAuthStatus(error.status === 401 ? "guest" : "unavailable");
    });
    return () => { active = false; };
  }, []);
  const login = async (credentials) => {
    const request = ++version.current;
    const result = await accountRequest("learning/session", credentials);
    if (request !== version.current) return;
    setAccount(result);
    setAuthStatus("authenticated");
    setAccountError("");
  };
  const logout = async () => {
    const request = ++version.current;
    try {
      await accountRequest("learning/logout", {});
      if (request !== version.current) return;
      setAccount(null);
      setAuthStatus("guest");
      setAccountError("");
      navigate("/login");
    } catch {
      // Do not say logout succeeded if the server could not revoke the cookie.
      if (request === version.current) setAccountError("Sign out could not be confirmed. Try again.");
    }
  };
  const completeLesson = async (courseId,lessonIndex,choice) => {
    const request = version.current;
    try {
      const result = await accountRequest("learning/progress",{courseId,lessonIndex,choice});
      if (request !== version.current) return;
      setAccount(previous => previous ? {...previous,progress:{...previous.progress,...result.progress}} : previous);
    } catch(error) {
      if (request === version.current && error.status === 401) {
        version.current++;
        setAccount(null);
        setAuthStatus("guest");
        setAccountError("Your session expired. Sign in again to save account progress.");
      }
      throw error;
    }
  };
  const saveStudy = async (path,body,field) => {
    const request = version.current;
    const key=request+":"+field;
    if(studyRequests.current.has(key)) throw new Error("A save is already in progress. Check your saved settings shortly.");
    studyRequests.current.add(key);
    try {
      const result = await accountRequest("learning/"+path,body);
      if (request !== version.current) throw new Error("Your account changed. Check your saved learning settings.");
      setAccount(previous => previous ? {...previous,[field]:result[field]} : previous);
      return result[field];
    } catch(error) {
      if (request === version.current && error.status === 401) {
        version.current++;
        setAccount(null);
        setAuthStatus("guest");
        setAccountError("Your session expired. Sign in again to save study settings.");
      }
      throw error;
    } finally { studyRequests.current.delete(key); }
  };
  return <AuthContext.Provider value={{authUser:account?.user || null,authStatus,accountProgress:account?.progress || {},accountPreferences:account?.preferences,accountBookmarks:account?.bookmarks || [],savePreferences:body=>saveStudy("preferences",body,"preferences"),saveBookmark:body=>saveStudy("bookmarks",body,"bookmarks"),accountError,login,logout,completeLesson}}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
