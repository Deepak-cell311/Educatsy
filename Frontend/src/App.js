import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import LearningApp from "./learning/LearningApp";
import Courses from "./pages/Courses";
import About from "./pages/About";
import Contact from "./pages/Contact";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import { Toaster } from "react-hot-toast";
import { useAuth } from "./context/authprovider.js";
import ForgetPassword from "./Component/ForgetPassword";
import CourseDetail from "./Component/CourseDetail";
import Authentication from "./Component/authentication.jsx";

function App() {
  const { authUser, authStatus } = useAuth();
  const { pathname } = useLocation();
  const learningRoute = ["/", "/home", "/explore", "/support", "/courses", "/contact"].includes(pathname.toLowerCase()) || pathname.toLowerCase().startsWith("/learn/") || pathname.toLowerCase().startsWith("/course/");
  return (
    <>
      {!learningRoute && !["/login","/signup","/forgetpassword"].includes(pathname.toLowerCase()) && <Authentication />}
      <Routes>
        <Route path="/" element={<LearningApp />} />
        <Route path="/Home" element={<LearningApp />} />
        <Route path="/explore" element={<LearningApp />} />
        <Route path="/support" element={<LearningApp />} />
        <Route path="/learn/:id" element={<LearningApp />} />
        <Route path="/About" element={<About />} />
        <Route path="/Courses" element={authStatus === "loading" ? <p role="status">Checking account…</p> : authUser ? <Courses /> : <Navigate to="/login" />} />
        <Route path="/course/:id" element={authStatus === "loading" ? <p role="status">Checking account…</p> : authUser ? <CourseDetail /> : <Navigate to="/login" />} />
        <Route path="/Contact" element={<Contact />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<RegisterPage />} />
        <Route path="/forgetPassword" element={<ForgetPassword />} />
        {/* <Route path="*" element={<ErrorPage />} /> */}
      </Routes>
      <Toaster />
    </>
  );
}

export default App;
