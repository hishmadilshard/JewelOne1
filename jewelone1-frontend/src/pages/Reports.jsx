import { useState } from 'react';
import api from '../api/axios';
import { BarChart2, Search } from 'lucide-react';

export default function Reports() {
  const [tab,     setTab]     = useState('daily');
  const [date,    setDate]    = useState(new Date().toISOString().split('T')[0]);
  const [year,    setYear]    = useState(new Date().getFullYear());
  const [month,   setMonth]   = useState(new Date().getMonth() + 1);
  const [from,    setFrom]    = useState(new Date().toISOString().split('T')[0]);
  const [to,      setTo]      = useState(new Date().toISOString().split('T')[0]);
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true); setData(null);
    try {
      let res;
      if (tab === 'daily')
        res = await api.get(`/sales/report/daily?date=${date}`);
      else if (tab === 'monthly')
        res = await api.get(`/sales/report/monthly?year=${year}&month=${month}`);
      else
        res = await api.get(`/rentals/report?from=${from}&to=${to}`);
      setData(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const tabs = ['daily', 'monthly', 'rental'];

  return (
    <div className="fade-in">
      <div className="page-title"><BarChart2 size={20}/> Reports</div>

      {/* Tab Selector */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {tabs.map(t => (
          <button key={t} onClick={() => { setTab(t); setData(null); }}
            className={`btn ${tab === t ? 'btn-gold' : 'btn-outline'}`}
            style={{ textTransform: 'capitalize' }}>
            {t} Report
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          {tab === 'daily' && (
            <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: 200 }}>
              <label>Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)}/>
            </div>
          )}
          {tab === 'monthly' && (<>
            <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
              <label>Year</label>
              <input type="number" value={year} onChange={e => setYear(e.target.value)}/>
            </div>
            <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
              <label>Month</label>
              <select value={month} onChange={e => setMonth(e.target.value)}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i+1} value={i+1}>
                    {new Date(0, i).toLocaleString('default', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
          </>)}
          {tab === 'rental' && (<>
            <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
              <label>From</label>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)}/>
            </div>
            <div className="form-group" style={{ marginBottom: 0, flex: 1 }}>
              <label>To</label>
              <input type="date" value={to} onChange={e => setTo(e.target.value)}/>
            </div>
          </>)}
          <button className="btn btn-gold" onClick={fetchReport} disabled={loading}>
            <Search size={15}/> {loading ? 'Loading...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {/* Results */}
      {data && (
        <div className="fade-in">
          {/* Summary Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 16, marginBottom: 20,
          }}>
            {Object.entries(data.summary || {}).map(([key, val]) => (
              <div key={key} className="stat-card">
                <div>
                  <div className="stat-label">{key.replace(/_/g, ' ')}</div>
                  <div className="stat-value" style={{ fontSize: 20 }}>
                    {key.includes('revenue') || key.includes('fee') || key.includes('discount')
                      ? `Rs. ${Number(val || 0).toLocaleString()}`
                      : val || 0
                    }
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Sales Table */}
          {(data.sales || data.rentals || data.daily) && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <table>
                <thead>
                  <tr>
                    {tab === 'daily'   && <><th>Invoice</th><th>Customer</th><th>Total</th><th>Payment</th></>}
                    {tab === 'monthly' && <><th>Date</th><th>Invoices</th><th>Revenue</th></>}
                    {tab === 'rental'  && <><th>Rental No</th><th>Customer</th><th>Rent Date</th><th>Due Date</th><th>Fee</th><th>Status</th></>}
                  </tr>
                </thead>
                <tbody>
                  {tab === 'daily' && (data.sales || []).map(s => (
                    <tr key={s.sale_id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--gold)' }}>{s.invoice_no}</td>
                      <td>{s.customer_name || 'Walk-in'}</td>
                      <td>Rs. {Number(s.total_amount).toLocaleString()}</td>
                      <td><span className="badge badge-info">{s.payment_method}</span></td>
                    </tr>
                  ))}
                  {tab === 'monthly' && (data.daily || []).map((d, i) => (
                    <tr key={i}>
                      <td>{d.sale_day}</td>
                      <td>{d.total_invoices}</td>
                      <td>Rs. {Number(d.total_revenue).toLocaleString()}</td>
                    </tr>
                  ))}
                  {tab === 'rental' && (data.rentals || []).map(r => (
                    <tr key={r.rental_id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--gold)' }}>{r.rental_no}</td>
                      <td>{r.customer_name}</td>
                      <td>{new Date(r.rent_date).toLocaleDateString()}</td>
                      <td>{new Date(r.due_date).toLocaleDateString()}</td>
                      <td>Rs. {Number(r.rental_fee).toLocaleString()}</td>
                      <td>
                        <span className={`badge ${
                          r.status === 'returned' ? 'badge-success' :
                          r.status === 'overdue'  ? 'badge-danger'  : 'badge-info'
                        }`}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}