import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Package, Users, ShoppingCart,
  Clock, BarChart2, MessageSquare, LogOut, Gem
} from 'lucide-react';

const links = [
  { to: '/',          icon: LayoutDashboard, label: 'Dashboard'  },
  { to: '/inventory', icon: Package,         label: 'Inventory'  },
  { to: '/customers', icon: Users,           label: 'Customers'  },
  { to: '/sales',     icon: ShoppingCart,    label: 'Sales'      },
  { to: '/rentals',   icon: Clock,           label: 'Rentals'    },
  { to: '/reports',   icon: BarChart2,       label: 'Reports'    },
  { to: '/sms',       icon: MessageSquare,   label: 'SMS Alerts' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <aside style={{
      width:      'var(--sidebar-w)',
      background: 'var(--surface)',
      borderRight: '1px solid var(--border)',
      height:     '100vh',
      position:   'fixed',
      left:       0,
      top:        0,
      display:    'flex',
      flexDirection: 'column',
      zIndex:     100,
    }}>
      {/* Logo */}
      <div style={{
        padding:      '28px 24px 24px',
        borderBottom: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Gem size={22} color="var(--gold)" />
          <div>
            <div style={{
              fontFamily: 'Cinzel, serif',
              fontSize:   16,
              color:      'var(--gold)',
              fontWeight: 700,
              lineHeight: 1,
            }}>JewelOne1</div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3 }}>
              Management System
            </div>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'} style={({ isActive }) => ({
            display:      'flex',
            alignItems:   'center',
            gap:          10,
            padding:      '10px 12px',
            borderRadius: 10,
            marginBottom: 4,
            fontSize:     14,
            fontWeight:   isActive ? 600 : 400,
            color:        isActive ? 'var(--gold)' : 'var(--text-muted)',
            background:   isActive ? 'rgba(201,168,76,0.1)' : 'transparent',
            transition:   'all 0.15s',
            borderLeft:   isActive ? '2px solid var(--gold)' : '2px solid transparent',
          })}>
            <Icon size={17} />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User Info */}
      <div style={{
        padding:   '16px',
        borderTop: '1px solid var(--border)',
      }}>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
          <div style={{ color: 'var(--text)', fontWeight: 500 }}>{user?.full_name}</div>
          <div style={{ textTransform: 'capitalize', marginTop: 2 }}>{user?.role}</div>
        </div>
        <button onClick={handleLogout} className="btn btn-outline"
          style={{ width: '100%', justifyContent: 'center', fontSize: 13 }}>
          <LogOut size={14} /> Logout
        </button>
      </div>
    </aside>
  );
}