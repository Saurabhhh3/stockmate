import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Boxes,
  LayoutDashboard,
  Menu,
  Package,
  ShoppingCart,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/inventory', label: 'Inventory', icon: Package, end: false },
  { to: '/orders', label: 'Orders', icon: ShoppingCart, end: false },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800/80 bg-surface-950/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-400 text-slate-950 shadow-lg shadow-sky-500/20">
            <Boxes className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">StockMate</span>
            <span className="block text-[11px] font-medium text-teal-400/90">Inventory &amp; Orders</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          className="rounded-lg border border-slate-800 bg-surface-900 p-2 text-slate-300 transition hover:text-white"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/80 bg-surface-950/95 backdrop-blur-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-800/80 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-teal-400 text-slate-950 shadow-lg shadow-sky-500/25">
            <Boxes className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-white">StockMate</span>
            <span className="block text-[11px] font-medium text-slate-400">Operations Console</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'border border-teal-500/30 bg-gradient-to-r from-sky-500/15 to-teal-500/15 text-teal-200 shadow-glow'
                    : 'border border-transparent text-slate-400 hover:bg-surface-800/70 hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 transition ${
                      isActive ? 'text-teal-300' : 'text-slate-500 group-hover:text-sky-300'
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800/80 px-4 py-4">
          <div className="rounded-xl border border-slate-800/80 bg-surface-900/70 px-3.5 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.8)]" />
              <span className="text-xs font-semibold text-slate-200">REST API Target</span>
            </div>
            <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
              {import.meta.env.VITE_API_URL || 'http://localhost:8080/api'}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
