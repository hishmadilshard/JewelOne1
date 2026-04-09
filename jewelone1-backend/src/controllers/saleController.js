const db     = require('../config/db');
const bwip   = require('bwip-js');

// ── helpers ──────────────────────────────────────────────────

const generateInvoiceNo = async () => {
  const year = new Date().getFullYear();
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count FROM sales WHERE YEAR(sale_date) = ?`, [year]
  );
  const count = rows[0].count + 1;
  return `INV-${year}-${String(count).padStart(4, '0')}`;
};

// Generate barcode as base64 PNG
const generateBarcode = (code) => {
  return new Promise((resolve, reject) => {
    bwip.toBuffer({
      bcid:        'code128',
      text:        code,
      scale:       2,
      height:      10,
      includetext: true,
      textxalign:  'center',
    }, (err, png) => {
      if (err) reject(err);
      else resolve(`data:image/png;base64,${png.toString('base64')}`);
    });
  });
};

// Send SMS (plug in your real SMS API here)
const sendSMS = async (phone, message) => {
  // Replace with Twilio / Dialog API
  console.log(`📱 SMS → ${phone}: ${message}`);
  return true;
};

// ── controllers ──────────────────────────────────────────────

// GET /api/sales
const getAllSales = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*,
             c.full_name AS customer_name,
             c.phone     AS customer_phone,
             u.full_name AS served_by
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.customer_id
      LEFT JOIN users u     ON s.user_id     = u.user_id
      ORDER BY s.sale_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/sales/:id  – full invoice with barcode
const getSaleById = async (req, res) => {
  try {
    const [sale] = await db.query(`
      SELECT s.*,
             c.full_name AS customer_name,
             c.phone     AS customer_phone,
             u.full_name AS served_by
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.customer_id
      LEFT JOIN users u     ON s.user_id     = u.user_id
      WHERE s.sale_id = ?
    `, [req.params.id]);

    if (sale.length === 0)
      return res.status(404).json({ message: 'Sale not found' });

    const [items] = await db.query(`
      SELECT si.*, i.item_name, i.barcode, c.category_name
      FROM sale_items si
      JOIN items      i ON si.item_id    = i.item_id
      JOIN categories c ON i.category_id = c.category_id
      WHERE si.sale_id = ?
    `, [req.params.id]);

    // Attach barcode image to each item
    const itemsWithBarcodes = await Promise.all(items.map(async (item) => {
      if (item.barcode) {
        try {
          item.barcode_img = await generateBarcode(item.barcode);
        } catch { item.barcode_img = null; }
      }
      return item;
    }));

    res.json({ ...sale[0], items: itemsWithBarcodes });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/sales  – create sale + auto SMS + auto barcode
const createSale = async (req, res) => {
  const {
    customer_id, items, discount,
    payment_method, notes
  } = req.body;

  if (!items || items.length === 0)
    return res.status(400).json({ message: 'At least one item is required' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const invoice_no = await generateInvoiceNo();

    // Calculate totals
    let subtotal = 0;
    for (const item of items) {
      subtotal += (item.unit_price * item.quantity) - (item.discount || 0);
    }
    const totalDiscount = discount || 0;
    const total_amount  = subtotal - totalDiscount;

    // Insert sale header
    const [saleResult] = await conn.query(`
      INSERT INTO sales
        (invoice_no, customer_id, user_id, subtotal, discount,
         total_amount, payment_method, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      invoice_no, customer_id || null, req.user.user_id,
      subtotal, totalDiscount, total_amount,
      payment_method || 'cash', notes || null
    ]);

    const sale_id = saleResult.insertId;

    // Insert items + auto-generate barcode if missing
    const processedItems = [];
    for (const item of items) {
      const itemDiscount = item.discount || 0;
      const total_price  = (item.unit_price * item.quantity) - itemDiscount;

      await conn.query(`
        INSERT INTO sale_items
          (sale_id, item_id, quantity, unit_price, discount, total_price)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [sale_id, item.item_id, item.quantity,
          item.unit_price, itemDiscount, total_price]);

      // Reduce stock
      await conn.query(
        `UPDATE items SET quantity = quantity - ? WHERE item_id = ?`,
        [item.quantity, item.item_id]
      );

      // Auto-generate barcode if item has none
      const [itemRow] = await conn.query(
        `SELECT barcode, item_name FROM items WHERE item_id = ?`,
        [item.item_id]
      );

      let barcodeValue = itemRow[0].barcode;
      if (!barcodeValue) {
        barcodeValue = `JW${String(item.item_id).padStart(6, '0')}`;
        await conn.query(
          `UPDATE items SET barcode = ? WHERE item_id = ?`,
          [barcodeValue, item.item_id]
        );
      }

      let barcodeImg = null;
      try { barcodeImg = await generateBarcode(barcodeValue); } catch {}

      processedItems.push({
        ...item,
        item_name:   itemRow[0].item_name,
        barcode:     barcodeValue,
        barcode_img: barcodeImg,
        total_price,
      });
    }

    // Record payment
    await conn.query(`
      INSERT INTO payments
        (reference_type, reference_id, amount, payment_method, received_by)
      VALUES ('sale', ?, ?, ?, ?)
    `, [sale_id, total_amount, payment_method || 'cash', req.user.user_id]);

    // Auto-send SMS if customer has phone
    let smsSent = false;
    if (customer_id) {
      const [cust] = await conn.query(
        `SELECT full_name, phone FROM customers WHERE customer_id = ?`,
        [customer_id]
      );
      if (cust.length > 0 && cust[0].phone) {
        const msg =
          `Dear ${cust[0].full_name}, thank you for shopping at JewelOne1! ` +
          `Invoice: ${invoice_no} | Total: Rs. ${total_amount.toLocaleString()}. ` +
          `We appreciate your business! - JewelOne1`;
        try {
          await sendSMS(cust[0].phone, msg);
          await conn.query(`
            INSERT INTO sms_logs
              (customer_id, phone_number, message, sms_type, status, sent_at)
            VALUES (?, ?, ?, 'other', 'sent', NOW())
          `, [customer_id, cust[0].phone, msg]);
          smsSent = true;
        } catch {
          await conn.query(`
            INSERT INTO sms_logs
              (customer_id, phone_number, message, sms_type, status)
            VALUES (?, ?, ?, 'other', 'failed')
          `, [customer_id, cust[0].phone, msg]);
        }
      }
    }

    await conn.commit();

    res.status(201).json({
      message:      'Sale created successfully',
      sale_id,
      invoice_no,
      total_amount,
      sms_sent:     smsSent,
      items:        processedItems,
    });

  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    conn.release();
  }
};

// GET /api/sales/:id/invoice  – full invoice data for printing
const getInvoice = async (req, res) => {
  try {
    const [sale] = await db.query(`
      SELECT s.*,
             c.full_name AS customer_name,
             c.phone     AS customer_phone,
             c.address   AS customer_address,
             u.full_name AS served_by
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.customer_id
      LEFT JOIN users u     ON s.user_id     = u.user_id
      WHERE s.sale_id = ?
    `, [req.params.id]);

    if (sale.length === 0)
      return res.status(404).json({ message: 'Sale not found' });

    const [items] = await db.query(`
      SELECT si.*, i.item_name, i.barcode, cat.category_name
      FROM sale_items si
      JOIN items      i   ON si.item_id    = i.item_id
      JOIN categories cat ON i.category_id = cat.category_id
      WHERE si.sale_id = ?
    `, [req.params.id]);

    const itemsWithBarcodes = await Promise.all(items.map(async (item) => {
      if (item.barcode) {
        try { item.barcode_img = await generateBarcode(item.barcode); }
        catch { item.barcode_img = null; }
      }
      return item;
    }));

    res.json({
      shop: {
        name:    'JewelOne1',
        address: 'Your Shop Address Here',
        phone:   '0768456788',
        email:   'info@jewelone1.com',
      },
      ...sale[0],
      items: itemsWithBarcodes,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/sales/:id/receipt  – thermal receipt data
const getReceipt = async (req, res) => {
  try {
    const [sale] = await db.query(`
      SELECT s.*,
             c.full_name AS customer_name,
             c.phone     AS customer_phone,
             u.full_name AS served_by
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.customer_id
      LEFT JOIN users u     ON s.user_id     = u.user_id
      WHERE s.sale_id = ?
    `, [req.params.id]);

    if (sale.length === 0)
      return res.status(404).json({ message: 'Sale not found' });

    const [items] = await db.query(`
      SELECT si.quantity, si.unit_price, si.total_price, i.item_name
      FROM sale_items si
      JOIN items i ON si.item_id = i.item_id
      WHERE si.sale_id = ?
    `, [req.params.id]);

    res.json({
      shop_name:    'JewelOne1',
      shop_phone:   '0768456788',
      shop_address: 'Your Shop Address Here',
      ...sale[0],
      items,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/sales/report/daily
const getDailySalesReport = async (req, res) => {
  const { date } = req.query;
  const targetDate = date || new Date().toISOString().split('T')[0];
  try {
    const [summary] = await db.query(`
      SELECT COUNT(*) AS total_invoices,
             SUM(total_amount) AS total_revenue,
             SUM(discount)     AS total_discount
      FROM sales WHERE DATE(sale_date) = ?
    `, [targetDate]);
    const [sales] = await db.query(`
      SELECT s.*, c.full_name AS customer_name
      FROM sales s
      LEFT JOIN customers c ON s.customer_id = c.customer_id
      WHERE DATE(s.sale_date) = ?
      ORDER BY s.sale_date DESC
    `, [targetDate]);
    res.json({ date: targetDate, summary: summary[0], sales });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/sales/report/monthly
const getMonthlySalesReport = async (req, res) => {
  const y = req.query.year  || new Date().getFullYear();
  const m = req.query.month || new Date().getMonth() + 1;
  try {
    const [summary] = await db.query(`
      SELECT COUNT(*) AS total_invoices,
             SUM(total_amount) AS total_revenue,
             SUM(discount)     AS total_discount
      FROM sales WHERE YEAR(sale_date) = ? AND MONTH(sale_date) = ?
    `, [y, m]);
    const [daily] = await db.query(`
      SELECT DATE(sale_date) AS sale_day,
             COUNT(*)        AS total_invoices,
             SUM(total_amount) AS total_revenue
      FROM sales
      WHERE YEAR(sale_date) = ? AND MONTH(sale_date) = ?
      GROUP BY DATE(sale_date) ORDER BY sale_day ASC
    `, [y, m]);
    res.json({ year: y, month: m, summary: summary[0], daily });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getAllSales, getSaleById, createSale,
  getInvoice, getReceipt,
  getDailySalesReport, getMonthlySalesReport,
};