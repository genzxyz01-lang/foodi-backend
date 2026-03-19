const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');

router.get('/sales', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let orders = db.find('orders', { restaurant_id: req.restaurantId });
    
    if (startDate) {
      orders = orders.filter(o => o.createdAt >= startDate);
    }
    if (endDate) {
      orders = orders.filter(o => o.createdAt <= endDate);
    }

    const totalSales = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = orders.length;
    const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

    const byDay = {};
    orders.forEach(order => {
      const day = order.createdAt.split('T')[0];
      if (!byDay[day]) {
        byDay[day] = { orders: 0, sales: 0 };
      }
      byDay[day].orders++;
      byDay[day].sales += order.totalAmount;
    });

    res.json({
      totalSales,
      totalOrders,
      avgOrderValue,
      byDay
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/orders', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    
    let orders = db.find('orders', { restaurant_id: req.restaurantId });
    
    if (status) {
      orders = orders.filter(o => o.status === status);
    }
    if (startDate) {
      orders = orders.filter(o => o.createdAt >= startDate);
    }
    if (endDate) {
      orders = orders.filter(o => o.createdAt <= endDate);
    }

    res.json({ orders, total: orders.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/export/csv', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    let orders = db.find('orders', { restaurant_id: req.restaurantId });
    
    if (startDate) {
      orders = orders.filter(o => o.createdAt >= startDate);
    }
    if (endDate) {
      orders = orders.filter(o => o.createdAt <= endDate);
    }

    const csv = [
      'Order ID,Date,Items,Total Amount,Status,Payment Status',
      ...orders.map(o => 
        `${o.id},${o.createdAt},"${o.items.map(i => i.name).join(', ')}",${o.totalAmount},${o.status},${o.paymentStatus}`
      )
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=sales-report.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;