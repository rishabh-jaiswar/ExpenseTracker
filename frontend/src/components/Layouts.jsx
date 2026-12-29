import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import {styles} from '../assets/dummyStyles';
import Navbar from './Navbar';
import Sidebar  from './Sidebar';

const Layouts = ({onLogout, user}) => {
  const[sidebarCollapsed, setSidebarCollapsed]=useState(false);
  return (
    <div className={styles.layout.root}>
        <Navbar user={user} onLogout={onLogout}/>
      <Sidebar user={user} isCollapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed}/>
        <main className={styles.layout.mainContainer(sidebarCollapsed)}>
          <Outlet />
        </main>
    </div>
  )
}

export default Layouts
