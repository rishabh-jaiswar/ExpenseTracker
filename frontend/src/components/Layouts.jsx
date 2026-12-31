import React, { memo, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import {styles} from '../assets/dummyStyles';
import Navbar from './Navbar';
import Sidebar  from './Sidebar';

const MemoizedNavbar = memo(Navbar);

const Layouts = ({ onLogout, user }) => {
  const[sidebarCollapsed, setSidebarCollapsed]=useState(false);
  const [financialHealthRate, setFinancialHealthRate] = useState(null);
  const outletContext = useMemo(
    () => ({ reportFinancialHealth: setFinancialHealthRate }),
    [],
  );
  return (
    <div className={styles.layout.root}>
      <MemoizedNavbar user={user} onLogout={onLogout} />
      <Sidebar
        isCollapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        user={user}
        onLogout={onLogout}
        financialHealthRate={financialHealthRate}
      />
      <main className={styles.layout.mainContainer(sidebarCollapsed)}>
        <Outlet context={outletContext} />
      </main>
    </div>
  )
}

export default Layouts
