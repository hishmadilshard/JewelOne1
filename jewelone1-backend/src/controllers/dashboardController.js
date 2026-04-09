const db = require('../config/db');

// GET /api/dashboard - Get all dashboard stats
const getDashboardStats = async (req, res) => {
  try {
    // Today's sales
    const [todaySales] = await db.query(`
      SELECT 
        COUNT(*)          AS total_invoices,
        COALESCE(SUM(total_amount), 0) AS total_revenue
      FROM sales
      WHERE DATE(sale_date) = CURDATE()
    `);

    // Today's rentals
    const [todayRentals] = await db.query(`
      SELECT COUNT(*) AS count
      FROM rentals
      WHERE DATE(rent_date) = CURDATE()
    `);

    // Active rentals
    const [activeRentals] = await db.query(`
      SELECT COUNT(*) AS count
      FROM rentals
      WHERE status = 'active'
    `);

    // Overdue rentals
    const [overdueRentals] = await db.query(`
      SELECT COUNT(*) AS count
      FROM rentals
      WHERE due_date < NOW()
        AND status IN ('active', 'overdue')
    `);

    // Low stock items
    const [lowStock] = await db.query(`
      SELECT COUNT(*) AS count
      FROM view_low_stock
    `);

    // Monthly revenue (last 6 months)
    const [monthlyRevenue] = await db.query(`
      SELECT 
        DATE_FORMAT(sale_date, '%Y-%m') AS month,
        SUM(total_amount)               AS revenue
      FROM sales
      WHERE sale_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
      ORDER BY month ASC
    `);

    // Monthly rentals (last 6 months)
    const [monthlyRentals] = await db.query(`
      SELECT 
        DATE_FORMAT(rent_date, '%Y-%m') AS month,
        COUNT(*)                         AS total
      FROM rentals
      WHERE rent_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(rent_date, '%Y-%m')
      ORDER BY month ASC
    `);

    // Top 5 most rented items
    const [topRentedItems] = await db.query(`
      SELECT 
        i.item_name,
        c.category_name,
        COUNT(ri.rental_item_id) AS times_rented
      FROM rental_items ri
      JOIN items i      ON ri.item_id    = i.item_id
      JOIN categories c ON i.category_id = c.category_id
      GROUP BY ri.item_id
      ORDER BY times_rented DESC
      LIMIT 5
    `);

    // Top 5 most sold items
    const [topSoldItems] = await db.query(`
      SELECT 
        i.item_name,
        c.category_name,
        SUM(si.quantity) AS total_sold
      FROM sale_items si
      JOIN items i      ON si.item_id    = i.item_id
      JOIN categories c ON i.category_id = c.category_id
      GROUP BY si.item_id
      ORDER BY total_sold DESC
      LIMIT 5
    `);

    // Recent 5 overdue rentals
    const [recentOverdue] = await db.query(`
      SELECT 
        r.rental_no,
        c.full_name  AS customer_name,
        c.phone      AS customer_phone,
        r.due_date,
        DATEDIFF(NOW(), r.due_date) AS days_overdue
      FROM rentals r
      JOIN customers c ON r.customer_id = c.customer_id
      WHERE r.due_date < NOW()
        AND r.status IN ('active', 'overdue')
      ORDER BY days_overdue DESC
      LIMIT 5
    `);

    res.json({
      today: {
        sales:   todaySales[0],
        rentals: todayRentals[0].count
      },
      active_rentals:  activeRentals[0].count,
      overdue_rentals: overdueRentals[0].count,
      low_stock_count: lowStock[0].count,
      charts: {
        monthly_revenue: monthlyRevenue,
        monthly_rentals: monthlyRentals
      },
      top_rented_items: topRentedItems,
      top_sold_items:   topSoldItems,
      recent_overdue:   recentOverdue
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { getDashboardStats };