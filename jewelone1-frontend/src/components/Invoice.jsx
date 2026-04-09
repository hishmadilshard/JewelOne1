export default function Invoice({ data, onClose }) {
  if (!data) return null;

  const handlePrint = () => window.print();

  return (
    <>
      {/* Print styles */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #invoice-print, #invoice-print * { visibility: visible; }
          #invoice-print {
            position: fixed; inset: 0;
            background: white; color: black;
            padding: 30px; font-family: Arial, sans-serif;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="modal-overlay">
        <div className="modal" style={{ maxWidth: 720, padding: 0, overflow: 'hidden' }}>

          {/* Action Bar */}
          <div className="no-print" style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '16px 24px', borderBottom: '1px solid var(--border)',
          }}>
            <h3 style={{ fontFamily: 'Cinzel,serif', color: 'var(--gold)', fontSize: 16 }}>
              Invoice — {data.invoice_no}
            </h3>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-gold" onClick={handlePrint}>🖨️ Print Invoice</button>
              <button className="btn btn-outline" onClick={onClose}>Close</button>
            </div>
          </div>

          {/* Invoice Content */}
          <div id="invoice-print" style={{ padding: 32, background: 'white', color: '#111' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 28 }}>
              <div>
                <div style={{
                  fontFamily: 'Georgia, serif', fontSize: 26,
                  fontWeight: 700, color: '#8B6914', marginBottom: 4,
                }}>
                  💎 {data.shop?.name || 'JewelOne1'}
                </div>
                <div style={{ fontSize: 12, color: '#555', lineHeight: 1.8 }}>
                  {data.shop?.address}<br/>
                  📞 {data.shop?.phone}<br/>
                  ✉️ {data.shop?.email}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  fontSize: 22, fontWeight: 700,
                  color: '#8B6914', marginBottom: 8,
                }}>INVOICE</div>
                <table style={{ fontSize: 12, marginLeft: 'auto' }}>
                  <tbody>
                    <tr>
                      <td style={{ color: '#777', paddingRight: 12 }}>Invoice No:</td>
                      <td style={{ fontWeight: 600 }}>{data.invoice_no}</td>
                    </tr>
                    <tr>
                      <td style={{ color: '#777' }}>Date:</td>
                      <td>{new Date(data.sale_date).toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td style={{ color: '#777' }}>Served By:</td>
                      <td>{data.served_by}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Divider */}
            <div style={{ borderTop: '2px solid #C9A84C', marginBottom: 20 }}/>

            {/* Customer Info */}
            {data.customer_name && (
              <div style={{
                background: '#fafafa', border: '1px solid #eee',
                borderRadius: 8, padding: '12px 16px', marginBottom: 20,
              }}>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 4 }}>BILL TO</div>
                <div style={{ fontWeight: 600 }}>{data.customer_name}</div>
                {data.customer_phone && (
                  <div style={{ fontSize: 12, color: '#555' }}>📞 {data.customer_phone}</div>
                )}
                {data.customer_address && (
                  <div style={{ fontSize: 12, color: '#555' }}>{data.customer_address}</div>
                )}
              </div>
            )}

            {/* Items Table */}
            <table style={{
              width: '100%', borderCollapse: 'collapse',
              marginBottom: 20, fontSize: 13,
            }}>
              <thead>
                <tr style={{ background: '#C9A84C' }}>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: '#fff' }}>#</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: '#fff' }}>Item</th>
                  <th style={{ padding: '10px 12px', textAlign: 'left', color: '#fff' }}>Category</th>
                  <th style={{ padding: '10px 12px', textAlign: 'center', color: '#fff' }}>Qty</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: '#fff' }}>Unit Price</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right', color: '#fff' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.items?.map((item, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '10px 12px', color: '#888' }}>{i + 1}</td>
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ fontWeight: 500 }}>{item.item_name}</div>
                      {item.barcode && (
                        <div style={{ fontSize: 10, color: '#aaa' }}>#{item.barcode}</div>
                      )}
                    </td>
                    <td style={{ padding: '10px 12px', color: '#666', fontSize: 12 }}>
                      {item.category_name}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                      Rs. {Number(item.unit_price).toLocaleString()}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600 }}>
                      Rs. {Number(item.total_price).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 28 }}>
              <table style={{ fontSize: 13, minWidth: 260 }}>
                <tbody>
                  <tr>
                    <td style={{ padding: '6px 16px', color: '#666' }}>Subtotal</td>
                    <td style={{ padding: '6px 16px', textAlign: 'right' }}>
                      Rs. {Number(data.subtotal).toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px 16px', color: '#666' }}>Discount</td>
                    <td style={{ padding: '6px 16px', textAlign: 'right', color: 'green' }}>
                      - Rs. {Number(data.discount).toLocaleString()}
                    </td>
                  </tr>
                  <tr style={{ borderTop: '2px solid #C9A84C' }}>
                    <td style={{ padding: '10px 16px', fontWeight: 700, fontSize: 15 }}>
                      TOTAL
                    </td>
                    <td style={{
                      padding: '10px 16px', textAlign: 'right',
                      fontWeight: 700, fontSize: 15, color: '#8B6914',
                    }}>
                      Rs. {Number(data.total_amount).toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 16px', color: '#666', fontSize: 12 }}>
                      Payment Method
                    </td>
                    <td style={{ padding: '4px 16px', textAlign: 'right',
                      fontSize: 12, textTransform: 'capitalize' }}>
                      {data.payment_method}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Barcodes Section */}
            {data.items?.some(i => i.barcode_img) && (
              <div style={{ borderTop: '1px dashed #ccc', paddingTop: 20, marginBottom: 20 }}>
                <div style={{ fontSize: 11, color: '#888', marginBottom: 12 }}>
                  ITEM BARCODES
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                  {data.items.filter(i => i.barcode_img).map((item, i) => (
                    <div key={i} style={{ textAlign: 'center' }}>
                      <img src={item.barcode_img} alt={item.barcode}
                        style={{ height: 50, display: 'block', marginBottom: 4 }}/>
                      <div style={{ fontSize: 10, color: '#555' }}>{item.item_name}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer */}
            <div style={{
              borderTop: '2px solid #C9A84C', paddingTop: 16,
              textAlign: 'center', fontSize: 12, color: '#888',
            }}>
              <div style={{ fontWeight: 600, color: '#8B6914', marginBottom: 4 }}>
                Thank you for shopping at JewelOne1! 💎
              </div>
              <div>Please keep this invoice for your records.</div>
              <div style={{ marginTop: 4 }}>📞 0768456788</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}