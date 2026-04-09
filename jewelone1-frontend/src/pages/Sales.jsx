import { useEffect, useState } from 'react';
import api from '../api/axios';
import { Plus, Search, ShoppingCart, Trash2, FileText, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import Invoice from '../components/Invoice';
import Receipt from '../components/Receipt';

export default function Sales() {
  const [sales,     setSales]     = useState([]);
  const [items,     setItems]     = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search,    setSearch]    = useState('');
  const [modal,     setModal]     = useState(false);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [cart,      setCart]      = useState([]);
  const [form,      setForm]      = useState({
    customer_id: '', discount: 0, payment_method: 'cash', notes: '',
  });
  const [invoice,   setInvoice]   = useState(null);
  const [receipt,   setReceipt]   = useState(null);
  const [phoneSearch, setPhoneSearch] = useState('');

  const load = async () => {
    setLoading(true);
    const [s, i, c] = await Promise.all([
      api.get('/sales'), api.get('/items'), api.get('/customers'),
    ]);
    setSales(s.data); setItems(i.data); setCustomers(c.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Auto-find customer by phone
  const handlePhoneSearch = (phone) => {
    setPhoneSearch(phone);
    const found = customers.find(c => c.phone === phone);
    if (found) {
      setForm(f => ({ ...f, customer_id: found.customer_id }));
      toast.success(`Customer found: ${found.full_name}`);
    } else {
      setForm(f => ({ ...f, customer_id: '' }));
    }
  };

  const filtered = sales.filter(s =>
    (s.invoice_no || '').includes(search) ||
    (s.customer_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const addToCart = (item) => {
    const exists = cart.find(c => c.item_id === item.item_id);
    if (exists) {
      setCart(cart.map(c => c.item_id === item.item_id
        ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, {
        item_id: item.item_id, item_name: item.item_name,
        unit_price: item.selling_price, quantity: 1, discount: 0,
      }]);
    }
  };

  const removeFromCart = (item_id) => setCart(cart.filter(c => c.item_id !== item_id));

  const cartTotal = cart.reduce((sum, c) =>
    sum + (c.unit_price * c.quantity) - (c.discount || 0), 0
  ) - (Number(form.discount) || 0);

  const handleCreateSale = async () => {
    if (cart.length === 0) return toast.error('Add at least one item');
    setSaving(true);
    try {
      const res = await api.post('/sales', {
        customer_id:    form.customer_id || null,
        items:          cart,
        discount:       Number(form.discount) || 0,
        payment_method: form.payment_method,
        notes:          form.notes,
      });

      toast.success(`Sale created! Invoice: ${res.data.invoice_no}`);
      if (res.data.sms_sent) toast.success('📱 SMS sent to customer!');

      // Load invoice & receipt automatically
      const [invRes, recRes] = await Promise.all([
        api.get(`/sales/${res.data.sale_id}/invoice`),
        api.get(`/sales/${res.data.sale_id}/receipt`),
      ]);

      setModal(false);
      setCart([]);
      setPhoneSearch('');
      setForm({ customer_id: '', discount: 0, payment_method: 'cash', notes: '' });
      load();

      // Show invoice first, then receipt after close
      setInvoice(invRes.data);
      setReceipt(recRes.data);

    } catch (err) {
      toast.error(err.response?.data?.message || 'Error creating sale');
    } finally { setSaving(false); }
  };

  const openInvoice = async (sale_id) => {
    try {
      const res = await api.get(`/sales/${sale_id}/invoice`);
      setInvoice(res.data);
    } catch { toast.error('Could not load invoice'); }
  };

  const openReceipt = async (sale_id) => {
    try {
      const res = await api.get(`/sales/${sale_id}/receipt`);
      setReceipt(res.data);
    } catch { toast.error('Could not load receipt'); }
  };

  return (
    <div className="fade-in">
      <div className="page-title"><ShoppingCart size={20}/> Sales</div>

      <div className="top-bar">
        <div className="search-bar">
          <Search size={15} color="var(--text-muted)"/>
          <input placeholder="Search invoice or customer..."
            value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <button className="btn btn-gold" onClick={() => setModal(true)}>
          <Plus size={16}/> New Sale
        </button>
      </div>

      {/* Sales Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading
          ? <div className="loading"><span className="spinner"/>Loading...</div>
          : filtered.length === 0
            ? <div className="empty-state"><ShoppingCart size={40}/><p>No sales yet</p></div>
            : <table>
                <thead>
                  <tr>
                    <th>Invoice No</th><th>Date</th><th>Customer</th>
                    <th>Total</th><th>Payment</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(s => (
                    <tr key={s.sale_id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--gold)' }}>
                        {s.invoice_no}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {new Date(s.sale_date).toLocaleString()}
                      </td>
                      <td>{s.customer_name || 'Walk-in'}</td>
                      <td style={{ fontWeight: 600 }}>
                        Rs. {Number(s.total_amount).toLocaleString()}
                      </td>
                      <td>
                        <span className="badge badge-info">{s.payment_method}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="btn btn-outline"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                            onClick={() => openInvoice(s.sale_id)}
                            title="View Invoice">
                            <FileText size={13}/> Invoice
                          </button>
                          <button className="btn btn-outline"
                            style={{ padding: '6px 10px', fontSize: 12 }}
                            onClick={() => openReceipt(s.sale_id)}
                            title="Print Receipt">
                            <Printer size={13}/> Receipt
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
        }
      </div>

      {/* New Sale Modal */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth: 720 }}>
            <div className="modal-title">New Sale</div>

            {/* Phone Search */}
            <div className="form-group">
              <label>Customer Phone Number</label>
              <input
                id="phone-search"
                name="phone-search"
                type="tel"
                placeholder="Enter phone to find customer automatically..."
                value={phoneSearch}
                onChange={e => handlePhoneSearch(e.target.value)}
              />
              {form.customer_id && (
                <div style={{
                  fontSize: 12, color: 'var(--success)', marginTop: 4,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}>
                  ✅ {customers.find(c => c.customer_id == form.customer_id)?.full_name}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Or Select Customer</label>
                <select
                  id="customer-select"
                  name="customer-select"
                  value={form.customer_id}
                  onChange={e => setForm({ ...form, customer_id: e.target.value })}>
                  <option value="">Walk-in Customer</option>
                  {customers.map(c => (
                    <option key={c.customer_id} value={c.customer_id}>
                      {c.full_name} - {c.phone}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Payment Method</label>
                <select
                  id="payment-method"
                  name="payment-method"
                  value={form.payment_method}
                  onChange={e => setForm({ ...form, payment_method: e.target.value })}>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="transfer">Bank Transfer</option>
                </select>
              </div>
            </div>

            {/* Items Grid */}
            <div className="form-group">
              <label>Select Items</label>
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(3,1fr)',
                gap: 8, maxHeight: 180, overflowY: 'auto',
              }}>
                {items.filter(i => i.status === 'available' && i.selling_price > 0).map(item => (
                  <button key={item.item_id} onClick={() => addToCart(item)}
                    className="btn btn-outline"
                    style={{ fontSize: 12, padding: '8px', textAlign: 'left', display: 'block' }}>
                    <div style={{ fontWeight: 500, marginBottom: 2 }}>{item.item_name}</div>
                    <div style={{ color: 'var(--gold)', fontSize: 11 }}>
                      Rs. {Number(item.selling_price).toLocaleString()}
                    </div>
                    {!item.barcode && (
                      <div style={{ color: 'var(--warning)', fontSize: 10, marginTop: 2 }}>
                        ⚡ Barcode will be auto-generated
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Cart */}
            {cart.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{
                  fontSize: 12, color: 'var(--gold)',
                  fontFamily: 'Cinzel,serif', marginBottom: 8,
                }}>CART</div>
                {cart.map(c => (
                  <div key={c.item_id} style={{
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 0', borderBottom: '1px solid var(--border)',
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{c.item_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Rs. {Number(c.unit_price).toLocaleString()} × {c.quantity}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input type="number" min="1" value={c.quantity}
                        onChange={e => setCart(cart.map(x => x.item_id === c.item_id
                          ? { ...x, quantity: parseInt(e.target.value) || 1 } : x))}
                        style={{ width: 60, padding: '4px 8px', textAlign: 'center' }}/>
                      <div style={{ width: 90, textAlign: 'right', fontWeight: 600 }}>
                        Rs. {Number(c.unit_price * c.quantity).toLocaleString()}
                      </div>
                      <button className="btn btn-danger" style={{ padding: '5px 8px' }}
                        onClick={() => removeFromCart(c.item_id)}>
                        <Trash2 size={13}/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Discount (Rs.)</label>
                <input
                  id="discount"
                  name="discount"
                  type="number"
                  value={form.discount}
                  onChange={e => setForm({ ...form, discount: e.target.value })}/>
              </div>
              <div style={{
                background: 'rgba(201,168,76,0.08)',
                border: '1px solid var(--gold-dim)',
                borderRadius: 10, padding: '12px 16px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Total</span>
                <span style={{ fontFamily: 'Cinzel,serif', fontSize: 20, color: 'var(--gold)' }}>
                  Rs. {Number(cartTotal).toLocaleString()}
                </span>
              </div>
            </div>

            {/* SMS Notice */}
            {form.customer_id && (
              <div style={{
                marginTop: 12, padding: '10px 14px',
                background: 'rgba(76,175,125,0.08)',
                border: '1px solid rgba(76,175,125,0.3)',
                borderRadius: 8, fontSize: 12,
                color: 'var(--success)',
              }}>
                📱 SMS will be automatically sent to{' '}
                <strong>
                  {customers.find(c => c.customer_id == form.customer_id)?.full_name}
                </strong>{' '}
                after checkout
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn-outline"
                onClick={() => { setModal(false); setCart([]); setPhoneSearch(''); }}>
                Cancel
              </button>
              <button className="btn btn-gold" onClick={handleCreateSale} disabled={saving}>
                {saving ? 'Processing...' : '✅ Complete Sale'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {invoice && (
        <Invoice
          data={invoice}
          onClose={() => setInvoice(null)}
        />
      )}

      {/* Receipt Modal */}
      {receipt && !invoice && (
        <Receipt
          data={receipt}
          onClose={() => setReceipt(null)}
        />
      )}
    </div>
  );
}