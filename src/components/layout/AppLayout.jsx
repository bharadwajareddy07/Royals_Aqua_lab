import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';

const ROUTE_TITLES = {
  '/': 'Dashboard',
  '/new-analysis': 'New Water Analysis Report',
  '/excel-calculations': 'Excel & Burette Calculations',
  '/history': 'Report History',
  '/customers': 'Customer Management',
  '/backup': 'Backup & Restore',
  '/settings': 'Laboratory Settings',
};

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const title = location.pathname.startsWith('/reports/')
    ? 'Edit Water Analysis Report'
    : ROUTE_TITLES[location.pathname] || 'Royals Aqua Lab';

  return (
    <div className="flex min-h-screen bg-brand-bg">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} onOpenMobile={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
