import { useEffect, useState } from 'react';
import api from '../api/axios';
import { MessageSquare, Send, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SMS() {
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [form,    setForm]    = useState({ phone: '', message: '' });

  const loadLogs = async () => {
    setLoading(true);
    const r = await api.get('/sms/logs');
    setLogs(r.data); setLoading(false);
  };

  useEffect(() => { loadLogs(); }, []);

  const sendOverdue = async () => {
    setSending(true);
    try {
      const r = await api.post('/sms/overdue');
      toast.success(`${r.data.sent} overdue SMS sent!`);
      loadLogs();
    } catch (err) {
      toast.error('Error sending overdue alerts');
    } finally { setSending(false); }
  };

  const sendManual = async () => {
    if (!form.phone || !form.message) return toast.error('Phone and message required');
    setSending(true);
    try {
      await api.post('/sms/send', form);
      toast.success('SMS sent!');
      setForm({ phone: '', message: '' }); loadLogs();
    } catch (err) {
      toast.error('Error sending SMS');
    } finally { setSending(false); }
  };

  const statusBadge = (s) => (
    <span className={`badge ${s === 'sent' ? 'badge-success' : 'badge-danger'}`}>{s}</span>
  );

  return (
    <div className="fade-in">
      <div className="page-title"><MessageSquare size={20}/> SMS Alerts</div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        {/* Overdue Alerts */}
        <div className="card">
          <h3 style={{ fontFamily: 'Cinzel,serif', fontSize: 15, color: 'var(--danger)', marginBottom: 12 }}>
            <AlertTriangle size={16} style={{ display: 'inline', marginRight: 6 }}/>
            Send Overdue Alerts
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16, lineHeight: 1.6 }}>
            Automatically sends SMS to all customers with overdue rentals that haven't been notified yet.
          </p>
          <button className="btn btn-danger" onClick={sendOverdue} disabled={sending}
            style={{ width: '100%', justifyContent: 'center' }}>
            <Send size={15}/> {sending ? 'Sending...' : 'Send Overdue Alerts'}
          </button>
        </div>

        {/* Manual SMS */}
        <div className="card">
          <h3 style={{ fontFamily: 'Cinzel,serif', fontSize: 15, color: 'var(--gold)', marginBottom: 12 }}>
            Send Manual SMS
          </h3>
          <div className="form-group">
            <label>Phone Number</label>
            <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
              placeholder="07XXXXXXXX"/>
          </div>
          <div className="form-group">
            <label>Message</label>
            <textarea rows={3} value={form.message}
              onChange={e => setForm({ ...form, message: e.target.value })}
              placeholder="Type your message..."/>
          </div>
          <button className="btn btn-gold" onClick={sendManual} disabled={sending}
            style={{ width: '100%', justifyContent: 'center' }}>
            <Send size={15}/> {sending ? 'Sending...' : 'Send SMS'}
          </button>
        </div>
      </div>

      {/* SMS Logs */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ fontFamily: 'Cinzel,serif', fontSize: 14, color: 'var(--gold)' }}>
            SMS History
          </h3>
        </div>
        {loading
          ? <div className="loading"><span className="spinner"/>Loading...</div>
          : logs.length === 0
            ? <div className="empty-state"><MessageSquare size={40}/><p>No SMS sent yet</p></div>
            : <table>
                <thead>
                  <tr>
                    <th>Phone</th><th>Message</th><th>Type</th><th>Status</th><th>Sent At</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map(l => (
                    <tr key={l.sms_id}>
                      <td style={{ fontFamily: 'monospace' }}>{l.phone_number}</td>
                      <td style={{ fontSize: 12, maxWidth: 300, overflow: 'hidden',
                        textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {l.message}
                      </td>
                      <td><span className="badge badge-gold">{l.sms_type}</span></td>
                      <td>{statusBadge(l.status)}</td>
                      <td style={{ fontSize: 12 }}>
                        {l.sent_at ? new Date(l.sent_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
        }
      </div>
    </div>
  );
}