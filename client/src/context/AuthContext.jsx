import {createContext,useContext,useEffect,useState} from 'react';
import api from '../services/api';
const AuthContext=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(null),[loading,setLoading]=useState(true);
 useEffect(()=>{if(localStorage.getItem('campusflow_token'))api.get('/auth/me').then(r=>setUser(r.data.user)).catch(()=>localStorage.removeItem('campusflow_token')).finally(()=>setLoading(false));else setLoading(false);},[]);
 const login=async credentials=>{const {data}=await api.post('/auth/login',credentials);localStorage.setItem('campusflow_token',data.token);setUser(data.user);return data.user;};
 const register=async values=>{const {data}=await api.post('/auth/register',values);localStorage.setItem('campusflow_token',data.token);setUser(data.user);return data.user;};
 const logout=()=>{localStorage.removeItem('campusflow_token');setUser(null);};
 const refresh=async()=>{const {data}=await api.get('/auth/me');setUser(data.user);};
 return <AuthContext.Provider value={{user,loading,login,register,logout,refresh}}>{children}</AuthContext.Provider>;
}
export const useAuth=()=>useContext(AuthContext);
