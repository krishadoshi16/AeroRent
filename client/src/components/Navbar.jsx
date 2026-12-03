import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Plane, ShieldCheck, LayoutDashboard, LogOut, UserCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'owner'
        ? '/dashboard/owner'
        : '/dashboard/customer';

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
            <Plane className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">AeroRent</span>
            <span className="ml-1.5 hidden rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-700 sm:inline-block">
              India DaaS
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            Marketplace
          </NavLink>
          <NavLink
            to="/compliance"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            <ShieldCheck className="h-4 w-4" />
            <span className="hidden sm:inline">Airspace & Permissions</span>
            <span className="sm:hidden">Zones</span>
          </NavLink>

          {user ? (
            <>
              <NavLink
                to={dashboardPath}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>
                  {user.role === 'admin'
                    ? 'Admin'
                    : user.role === 'owner'
                      ? 'Owner Hub'
                      : 'My Rentals'}
                </span>
              </NavLink>
              <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="hidden text-right md:block">
                  <div className="text-xs font-semibold text-slate-800">{user.name}</div>
                  <div className="text-[11px] capitalize text-slate-500">{user.role}</div>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="ml-2 flex items-center gap-2">
              <Link to="/login" className="btn-secondary !py-1.5 !px-3">
                <UserCircle2 className="h-4 w-4" />
                Sign In
              </Link>
              <Link to="/register" className="btn-primary !py-1.5 !px-3 hidden sm:inline-flex">
                List / Rent
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
