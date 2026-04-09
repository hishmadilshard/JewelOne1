const db = require('../config/db');

// Generate rental number
const generateRentalNo = async () => {
  const year = new Date().getFullYear();
  const [rows] = await db.query(
    `SELECT COUNT(*) AS count FROM rentals WHERE YEAR(rent_date) = ?`, [year]
  );
  const count = rows[0].count + 1;
  return `RNT-${year}-${String(count).padStart(4, '0')}`;
};

// GET /api/rentals - Get all rentals
const getAllRentals = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        r.*,
        c.full_name AS customer_name,
        c.phone     AS customer_phone,
        u.full_name AS created_by,
        DATEDIFF(NOW(), r.due_date) AS days_overdue
      FROM rentals r
      JOIN customers c ON r.customer_id = c.customer_id
      JOIN users u     ON r.user_id     = u.user_id
      ORDER BY r.rent_date DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/rentals/active - Get active rentals
const getActiveRentals = async (req, res) => {
  try {
    const [rows] = await db.query(`SELECT * FROM view_active_rentals`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/rentals/overdue - Get overdue rentals
const getOverdueRentals = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        r.*,
        c.full_name AS customer_name,
        c.phone     AS customer_phone,
        DATEDIFF(NOW(), r.due_date) AS days_overdue
      FROM rentals r
      JOIN customers c ON r.customer_id = c.customer_id
      WHERE r.due_date < NOW()
        AND r.status IN ('active', 'overdue')
      ORDER BY days_overdue DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/rentals/:id - Get single rental with items
const getRentalById = async (req, res) => {
  try {
    const [rental] = await db.query(`
      SELECT 
        r.*,
        c.full_name AS customer_name,
        c.phone     AS customer_phone,
        u.full_name AS created_by
      FROM rentals r
      JOIN customers c ON r.customer_id = c.customer_id
      JOIN users u     ON r.user_id     = u.user_id
      WHERE r.rental_id = ?
    `, [req.params.id]);

    if (rental.length === 0)
      return res.status(404).json({ message: 'Rental not found' });

    const [items] = await db.query(`
      SELECT 
        ri.*,
        i.item_name,
        i.barcode,
        c.category_name
      FROM rental_items ri
      JOIN items i      ON ri.item_id    = i.item_id
      JOIN categories c ON i.category_id = c.category_id
      WHERE ri.rental_id = ?
    `, [req.params.id]);

    const [deposit] = await db.query(
      `SELECT * FROM deposits WHERE rental_id = ?`,
      [req.params.id]
    );

    res.json({ ...rental[0], items, deposit: deposit[0] || null });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/rentals - Create new rental
const createRental = async (req, res) => {
  const {
    customer_id,
    items,          // [{ item_id, quantity, rental_price }]
    deposit_amount,
    notes
  } = req.body;

  if (!customer_id)
    return res.status(400).json({ message: 'Customer is required' });
  if (!items || items.length === 0)
    return res.status(400).json({ message: 'At least one item is required' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const rental_no = await generateRentalNo();

    // Due date = 3 days from now
    const due_date = new Date();
    due_date.setDate(due_date.getDate() + 3);

    // Calculate rental fee
    let rental_fee = 0;
    for (const item of items) {
      rental_fee += item.rental_price * item.quantity;
    }

    const total_amount = rental_fee + (deposit_amount || 0);

    // Insert rental header
    const [rentalResult] = await conn.query(`
      INSERT INTO rentals 
        (rental_no, customer_id, user_id, due_date,
         rental_fee, deposit_amount, total_amount, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      rental_no,
      customer_id,
      req.user.user_id,
      due_date,
      rental_fee,
      deposit_amount || 0,
      total_amount,
      notes || null
    ]);

    const rental_id = rentalResult.insertId;

    // Insert rental items & update item status
    for (const item of items) {
      await conn.query(`
        INSERT INTO rental_items 
          (rental_id, item_id, quantity, rental_price)
        VALUES (?, ?, ?, ?)
      `, [rental_id, item.item_id, item.quantity, item.rental_price]);

      // Update item status to rented
      await conn.query(`
        UPDATE items SET status = 'rented', quantity = quantity - ?
        WHERE item_id = ?
      `, [item.quantity, item.item_id]);
    }

    // Insert deposit record
    if (deposit_amount && deposit_amount > 0) {
      await conn.query(`
        INSERT INTO deposits (rental_id, amount_paid)
        VALUES (?, ?)
      `, [rental_id, deposit_amount]);
    }

    // Update customer total rentals
    await conn.query(`
      UPDATE customers 
      SET total_rentals = total_rentals + 1
      WHERE customer_id = ?
    `, [customer_id]);

    await conn.commit();

    res.status(201).json({
      message:      'Rental created successfully',
      rental_id,
      rental_no,
      due_date,
      rental_fee,
      total_amount
    });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    conn.release();
  }
};

// PUT /api/rentals/:id/return - Return rental
const returnRental = async (req, res) => {
  const { late_fee, refund_deposit, notes } = req.body;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rental] = await conn.query(
      `SELECT * FROM rentals WHERE rental_id = ?`,
      [req.params.id]
    );

    if (rental.length === 0)
      return res.status(404).json({ message: 'Rental not found' });

    if (rental[0].status === 'returned')
      return res.status(400).json({ message: 'Rental already returned' });

    const lateFee = late_fee || 0;

    // Update rental status
    await conn.query(`
      UPDATE rentals SET
        status      = 'returned',
        return_date = NOW(),
        late_fee    = ?,
        notes       = COALESCE(?, notes)
      WHERE rental_id = ?
    `, [lateFee, notes || null, req.params.id]);

    // Update rental items status
    await conn.query(`
      UPDATE rental_items SET item_status = 'returned'
      WHERE rental_id = ?
    `, [req.params.id]);

    // Restore item stock & status
    const [rentalItems] = await conn.query(
      `SELECT * FROM rental_items WHERE rental_id = ?`,
      [req.params.id]
    );

    for (const ri of rentalItems) {
      await conn.query(`
        UPDATE items SET 
          status   = 'available',
          quantity = quantity + ?
        WHERE item_id = ?
      `, [ri.quantity, ri.item_id]);
    }

    // Update deposit refund
    if (refund_deposit) {
      await conn.query(`
        UPDATE deposits SET
          amount_refunded = amount_paid,
          refund_date     = NOW(),
          refund_status   = 'refunded'
        WHERE rental_id = ?
      `, [req.params.id]);
    }

    await conn.commit();
    res.json({ message: 'Rental returned successfully' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: 'Server error', error: err.message });
  } finally {
    conn.release();
  }
};

// GET /api/rentals/report - Rental report
const getRentalReport = async (req, res) => {
  const { from, to } = req.query;
  const dateFrom = from || new Date().toISOString().split('T')[0];
  const dateTo   = to   || new Date().toISOString().split('T')[0];

  try {
    const [summary] = await db.query(`
      SELECT 
        COUNT(*)                                              AS total_rentals,
        SUM(rental_fee)                                       AS total_rental_fee,
        SUM(late_fee)                                         AS total_late_fees,
        SUM(CASE WHEN status = 'returned'  THEN 1 ELSE 0 END) AS returned,
        SUM(CASE WHEN status = 'active'    THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN status = 'overdue'   THEN 1 ELSE 0 END) AS overdue
      FROM rentals
      WHERE DATE(rent_date) BETWEEN ? AND ?
    `, [dateFrom, dateTo]);

    const [rentals] = await db.query(`
      SELECT 
        r.*,
        c.full_name AS customer_name,
        c.phone     AS customer_phone
      FROM rentals r
      JOIN customers c ON r.customer_id = c.customer_id
      WHERE DATE(r.rent_date) BETWEEN ? AND ?
      ORDER BY r.rent_date DESC
    `, [dateFrom, dateTo]);

    res.json({ from: dateFrom, to: dateTo, summary: summary[0], rentals });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = {
  getAllRentals,
  getActiveRentals,
  getOverdueRentals,
  getRentalById,
  createRental,
  returnRental,
  getRentalReport
};