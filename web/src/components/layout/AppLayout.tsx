import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="app-shell">
      <Topbar onMenuClick={() => setSidebarOpen((open) => !open)} />
      <div className={`app-body${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
        <Sidebar
          open={sidebarOpen}
          collapsed={sidebarCollapsed}
          onClose={() => setSidebarOpen(false)}
          onToggleCollapse={() => setSidebarCollapsed((collapsed) => !collapsed)}
        />
        <main className="app-content app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
