import React, { createContext, useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';

export const AuthContext = createContext();

export default function Authprovider({ children }) {
     const navigate = useNavigate();

     const [authUser, setAuthUser] = useState(() => {
          const storedUser = localStorage.getItem("Users");
          try {
               if (!storedUser) return null;
               const { _id, username, email } = JSON.parse(storedUser);
               if (!_id || !username || !email) throw new Error("Invalid account");
               const publicUser = { _id, username, email };
               localStorage.setItem("Users", JSON.stringify(publicUser));
               return publicUser;
          } catch (_error) {
               localStorage.removeItem("Users");
               return null;
          }
     });


     const logout = () => {
          setAuthUser(null);
          localStorage.removeItem('Users')
          navigate('/login');
     };
     

      

     return (
          <AuthContext.Provider value={{ authUser, setAuthUser, logout }}>
               {children}
          </AuthContext.Provider>
     );
}

export const useAuth = () => useContext(AuthContext);
