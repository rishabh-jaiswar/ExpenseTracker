import React, { useState } from 'react'
import { Route, Routes, useNavigate } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Layouts from './components/Layouts'

const App = () => {
 const[user, setUser]=useState(null);
 const[token, setToken]=useState(null);
 const navigate=useNavigate();

 const clearAuth=()=>{
  try{
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
  }
  catch(err){
    console.error("Clear Auth error",err);
    
  }
  setUser(null);
  setToken(null);
 }

 const handleLogout=()=>{
  clearAuth();
  navigate("/login");

 }


  return (
    <>
    <Routes>
      <Route element={<Layouts/>}>
      <Route path="/" element={<Dashboard/>} />

      </Route>
    </Routes>
    </>
  )
}

export default App
