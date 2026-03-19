const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRestaurant, (req, res) => {
  const notifications = db.find('notifications', { user_id: req.user.id });
  res.json({ notifications: notifications.reverse() });
});

router.post('/send', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { title, message, type = 'general', targetUsers } = req.body;

    let users = [];
    if (targetUsers === 'all') {
      users = db.find('users', { restaurant_id: req.restaurantId, role: 'customer' });
    } else if (targetUsers === 'all_delivery') {
      users = db.find('delivery_partners', { restaurant_id: req.restaurantId });
    }

    const notifications = users.map(user => {
      return db.insert('notifications', {
        user_id: user.id,
        restaurant_id: req.restaurantId,
        title,
        message,
        type,
        isRead: false,
        createdAt: new Date().toISOString()
      });
    });

    res.json({ success: true, count: notifications.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id/read', authenticateToken, requireRestaurant, (req, res) => {
  const notification = db.findOne('notifications', { id: req.params.id, user_id: req.user.id });
  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }
  db.update('notifications', { id: req.params.id }, { isRead: true });
  res.json({ success: true });
});

router.put('/read-all', authenticateToken, requireRestaurant, (req, res) => {
  const notifications = db.find('notifications', { user_id: req.user.id, isRead: false });
  notifications.forEach(n => {
    db.update('notifications', { id: n.id }, { isRead: true });
  });
  res.json({ success: true });
});

module.exports = router;