import { useEffect, useState, useRef } from 'react';
import api from '../api/axios';
import {
  Plus, Search, Edit2, Trash2,
  Package, Tag, ScanLine
} from 'lucide-react';
import toast from 'react-hot-toast';
import BarcodeLabel from '../components/BarcodeLabel';

const emptyForm = {
  category_id: '', item_name: '', description: '',
  rental_price: '', selling_price: '',
  quantity: '', low_stock_alert: 2,
};

export default function Inventory() {
  const [items,    setItems]    = useState([]);
  const [cats,     setCats]     = useState([]);
  const [search,   setSearch]   = useState('');
  const [modal,    setModal]    = useState(false);
  const [form,     setForm]     = useState(emptyForm);
  const [editId,   setEditId]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [preview,  setPreview]  = useState(null);   // image preview
  const [imageFile, setImageFile] = useState(null);
  const [labelItem, setLabelItem] = useState(null); // barcode label modal
  const [scanMode,  setScanMode]  = useState(false);
  const [scannedItem, setScannedItem] = useState(null);
  const scanInputRef = useRef();
  const [scanBuffer, setScanBuffer] = useState('');

  const load = async () => {
    setLoading(true);
    const [i, c] = await Promise.all([
      api.get('/items'), api.get('/items/categories')
    ]);
    setItems(i.data); setCats(c.data); setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // ── Barcode Scanner Listener ───────────────────────────
  useEffect(() => {
    if (!scanMode) return;

    let buffer = '';
    let timer  = null;

    const handleKey = async (e) => {
      // Barcode scanners send chars fast then Enter
      if (e.key === 'Enter') {
        if (buffer.length > 2) {
          try {
            const res = await api.get(`/items/barcode/${buffer}`);
            setScannedItem(res.data);
            toast.success(`Found: ${res.data.item_name}`);
          } catch {
            toast.error(`No item found for barcode: ${buffer}`);
          }
        }
        buffer = '';
      } else {
        buffer += e.key;
        clearTimeout(timer);
        timer = setTimeout(() => { buffer = ''; }, 200);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [scanMode]);

  const filtered = items.filter(i =>
    i.item_name.toLowerCase().includes(search.toLowerCase()) ||
    (i.barcode || '').includes(search)
  );

  const openAdd = () => {
    setForm(emptyForm); setEditId(null);
    setPreview(null); setImageFile(null); setModal(true);
  };

  const openEdit = (item) => {
    setForm({
      category_id:    item.category_id,
      item_name:      item.item_name,
      description:    item.description || '',
      rental_price:   item.rental_price,
      selling_price:  item.selling_price,
      quantity:       item.quantity,
      low_stock_alert: item.low_stock_alert,
    });
    setPreview(item.image_url
      ? `http://localhost:5000${item.image_url}` : null);
    setImageFile(null);
    setEditId(item.item_id); setModal(true);
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!form.item_name || !form.category_id)
      return toast.error('Item name and category are required');

    setSaving(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      if (imageFile) data.append('image', imageFile);

      let res;
      if (editId) {
        res = await api.put(`/items/${editId}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Item updated');
      } else {
        res = await api.post('/items', data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        toast.success('Item added! Barcode auto-generated ✅');

        // Auto-open barcode label after adding
        if (res.data.item_id) {
          const labelRes = await api.get(`/items/${res.data.item_id}/barcode-label`);
          setLabelItem(labelRes.data);
        }
      }

      setModal(false); load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error saving item');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this item?')) return;
    try {
      await api.delete(`/items/${id}`);
      toast.success('Item deleted'); load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error');
    }
  };

  const openLabel = async (item) => {
    try {
      const res = await api.get(`/items/${item.item_id}/barcode-label`);
      setLabelItem(res.data);
    } catch { toast.error('Could not load label'); }
  };

  const statusBadge = (s) => {
    const map = {
      available: 'badge-success', rented:  'badge-info',
      damaged:   'badge-danger',  sold:    'badge-warning',
    };
    return <span className={`badge ${map[s] || 'badge-info'}`}>{s}</span>;
  };

  return (
    <div className="fade-in">
      <div className="page-title"><Package size={20}/> Inventory</div>

      <div className="top-bar">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="search-bar">
            <Search size={15} color="var(--text-muted)"/>
            <input placeholder="Search items or barcode..."
              value={search} onChange={e => setSearch(e.target.value)}/>
          </div>

          {/* Barcode Scanner Toggle */}
          <button
            onClick={() => { setScanMode(!scanMode); setScannedItem(null); }}
            className={`btn ${scanMode ? 'btn-gold' : 'btn-outline'}`}
            style={{ gap: 6 }}>
            <ScanLine size={15}/>
            {scanMode ? '🟢 Scanning...' : 'Scan Barcode'}
          </button>
        </div>

        <button className="btn btn-gold" onClick={openAdd}>
          <Plus size={16}/> Add Item
        </button>
      </div>

      {/* Scanner Active Banner */}
      {scanMode && (
        <div style={{
          background:   'rgba(201,168,76,0.08)',
          border:       '1px solid var(--gold-dim)',
          borderRadius: 10, padding: '12px 16px',
          marginBottom: 16, fontSize: 13,
          color:        'var(--gold)',
          display:      'flex', alignItems: 'center', gap: 10,
        }}>
          <ScanLine size={18}/>
          <span>
            <strong>Barcode Scanner Active</strong> — Point your scanner at any barcode.
            The item will appear automatically.
          </span>
          <button onClick={() => { setScanMode(false); setScannedItem(null); }}
            style={{
              marginLeft: 'auto', background: 'transparent',
              border: '1px solid var(--gold-dim)', borderRadius: 6,
              color: 'var(--gold)', padding: '4px 10px', cursor: 'pointer',
              fontSize: 12,
            }}>
            Stop
          </button>
        </div>
      )}

      {/* Scanned Item Card */}
      {scannedItem && (
        <div className="card fade-in" style={{
          marginBottom: 20,
          border:       '1px solid var(--gold)',
          background:   'rgba(201,168,76,0.05)',
        }}>
          <div style={{
            fontFamily:    'Cinzel,serif', fontSize: 13,
            color:         'var(--gold)', marginBottom: 12,
          }}>
            🔍 Scanned Item
          </div>
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Image */}
            {scannedItem.image_url
              ? <img
                  src={`http://localhost:5000${scannedItem.image_url}`}
                  alt={scannedItem.item_name}
                  style={{
                    width: 100, height: 100, objectFit: 'cover',
                    borderRadius: 10, border: '1px solid var(--border)',
                  }}
                />
              : <div style={{
                  width: 100, height: 100, borderRadius: 10,
                  background: 'var(--surface2)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  color: 'var(--text-muted)',
                }}>
                  <Package size={32}/>
                </div>
            }

            {/* Details */}
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>
                {scannedItem.item_name}
              </div>
              <div style={{ marginBottom: 8 }}>
                <span className="badge badge-gold">{scannedItem.category_name}</span>
                <span style={{ marginLeft: 8 }}>{statusBadge(scannedItem.status)}</span>
              </div>
              <div style={{
                display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13,
              }}>
                <div style={{
                  background:   'rgba(201,168,76,0.1)',
                  border:       '1px solid var(--gold-dim)',
                  borderRadius: 8, padding: '8px 14px',
                }}>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    SELL PRICE
                  </div>
                  <div style={{
                    fontFamily: 'Cinzel,serif', fontSize: 16, color: 'var(--gold)',
                  }}>
                    Rs. {Number(scannedItem.selling_price).toLocaleString()}
                  </div>
                </div>
                <div style={{
                  background:   'rgba(74,158,224,0.1)',
                  border:       '1px solid rgba(74,158,224,0.3)',
                  borderRadius: 8, padding: '8px 14px',
                }}>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    RENT PRICE
                  </div>
                  <div style={{
                    fontFamily: 'Cinzel,serif', fontSize: 16, color: 'var(--info)',
                  }}>
                    Rs. {Number(scannedItem.rental_price).toLocaleString()}
                  </div>
                </div>
                <div style={{
                  background:   'var(--surface2)',
                  border:       '1px solid var(--border)',
                  borderRadius: 8, padding: '8px 14px',
                }}>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>STOCK</div>
                  <div style={{ fontFamily: 'Cinzel,serif', fontSize: 16 }}>
                    {scannedItem.quantity}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-gold"
                onClick={() => openLabel(scannedItem)}
                style={{ fontSize: 13 }}>
                <Tag size={14}/> Print Label
              </button>
              <button className="btn btn-outline"
                onClick={() => openEdit(scannedItem)}
                style={{ fontSize: 13 }}>
                <Edit2 size={14}/> Edit Item
              </button>
              <button className="btn btn-outline"
                onClick={() => setScannedItem(null)}
                style={{ fontSize: 13 }}>
                ✕ Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Items Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading
          ? <div className="loading"><span className="spinner"/>Loading...</div>
          : filtered.length === 0
            ? <div className="empty-state">
                <Package size={40}/>
                <p>No items found</p>
              </div>
            : <table>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Item Name</th>
                    <th>Category</th>
                    <th>Barcode</th>
                    <th>Sell Price</th>
                    <th>Rent Price</th>
                    <th>Qty</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(item => (
                    <tr key={item.item_id}>
                      {/* Image */}
                      <td>
                        {item.image_url
                          ? <img
                              src={`http://localhost:5000${item.image_url}`}
                              alt={item.item_name}
                              style={{
                                width: 48, height: 48, objectFit: 'cover',
                                borderRadius: 8, border: '1px solid var(--border)',
                              }}
                            />
                          : <div style={{
                              width: 48, height: 48, borderRadius: 8,
                              background: 'var(--surface2)', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              color: 'var(--text-muted)',
                            }}>
                              <Package size={20}/>
                            </div>
                        }
                      </td>
                      <td style={{ fontWeight: 500 }}>{item.item_name}</td>
                      <td>
                        <span className="badge badge-gold">{item.category_name}</span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>
                        {item.barcode || '—'}
                      </td>
                      <td>Rs. {Number(item.selling_price).toLocaleString()}</td>
                      <td>Rs. {Number(item.rental_price).toLocaleString()}</td>
                      <td>
                        <span style={{
                          color: item.quantity <= item.low_stock_alert
                            ? 'var(--danger)' : 'var(--text)',
                          fontWeight: item.quantity <= item.low_stock_alert ? 700 : 400,
                        }}>
                          {item.quantity}
                        </span>
                      </td>
                      <td>{statusBadge(item.status)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn btn-outline"
                            style={{ padding: '6px 10px' }}
                            title="Print Barcode Label"
                            onClick={() => openLabel(item)}>
                            <Tag size={13}/>
                          </button>
                          <button className="btn btn-outline"
                            style={{ padding: '6px 10px' }}
                            title="Edit"
                            onClick={() => openEdit(item)}>
                            <Edit2 size={13}/>
                          </button>
                          <button className="btn btn-danger"
                            style={{ padding: '6px 10px' }}
                            title="Delete"
                            onClick={() => handleDelete(item.item_id)}>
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

      {/* Add / Edit Modal */}
      {modal && (
        <div className="modal-overlay"
          onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-title">
              {editId ? 'Edit Item' : '✨ Add New Item'}
            </div>

            {/* Image Upload */}
            <div className="form-group">
              <label>Item Image</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 90, height: 90, borderRadius: 12,
                  background: 'var(--surface2)',
                  border: '2px dashed var(--border)',
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'center', overflow: 'hidden',
                  flexShrink: 0,
                }}>
                  {preview
                    ? <img src={preview} alt="preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
                    : <Package size={28} color="var(--text-muted)"/>
                  }
                </div>
                <div style={{ flex: 1 }}>
                  <input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="image-upload" className="btn btn-outline"
                    style={{ cursor: 'pointer', display: 'inline-flex' }}>
                    📷 Choose Image
                  </label>
                  <div style={{
                    fontSize: 11, color: 'var(--text-muted)', marginTop: 6,
                  }}>
                    JPG, PNG or WEBP · Max 5MB
                  </div>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Category *</label>
                <select
                  id="category"
                  value={form.category_id}
                  onChange={e => setForm({ ...form, category_id: e.target.value })}>
                  <option value="">Select category</option>
                  {cats.map(c => (
                    <option key={c.category_id} value={c.category_id}>
                      {c.category_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Item Name *</label>
                <input
                  id="item-name"
                  value={form.item_name}
                  onChange={e => setForm({ ...form, item_name: e.target.value })}
                  placeholder="e.g. Kandyan Necklace Set"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Selling Price (Rs.)</label>
                <input
                  id="selling-price"
                  type="number"
                  value={form.selling_price}
                  onChange={e => setForm({ ...form, selling_price: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Rental Price (Rs.)</label>
                <input
                  id="rental-price"
                  type="number"
                  value={form.rental_price}
                  onChange={e => setForm({ ...form, rental_price: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Quantity</label>
                <input
                  id="quantity"
                  type="number"
                  value={form.quantity}
                  onChange={e => setForm({ ...form, quantity: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Low Stock Alert</label>
                <input
                  id="low-stock"
                  type="number"
                  value={form.low_stock_alert}
                  onChange={e => setForm({ ...form, low_stock_alert: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                id="description"
                rows={2}
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Optional description"
              />
            </div>

            {!editId && (
              <div style={{
                background:   'rgba(76,175,125,0.08)',
                border:       '1px solid rgba(76,175,125,0.2)',
                borderRadius: 8, padding: '10px 14px',
                fontSize:     12, color: 'var(--success)',
                marginBottom: 8,
              }}>
                ✅ Barcode will be <strong>auto-generated</strong> after saving.
                Label will open automatically for printing.
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setModal(false)}>
                Cancel
              </button>
              <button className="btn btn-gold" onClick={handleSave} disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editId ? 'Update Item' : '✨ Add & Generate Barcode'
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barcode Label Modal */}
      {labelItem && (
        <BarcodeLabel
          item={labelItem}
          onClose={() => setLabelItem(null)}
        />
      )}
    </div>
  );
}