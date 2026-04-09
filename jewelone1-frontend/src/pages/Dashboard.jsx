import { useEffect, useState } from 'react';
import api from '../api/axios';
import {
  ShoppingCart, Clock, AlertTriangle,
  Package, TrendingUp, Gem
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';

export default function Dashboard() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(r => { setData(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><span className="spinner"/>Loading dashboard...</div>;
  if (!data)   return <div className="loading">Failed to load dashboard</div>;

  const stats = [
    {
      label: "Today's Revenue",
      value: `Rs. ${Number(data.today.sales.total_revenue || 0).toLocaleString()}`,
      icon:  <TrendingUp size={22} />,
      color: '#C9A84C', bg: 'rgba(201,168,76,0.1)',
    },
    {
      label: "Today's Sales",
      value: data.today.sales.total_invoices || 0,
      icon:  <ShoppingCart size={22} />,
      color: 'var(--info)', bg: 'rgba(74,158,224,0.1)',
    },
    {
      label: 'Active Rentals',
      value: data.active_rentals || 0,
      icon:  <Clock size={22} />,
      color: 'var(--success)', bg: 'rgba(76,175,125,0.1)',
    },
    {
      label: 'Overdue Rentals',
      value: data.overdue_rentals || 0,
      icon:  <AlertTriangle size={22} />,
      color: 'var(--danger)', bg: 'rgba(224,82,82,0.1)',
    },
    {
      label: 'Low Stock Items',
      value: data.low_stock_count || 0,
      icon:  <Package size={22} />,
      color: 'var(--warning)', bg: 'rgba(224,160,48,0.1)',
    },
  ];

  return (
    <div className="fade-in">
      <div className="page-title"><Gem size={20}/> Dashboard</div>

      {/* Stat Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16, marginBottom: 28,
      }}>
        {stats.map((s, i) => (
          <div key={i} className="stat-card">
            <div className="stat-icon" style={{ background: s.bg, color: s.color }}>
              {s.icon}
            </div>
            <div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 28 }}>
        {/* Revenue Chart */}
        <div className="card">
          <h3 style={{ fontFamily: 'Cinzel,serif', fontSize: 14, color: 'var(--gold)', marginBottom: 20 }}>
            Monthly Revenue
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={data.charts.monthly_revenue}>
              <defs>
                <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#C9A84C" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#C9A84C" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A"/>
              <XAxis dataKey="month" stroke="#7A7570" tick={{ fontSize: 11 }}/>
              <YAxis stroke="#7A7570" tick={{ fontSize: 11 }}/>
              <Tooltip contentStyle={{
                background: '#1A1A1A', border: '1px solid #2A2A2A',
                borderRadius: 8, fontSize: 12,
              }}/>
              <Area type="monotone" dataKey="revenue" stroke="#C9A84C"
                strokeWidth={2} fill="url(#gold)"/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Rentals Chart */}
        <div className="card">
          <h3 style={{ fontFamily: 'Cinzel,serif', fontSize: 14, color: 'var(--gold)', marginBottom: 20 }}>
            Monthly Rentals
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data.charts.monthly_rentals}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2A2A2A"/>
              <XAxis dataKey="month" stroke="#7A7570" tick={{ fontSize: 11 }}/>
              <YAxis stroke="#7A7570" tick={{ fontSize: 11 }}/>
              <Tooltip contentStyle={{
                background: '#1A1A1A', border: '1px solid #2A2A2A',
                borderRadius: 8, fontSize: 12,
              }}/>
              <Bar dataKey="total" fill="#4A9EE0" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Top Rented Items */}
        <div className="card">
          <h3 style={{ fontFamily: 'Cinzel,serif', fontSize: 14, color: 'var(--gold)', marginBottom: 16 }}>
            Top Rented Items
          </h3>
          {data.top_rented_items.length === 0
            ? <div className="empty-state">No data yet</div>
            : data.top_rented_items.map((item, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', padding: '10px 0',
                borderBottom: i < data.top_rented_items.length - 1 ? '1px solid var(--border)' : 'none',
              }}>
                <div>
                  <div style={{ fontSize: 14 }}>{item.item_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{item.category_name}</div>
                </div>
                <span className="badge badge-gold">{item.times_rented}x</span>
              </div>
            ))
          }
        </div>

        {/* Overdue Rentals */}
        <div className="card">
          <h3 style={{ fontFamily: 'Cinzel,serif', fontSize: 14, color: 'var(--danger)', marginBottom: 16 }}>
            ⚠ Overdue Rentals
          </h3>
          {data.recent_overdue.length === 0
            ? <div className="empty-state" style={{ padding: 20 }}>No overdue rentals 🎉</div>
            : data.recent_overdue.map((r, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', padding: '10px 0',
                borderBottom: i < data.recent_overdue.length - 1 ? '1px solid var(--border)' : 'none',
              }}>
                <div>
                  <div style={{ fontSize: 14 }}>{r.customer_name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {r.rental_no} · {r.customer_phone}
                  </div>
                </div>
                <span className="badge badge-danger">{r.days_overdue}d late</span>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}