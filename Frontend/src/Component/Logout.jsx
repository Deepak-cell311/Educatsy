import React from "react";
import {useAuth} from "../context/authprovider";
export default function Logout(){const {logout}=useAuth();return <button type="button" onClick={logout}>Sign out</button>; }
