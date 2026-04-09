import { useEffect, useState } from 'react';
import api from '../api/axios';
import { Plus, Search, Clock, Trash2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Rentals() {
  const [rentals,   setRentals]   = useState([]);
  const [items,     setItems]     = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search,    setSearch]    = useState('');
  const [modal,     setModal]     = useState(false);
  const [returnModal, setReturnModal] = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [cart,      setCart]      = useState([]);
  const [form,      setForm]      = useState({
    customer_id: '', deposit_amount: '', notes: ''
  });
  const [returnForm, setReturnForm] = useState({ late_fee: 0, refund_deposit: true });

  const load = async () => {
    setLoading(true);
    const [r, i, c] = await Promise.all([
      api.get('/rentals'), api.get('/items'), api.get('/customers')
    ]);
    setRentals(r.data); setItems(i.data); setCustomers(c.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = rentals.filter(r =>
    (r.rental_no || '').includes(search) ||
    (r.customer_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (item) => {
    if (item.status !== 'available')
      return toast.error('Item not available for rent');
    const exists = cart.find(c => c.item_id === item.item_id);
    if (!exists) {
      setCart([...cart, {
        item_id: item.item_id, item_name: item.item_name,
        rental_price: item.rental_price, quantity: 1,
      }]);
    }
  };

  const cartTotal = cart.reduce((sum, c) => sum + c.rental_price * c.quantity, 0);

  const handleCreateRental = async () => {
    if (!form.customer_id) return toast.error('Select a customer');
    if (cart.length === 0)  return toast.error('Add at least one item');
    setSaving(true);
    try {
      await api.post('/rentals', {
        customer_id:    form.customer_id,
        items:          cart,
        deposit_amount: Number(form.deposit_amount) || 0,
        notes:          form.notes,
      });
      toast.success('Rental created! Due in 3 days.');
      setModal(false); setCart([]);
      setForm({ customer_id: '', deposit_amount: '', notes: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating rental');
    } finally { setSaving(false); }
  };

  const handleReturn = async () => {
    setSaving(true);
    try {
      await api.put(`/rentals/${returnModal.rental_id}/return`, returnForm);
      toast.success('Rental returned successfully!');
      setReturnModal(null); load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error returning rental');
    } finally { setSaving(false); }
  };

  const statusBadge = (status, days) => {
    if (status === 'returned') return <span className="badge badge-success">Returned</span>;
    if (status === 'overdue' || days > 0)
      return <span className="badge badge-danger">Overdue {days > 0 ? `${days}d` : ''}</span>;
    return <span className="badge badge-info">Active</span>;
  };

  return (
    <div className="fade-in">
      <div className="page-title"><Clock size={20}/> Rentals</div>

      <div className="top-bar">
        <div className="search-bar">
          <Search size={15} color="var(--text-muted)"/>
          <input placeholder="Search rental or customer..."
            value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <button className="btn btn-gold" onClick={() => setModal(true)}>
          <Plus size={16}/> New Rental
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading
          ? <div className="loading"><span className="spinner"/>Loading...</div>
          : filtered.length === 0
            ? <div className="empty-state"><Clock size={40}/><p>No rentals yet</p></div>
            : <table>
                <thead>
                  <tr>
                    <th>Rental No</th><th>Customer</th><th>Phone</th>
                    <th>Rent Date</th><th>Due Date</th>
                    <th>Fee</th><th>Deposit</th><th>Status</th><th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(r => (
                    <tr key={r.rental_id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--gold)' }}>{r.rental_no}</td>
                      <td style={{ fontWeight: 500 }}>{r.customer_name}</td>
                      <td style={{ fontSize: 12 }}>{r.customer_phone}</td>
                      <td style={{ fontSize: 12 }}>{new Date(r.rent_date).toLocaleDateString()}</td>
                      <td style={{ fontSize: 12 }}>{new Date(r.due_date).toLocaleDateString()}</td>
                      <td>Rs. {Number(r.rental_fee).toLocaleString()}</td>
                      <td>Rs. {Number(r.deposit_amount).toLocaleString()}</td>
                      <td>{statusBadge(r.status, r.days_overdue)}</td>
                      <td>
                        {r.status !== 'returned' && (
                          <button className="btn btn-success"
                            style={{ padding: '6px 12px', fontSize: 12 }}
                            onClick={() => { setReturnModal(r); setReturnForm({ late_fee: 0, refund_deposit: true }); }}>
                            <CheckCircle size={13}/> Return
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
        }
      </div>

      {/* New Rental Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth: 700 }}>
            <div className="modal-title">New Rental</div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Customer *</label>
                <select value={form.customer_id}
                  onChange={e => setForm({ ...form, customer_id: e.target.value })}>
                  <option value="">Select customer</option>
                  {customers.map(c => (
                    <option key={c.customer_id} value={c.customer_id}>
                      {c.full_name} - {c.phone}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Deposit Amount (Rs.)</label>
                <input type="number" value={form.deposit_amount}
                  onChange={e => setForm({ ...form, deposit_amount: e.target.value })}
                  placeholder="0.00"/>
              </div>
            </div>

            <div className="form-group">
              <label>Select Items for Rent</label>
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(3,1fr)',
                gap: 8, maxHeight: 180, overflowY: 'auto',
              }}>
                {items.filter(i => i.status === 'available' && i.rental_price > 0).map(item => (
                  <button key={item.item_id} onClick={() => addToCart(item)}
                    className="btn btn-outline"
                    style={{ fontSize: 12, padding: '8px', textAlign: 'left', display: 'block' }}>
                    <div style={{ fontWeight: 500, marginBottom: 2 }}>{item.item_name}</div>
                    <div style={{ color: 'var(--gold)' }}>Rs. {Number(item.rental_price).toLocaleString()}/day</div>
                  </button>
                ))}
              </div>
            </div>

            {cart.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, color: 'var(--gold)', fontFamily: 'Cinzel,serif', marginBottom: 8 }}>
                  RENTAL ITEMS
                </div>
                {cart.map(c => (
                  <div key={c.item_id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '8px 0', borderBottom: '1px solid var(--border)',
                  }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{c.item_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Rs. {Number(c.rental_price).toLocaleString()} × {c.quantity}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ fontWeight: 600 }}>
                        Rs. {Number(c.rental_price * c.quantity).toLocaleString()}
                      </div>
                      <button className="btn btn-danger" style={{ padding: '5px 8px' }}
                        onClick={() => setCart(cart.filter(x => x.item_id !== c.item_id))}>
                        <Trash2 size={13}/>
                      </button>
                    </div>
                  </div>
                ))}
                <div style={{
                  display: 'flex', justifyContent: 'space-between',
                  padding: '12px 0 0', fontFamily: 'Cinzel,serif',
                }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Rental Fee</span>
                  <span style={{ color: 'var(--gold)', fontSize: 18 }}>
                    Rs. {Number(cartTotal).toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            <div style={{
              background: 'rgba(201,168,76,0.05)', border: '1px solid var(--border)',
              borderRadius: 10, padding: '10px 14px', fontSize: 13,
              color: 'var(--text-muted)', marginBottom: 16,
            }}>
              ⏰ Due date will be automatically set to <strong style={{ color: 'var(--gold)' }}>3 days</strong> from today
            </div>

            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => { setModal(false); setCart([]); }}>
                Cancel
              </button>
              <button className="btn btn-gold" onClick={handleCreateRental} disabled={saving}>
                {saving ? 'Creating...' : 'Create Rental'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {returnModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-title">Return Rental</div>
            <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--surface2)', borderRadius: 10 }}>
              <div style={{ fontSize: 13, marginBottom: 4 }}>
                <strong>{returnModal.customer_name}</strong> · {returnModal.rental_no}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Due: {new Date(returnModal.due_date).toLocaleDateString()}
                {returnModal.days_overdue > 0 &&
                  <span style={{ color: 'var(--danger)', marginLeft: 8 }}>
                    {returnModal.days_overdue} days overdue
                  </span>
                }
              </div>
            </div>

            <div className="form-group">
              <label>Late Fee (Rs.)</label>
              <input type="number" value={returnForm.late_fee}
                onChange={e => setReturnForm({ ...returnForm, late_fee: Number(e.target.value) })}
                placeholder="0.00"/>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <input type="checkbox" id="refund" checked={returnForm.refund_deposit}
                onChange={e => setReturnForm({ ...returnForm, refund_deposit: e.target.checked })}
                style={{ width: 'auto' }}/>
              <label htmlFor="refund" style={{ fontSize: 14, color: 'var(--text)', cursor: 'pointer' }}>
                Refund deposit (Rs. {Number(returnModal.deposit_amount).toLocaleString()})
              </label>
            </div>

            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setReturnModal(null)}>Cancel</button>
              <button className="btn btn-success" onClick={handleReturn} disabled={saving}>
                {saving ? 'Processing...' : 'Confirm Return'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}