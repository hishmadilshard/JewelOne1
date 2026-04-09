import { useEffect, useState } from 'react';
import api from '../api/axios';
import { Plus, Search, Edit2, Trash2, Users, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const emptyForm = { full_name: '', phone: '', address: '', nic: '', email: '', notes: '' };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search,    setSearch]    = useState('');
  const [modal,     setModal]     = useState(false);
  const [form,      setForm]      = useState(emptyForm);
  const [editId,    setEditId]    = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);

  const load = async () => {
    setLoading(true);
    const r = await api.get('/customers');
    setCustomers(r.data); setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = customers.filter(c =>
    c.full_name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) || (c.nic || '').includes(search)
  );

  const openAdd  = () => { setForm(emptyForm); setEditId(null); setModal(true); };
  const openEdit = (c) => {
    setForm({
      full_name: c.full_name, phone: c.phone,
      address: c.address || '', nic: c.nic || '',
      email: c.email || '', notes: c.notes || '',
    });
    setEditId(c.customer_id); setModal(true);
  };

  const handleSave = async () => {
    if (!form.full_name || !form.phone)
      return toast.error('Name and phone are required');
    setSaving(true);
    try {
      if (editId) {
        await api.put(`/customers/${editId}`, form);
        toast.success('Customer updated');
      } else {
        await api.post('/customers', form);
        toast.success('Customer added');
      }
      setModal(false); load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving customer');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this customer?')) return;
    try {
      await api.delete(`/customers/${id}`);
      toast.success('Customer deleted'); load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete customer');
    }
  };

  return (
    <div className="fade-in">
      <div className="page-title"><Users size={20}/> Customers</div>

      <div className="top-bar">
        <div className="search-bar">
          <Search size={15} color="var(--text-muted)"/>
          <input placeholder="Search by name, phone, NIC..."
            value={search} onChange={e => setSearch(e.target.value)}/>
        </div>
        <button className="btn btn-gold" onClick={openAdd}>
          <Plus size={16}/> Add Customer
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading
          ? <div className="loading"><span className="spinner"/>Loading...</div>
          : filtered.length === 0
            ? <div className="empty-state"><Users size={40}/><p>No customers found</p></div>
            : <table>
                <thead>
                  <tr>
                    <th>Name</th><th>Phone</th><th>NIC</th>
                    <th>Address</th><th>Total Rentals</th><th>Active</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(c => (
                    <tr key={c.customer_id}>
                      <td style={{ fontWeight: 500 }}>{c.full_name}</td>
                      <td>{c.phone}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.nic || '—'}</td>
                      <td style={{ fontSize: 12 }}>{c.address || '—'}</td>
                      <td><span className="badge badge-info">{c.total_rentals || 0}</span></td>
                      <td><span className="badge badge-warning">{c.active_rentals || 0}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button className="btn btn-outline" style={{ padding: '6px 10px' }}
                            onClick={() => openEdit(c)}>
                            <Edit2 size={13}/>
                          </button>
                          <button className="btn btn-danger" style={{ padding: '6px 10px' }}
                            onClick={() => handleDelete(c.customer_id)}>
                            <Trash2 size={13}/>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
        }
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-title">{editId ? 'Edit Customer' : 'Add Customer'}</div>

            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input value={form.full_name}
                  onChange={e => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Customer full name"/>
              </div>
              <div className="form-group">
                <label>Phone *</label>
                <input value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  placeholder="07XXXXXXXX"/>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>NIC</label>
                <input value={form.nic}
                  onChange={e => setForm({ ...form, nic: e.target.value })}
                  placeholder="National ID (optional)"/>
              </div>
              <div className="form-group">
                <label>Email</label>
                <input value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="Optional"/>
              </div>
            </div>

            <div className="form-group">
              <label>Address</label>
              <textarea rows={2} value={form.address}
                onChange={e => setForm({ ...form, address: e.target.value })}
                placeholder="Address"/>
            </div>

            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-gold" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : editId ? 'Update' : 'Add Customer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}