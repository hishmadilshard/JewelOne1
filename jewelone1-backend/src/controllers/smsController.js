const db   = require('../config/db');
const https = require('https');

// NOTE: Replace with your real Twilio or Dialog SMS credentials in .env
const sendSMS = async (phone, message) => {
  // --- TWILIO EXAMPLE ---
  // const twilio = require('twilio');
  // const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  // await client.messages.create({
  //   body: message, from: process.env.TWILIO_PHONE, to: phone
  // });

  // Placeholder - replace with real SMS API
  console.log(`📱 SMS to ${phone}: ${message}`);
  return true;
};

// POST /api/sms/send - Send manual SMS
const sendManualSMS = async (req, res) => {
  const { phone, message, rental_id, customer_id, sms_type } = req.body;

  if (!phone || !message)
    return res.status(400).json({ message: 'Phone and message are required' });

  try {
    await sendSMS(phone, message);

    await db.query(`
      INSERT INTO sms_logs 
        (rental_id, customer_id, phone_number, message, sms_type, status, sent_at)
      VALUES (?, ?, ?, ?, ?, 'sent', NOW())
    `, [
      rental_id   || null,
      customer_id || null,
      phone,
      message,
      sms_type    || 'other'
    ]);

    res.json({ message: 'SMS sent successfully' });
  } catch (err) {
    await db.query(`
      INSERT INTO sms_logs 
        (rental_id, customer_id, phone_number, message, sms_type, status)
      VALUES (?, ?, ?, ?, ?, 'failed')
    `, [rental_id || null, customer_id || null, phone, message, sms_type || 'other']);

    res.status(500).json({ message: 'Failed to send SMS', error: err.message });
  }
};

// POST /api/sms/overdue - Send overdue alerts to all overdue customers
const sendOverdueAlerts = async (req, res) => {
  try {
    const [overdueRentals] = await db.query(`
      SELECT 
        r.rental_id,
        r.rental_no,
        r.due_date,
        c.customer_id,
        c.full_name,
        c.phone,
        GROUP_CONCAT(i.item_name SEPARATOR ', ') AS items,
        DATEDIFF(NOW(), r.due_date) AS days_overdue
      FROM rentals r
      JOIN customers c    ON r.customer_id = c.customer_id
      JOIN rental_items ri ON r.rental_id  = ri.rental_id
      JOIN items i         ON ri.item_id   = i.item_id
      WHERE r.due_date < NOW()
        AND r.status IN ('active', 'overdue')
        AND r.sms_sent = FALSE
      GROUP BY r.rental_id
    `);

    if (overdueRentals.length === 0)
      return res.json({ message: 'No overdue rentals found' });

    let sentCount = 0;

    for (const rental of overdueRentals) {
      const message =
        `JewelOne1 Alert: Dear ${rental.full_name}, ` +
        `your rental (${rental.rental_no}) for ${rental.items} ` +
        `was due on ${new Date(rental.due_date).toDateString()}. ` +
        `Please return immediately. Call: 0768456788`;

      try {
        await sendSMS(rental.phone, message);

        await db.query(`
          INSERT INTO sms_logs 
            (rental_id, customer_id, phone_number, message, sms_type, status, sent_at)
          VALUES (?, ?, ?, ?, 'overdue', 'sent', NOW())
        `, [rental.rental_id, rental.customer_id, rental.phone, message]);

        // Mark SMS as sent & update rental status
        await db.query(`
          UPDATE rentals SET sms_sent = TRUE, status = 'overdue'
          WHERE rental_id = ?
        `, [rental.rental_id]);

        sentCount++;
      } catch (err) {
        await db.query(`
          INSERT INTO sms_logs 
            (rental_id, customer_id, phone_number, message, sms_type, status)
          VALUES (?, ?, ?, ?, 'overdue', 'failed')
        `, [rental.rental_id, rental.customer_id, rental.phone, message]);
      }
    }

    res.json({
      message:   `Overdue alerts sent`,
      total:     overdueRentals.length,
      sent:      sentCount
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/sms/logs - Get SMS history
const getSMSLogs = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        sl.*,
        c.full_name AS customer_name
      FROM sms_logs sl
      LEFT JOIN customers c ON sl.customer_id = c.customer_id
      ORDER BY sl.created_at DESC
      LIMIT 100
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { sendManualSMS, sendOverdueAlerts, getSMSLogs };