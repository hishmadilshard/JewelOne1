import { useRef } from 'react';

export default function Receipt({ data, onClose }) {
  if (!data) return null;
  const receiptRef = useRef();

  const handlePrint = () => {
    const content = receiptRef.current.innerHTML;
    const win = window.open('', '_blank', 'width=400,height=700');
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt - ${data.invoice_no}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: 13px;
              width: 80mm;
              padding: 10px;
              color: #000;
              background: #fff;
            }
            .center   { text-align: center; }
            .right    { text-align: right; }
            .bold     { font-weight: bold; }
            .divider  { border-top: 1px dashed #000; margin: 8px 0; }
            .row      { display: flex; justify-content: space-between; margin: 3px 0; }
            .large    { font-size: 16px; font-weight: bold; }
            .xlarge   { font-size: 20px; font-weight: bold; }
            .small    { font-size: 11px; }
            .total-row {
              display: flex; justify-content: space-between;
              font-size: 16px; font-weight: bold;
              border-top: 2px solid #000;
              border-bottom: 2px solid #000;
              padding: 6px 0; margin: 6px 0;
            }
            .logo     { font-size: 22px; font-weight: bold; margin-bottom: 2px; }
            .tagline  { font-size: 10px; letter-spacing: 2px; }
            .thank-you { font-size: 13px; font-weight: bold; margin: 4px 0; }
            .item-name { font-weight: bold; font-size: 12px; }
            .item-line { font-size: 11px; color: #333; }
          </style>
        </head>
        <body>
          ${content}
          <script>window.onload = () => { window.print(); window.close(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const now   = new Date(data.sale_date);
  const dateStr = now.toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
  const timeStr = now.toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit'
  });

  return (
    <>
      {/* ── Overlay & Modal ── */}
      <div className="modal-overlay">
        <div style={{
          background:    'var(--surface)',
          border:        '1px solid var(--border)',
          borderRadius:  16,
          width:         '100%',
          maxWidth:      460,
          overflow:      'hidden',
          display:       'flex',
          flexDirection: 'column',
          maxHeight:     '90vh',
        }}>

          {/* ── Top Action Bar (always visible) ── */}
          <div style={{
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'space-between',
            padding:        '16px 20px',
            borderBottom:   '1px solid var(--border)',
            background:     'var(--surface2)',
            flexShrink:     0,
          }}>
            <div>
              <div style={{
                fontFamily: 'Cinzel,serif',
                color:      'var(--gold)',
                fontSize:   15,
                fontWeight: 600,
              }}>
                🖨️ Thermal Receipt
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                {data.invoice_no}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={handlePrint}
                style={{
                  background:    'var(--gold)',
                  color:         '#000',
                  border:        'none',
                  borderRadius:  8,
                  padding:       '10px 20px',
                  fontWeight:    700,
                  fontSize:      14,
                  cursor:        'pointer',
                  display:       'flex',
                  alignItems:    'center',
                  gap:           7,
                  fontFamily:    'DM Sans, sans-serif',
                  boxShadow:     '0 2px 8px rgba(201,168,76,0.4)',
                  transition:    'all 0.2s',
                }}
                onMouseEnter={e => e.target.style.background = '#E8C97A'}
                onMouseLeave={e => e.target.style.background = 'var(--gold)'}
              >
                🖨️ Print Receipt
              </button>
              <button
                onClick={onClose}
                style={{
                  background:   'transparent',
                  border:       '1px solid var(--border)',
                  borderRadius: 8,
                  padding:      '10px 16px',
                  color:        'var(--text)',
                  fontSize:     14,
                  cursor:       'pointer',
                  fontFamily:   'DM Sans, sans-serif',
                  transition:   'all 0.2s',
                }}
              >
                ✕ Close
              </button>
            </div>
          </div>

          {/* ── Receipt Preview ── */}
          <div style={{ overflowY: 'auto', padding: '24px', flex: 1 }}>
            <div style={{
              background:   '#fff',
              color:        '#000',
              borderRadius: 8,
              padding:      '20px 16px',
              fontFamily:   "'Courier New', Courier, monospace",
              fontSize:     13,
              boxShadow:    '0 4px 24px rgba(0,0,0,0.25)',
              maxWidth:     320,
              margin:       '0 auto',
            }}
              ref={receiptRef}
            >
              {/* Shop Header */}
              <div style={{ textAlign: 'center', marginBottom: 10 }}>
                <div style={{ fontSize: 22, fontWeight: 'bold' }}>💎 JewelOne1</div>
                <div style={{
                  fontSize: 10, letterSpacing: 2,
                  textTransform: 'uppercase', marginTop: 2,
                }}>
                  Jewellery Shop
                </div>
                <div style={{ fontSize: 11, marginTop: 6 }}>{data.shop_address}</div>
                <div style={{ fontSize: 11 }}>Tel: {data.shop_phone}</div>
              </div>

              <div style={{ borderTop: '1px dashed #000', margin: '8px 0' }}/>

              {/* Invoice Info */}
              <div style={{ fontSize: 11, lineHeight: 1.8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Invoice</span>
                  <span style={{ fontWeight: 'bold' }}>{data.invoice_no}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Date</span><span>{dateStr}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Time</span><span>{timeStr}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Cashier</span><span>{data.served_by}</span>
                </div>
                {data.customer_name && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Customer</span>
                    <span style={{ fontWeight: 'bold' }}>{data.customer_name}</span>
                  </div>
                )}
                {data.customer_phone && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Phone</span><span>{data.customer_phone}</span>
                  </div>
                )}
              </div>

              <div style={{ borderTop: '1px dashed #000', margin: '8px 0' }}/>

              {/* Column Headers */}
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                fontSize: 11, fontWeight: 'bold',
                borderBottom: '1px solid #000', paddingBottom: 4, marginBottom: 6,
              }}>
                <span style={{ flex: 2 }}>Item</span>
                <span style={{ textAlign: 'center', flex: 1 }}>Qty</span>
                <span style={{ textAlign: 'right', flex: 1 }}>Price</span>
                <span style={{ textAlign: 'right', flex: 1 }}>Total</span>
              </div>

              {/* Items */}
              {data.items?.map((item, i) => (
                <div key={i} style={{ marginBottom: 8 }}>
                  <div style={{ fontWeight: 'bold', fontSize: 12 }}>{item.item_name}</div>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    fontSize: 11, color: '#333',
                  }}>
                    <span style={{ flex: 2 }}></span>
                    <span style={{ textAlign: 'center', flex: 1 }}>{item.quantity}</span>
                    <span style={{ textAlign: 'right', flex: 1 }}>
                      {Number(item.unit_price).toLocaleString()}
                    </span>
                    <span style={{ textAlign: 'right', flex: 1, fontWeight: 'bold' }}>
                      {Number(item.total_price).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}

              <div style={{ borderTop: '1px dashed #000', margin: '8px 0' }}/>

              {/* Subtotal & Discount */}
              <div style={{ fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span>Subtotal</span>
                  <span>Rs. {Number(data.subtotal).toLocaleString()}</span>
                </div>
                {Number(data.discount) > 0 && (
                  <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    marginBottom: 3, color: '#228B22',
                  }}>
                    <span>Discount</span>
                    <span>- Rs. {Number(data.discount).toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* Total */}
              <div style={{
                display:        'flex',
                justifyContent: 'space-between',
                fontSize:       17,
                fontWeight:     'bold',
                borderTop:      '2px solid #000',
                borderBottom:   '2px solid #000',
                padding:        '7px 0',
                margin:         '6px 0',
              }}>
                <span>TOTAL</span>
                <span>Rs. {Number(data.total_amount).toLocaleString()}</span>
              </div>

              {/* Payment Method */}
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                fontSize: 12, marginBottom: 4,
              }}>
                <span>Payment</span>
                <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>
                  {data.payment_method}
                </span>
              </div>

              <div style={{ borderTop: '1px dashed #000', margin: '10px 0' }}/>

              {/* Items Count */}
              <div style={{
                textAlign: 'center', fontSize: 11, marginBottom: 8, color: '#555',
              }}>
                {data.items?.length} item(s) purchased
              </div>

              {/* Footer */}
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 14, fontWeight: 'bold', marginBottom: 3 }}>
                  *** Thank You! ***
                </div>
                <div style={{ fontSize: 11 }}>Please visit us again 💎</div>
                <div style={{ fontSize: 11, marginTop: 4 }}>
                  JewelOne1 · {data.shop_phone}
                </div>
                <div style={{ fontSize: 10, marginTop: 6, color: '#777' }}>
                  {data.invoice_no} · {dateStr} {timeStr}
                </div>
              </div>
            </div>
          </div>

          {/* ── Bottom Print Bar (always visible) ── */}
          <div style={{
            padding:      '14px 20px',
            borderTop:    '1px solid var(--border)',
            background:   'var(--surface2)',
            display:      'flex',
            gap:          10,
            flexShrink:   0,
          }}>
            <button
              onClick={handlePrint}
              style={{
                flex:        1,
                background:  'var(--gold)',
                color:       '#000',
                border:      'none',
                borderRadius: 8,
                padding:     '12px',
                fontWeight:  700,
                fontSize:    15,
                cursor:      'pointer',
                fontFamily:  'DM Sans, sans-serif',
                boxShadow:   '0 2px 8px rgba(201,168,76,0.4)',
              }}
            >
              🖨️ Print Receipt
            </button>
            <button
              onClick={onClose}
              style={{
                background:   'transparent',
                border:       '1px solid var(--border)',
                borderRadius: 8,
                padding:      '12px 20px',
                color:        'var(--text)',
                fontSize:     14,
                cursor:       'pointer',
                fontFamily:   'DM Sans, sans-serif',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}