import{createContext,useContext,useState}from'react';import api from'../services/api';
const C=createContext();export const useAuth=()=>useContext(C);
export function AuthProvider({children}){const[user,setUser]=useState(()=>JSON.parse(localStorage.getItem('user')||'null'));
const enter=({data})=>{localStorage.setItem('token',data.token);localStorage.setItem('user',JSON.stringify(data.user));setUser(data.user)};
const login=async b=>enter(await api.post('/auth/login',b)),register=async b=>enter(await api.post('/auth/register',b)),logout=()=>{localStorage.clear();setUser(null)};
return<C.Provider value={{user,login,register,logout}}>{children}</C.Provider>}
