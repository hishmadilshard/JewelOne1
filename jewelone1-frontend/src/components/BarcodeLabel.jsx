import { useRef } from 'react';

export default function BarcodeLabel({ item, onClose }) {
  if (!item) return null;
  const labelRef = useRef();

  const handlePrint = () => {
    const content = labelRef.current.innerHTML;
    const win = window.open('', '_blank', 'width=400,height=500');
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Label - ${item.item_name}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: Arial, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              background: #fff;
            }
            .label {
              width: 60mm;
              border: 1px solid #ccc;
              border-radius: 6px;
              padding: 10px;
              text-align: center;
              background: #fff;
            }
            .shop-name {
              font-size: 11px;
              font-weight: bold;
              letter-spacing: 1px;
              color: #8B6914;
              margin-bottom: 6px;
            }
            .item-img {
              width: 60px;
              height: 60px;
              object-fit: cover;
              border-radius: 6px;
              margin-bottom: 6px;
              border: 1px solid #eee;
            }
            .item-name {
              font-size: 12px;
              font-weight: bold;
              margin-bottom: 3px;
              color: #111;
            }
            .category {
              font-size: 10px;
              color: #888;
              margin-bottom: 6px;
            }
            .prices {
              display: flex;
              justify-content: center;
              gap: 10px;
              margin-bottom: 8px;
            }
            .price-box {
              background: #f5f5f5;
              border-radius: 4px;
              padding: 3px 8px;
              font-size: 10px;
            }
            .price-label { color: #888; font-size: 9px; }
            .price-val   { font-weight: bold; color: #111; font-size: 12px; }
            .barcode-img { width: 100%; max-width: 160px; margin: 0 auto; }
            .barcode-no  { font-size: 9px; color: #aaa; margin-top: 2px; }
            .divider {
              border-top: 1px dashed #ddd;
              margin: 6px 0;
            }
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

  const imageUrl = item.image_url
    ? `http://localhost:5000${item.image_url}`
    : null;

  return (
    <div className="modal-overlay">
      <div style={{
        background:    'var(--surface)',
        border:        '1px solid var(--border)',
        borderRadius:  16,
        width:         '100%',
        maxWidth:      480,
        overflow:      'hidden',
        display:       'flex',
        flexDirection: 'column',
        maxHeight:     '90vh',
      }}>

        {/* Top Bar */}
        <div style={{
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          padding:        '16px 20px',
          borderBottom:   '1px solid var(--border)',
          background:     'var(--surface2)',
        }}>
          <div>
            <div style={{
              fontFamily: 'Cinzel,serif',
              color:      'var(--gold)',
              fontSize:   15,
              fontWeight: 600,
            }}>
              🏷️ Barcode Label
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
              {item.item_name}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={handlePrint} style={{
              background:   'var(--gold)', color: '#000',
              border:       'none', borderRadius: 8,
              padding:      '10px 20px', fontWeight: 700,
              fontSize:     14, cursor: 'pointer',
              fontFamily:   'DM Sans,sans-serif',
              boxShadow:    '0 2px 8px rgba(201,168,76,0.4)',
            }}>
              🖨️ Print Label
            </button>
            <button onClick={onClose} style={{
              background:   'transparent',
              border:       '1px solid var(--border)',
              borderRadius: 8, padding: '10px 16px',
              color:        'var(--text)', fontSize: 14,
              cursor:       'pointer', fontFamily: 'DM Sans,sans-serif',
            }}>
              ✕ Close
            </button>
          </div>
        </div>

        {/* Label Preview */}
        <div style={{ padding: 32, overflowY: 'auto', flex: 1 }}>

          {/* Preview box */}
          <div style={{
            background:    '#fff',
            color:         '#111',
            borderRadius:  10,
            padding:       '20px',
            maxWidth:      260,
            margin:        '0 auto',
            boxShadow:     '0 4px 24px rgba(0,0,0,0.25)',
            textAlign:     'center',
            fontFamily:    'Arial, sans-serif',
          }}
            ref={labelRef}
          >
            {/* Shop Name */}
            <div style={{
              fontSize:      11, fontWeight: 'bold',
              letterSpacing: 1, color: '#8B6914', marginBottom: 8,
            }}>
              💎 JEWELONE1
            </div>

            <div style={{ borderTop: '1px dashed #ddd', marginBottom: 10 }}/>

            {/* Item Image */}
            {imageUrl && (
              <img
                src={imageUrl}
                alt={item.item_name}
                style={{
                  width: 80, height: 80, objectFit: 'cover',
                  borderRadius: 8, marginBottom: 8,
                  border: '1px solid #eee', display: 'block',
                  margin: '0 auto 8px',
                }}
              />
            )}

            {/* Item Name */}
            <div style={{ fontSize: 13, fontWeight: 'bold', marginBottom: 3 }}>
              {item.item_name}
            </div>

            {/* Category */}
            <div style={{ fontSize: 10, color: '#888', marginBottom: 8 }}>
              {item.category_name}
            </div>

            {/* Prices */}
            <div style={{
              display: 'flex', justifyContent: 'center',
              gap: 8, marginBottom: 10,
            }}>
              {item.selling_price > 0 && (
                <div style={{
                  background: '#fff8e6', border: '1px solid #C9A84C',
                  borderRadius: 6, padding: '4px 10px',
                }}>
                  <div style={{ fontSize: 9, color: '#888' }}>SELL PRICE</div>
                  <div style={{ fontSize: 13, fontWeight: 'bold', color: '#8B6914' }}>
                    Rs. {Number(item.selling_price).toLocaleString()}
                  </div>
                </div>
              )}
              {item.rental_price > 0 && (
                <div style={{
                  background: '#f0f8ff', border: '1px solid #4A9EE0',
                  borderRadius: 6, padding: '4px 10px',
                }}>
                  <div style={{ fontSize: 9, color: '#888' }}>RENT PRICE</div>
                  <div style={{ fontSize: 13, fontWeight: 'bold', color: '#1a6ea8' }}>
                    Rs. {Number(item.rental_price).toLocaleString()}
                  </div>
                </div>
              )}
            </div>

            <div style={{ borderTop: '1px dashed #ddd', marginBottom: 10 }}/>

            {/* Barcode */}
            {item.barcode_img
              ? <img
                  src={item.barcode_img}
                  alt={item.barcode}
                  style={{ width: '100%', maxWidth: 180, display: 'block', margin: '0 auto' }}
                />
              : <div style={{ fontSize: 12, color: '#aaa' }}>No barcode</div>
            }
            <div style={{ fontSize: 9, color: '#aaa', marginTop: 4 }}>
              {item.barcode}
            </div>
          </div>
        </div>

        {/* Bottom Print Bar */}
        <div style={{
          padding:    '14px 20px',
          borderTop:  '1px solid var(--border)',
          background: 'var(--surface2)',
          display:    'flex', gap: 10,
        }}>
          <button onClick={handlePrint} style={{
            flex:         1,
            background:   'var(--gold)', color: '#000',
            border:       'none', borderRadius: 8,
            padding:      '12px', fontWeight: 700,
            fontSize:     15, cursor: 'pointer',
            fontFamily:   'DM Sans,sans-serif',
            boxShadow:    '0 2px 8px rgba(201,168,76,0.4)',
          }}>
            🖨️ Print Label
          </button>
          <button onClick={onClose} style={{
            background:   'transparent',
            border:       '1px solid var(--border)',
            borderRadius: 8, padding: '12px 20px',
            color:        'var(--text)', fontSize: 14,
            cursor:       'pointer', fontFamily: 'DM Sans,sans-serif',
          }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}