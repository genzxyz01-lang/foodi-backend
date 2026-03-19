const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant } = require('../middleware/auth');

router.get('/', authenticateToken, requireRestaurant, (req, res) => {
  const { date, status } = req.query;
  let bookings = db.find('qr_bookings', { restaurant_id: req.restaurantId });
  
  if (date) {
    bookings = bookings.filter(b => b.createdAt.startsWith(date));
  }
  
  res.json({ bookings });
});

router.post('/', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const { name, phone, date, time, partySize, tableId } = req.body;
    
    const booking = db.insert('qr_bookings', {
      restaurant_id: req.restaurantId,
      name,
      phone,
      date,
      time,
      partySize,
      tableId,
      status: 'confirmed',
      createdAt: new Date().toISOString()
    });

    res.json({ booking });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id/status', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  const { status } = req.body;
  const booking = db.findOne('qr_bookings', { id: req.params.id, restaurant_id: req.restaurantId });
  
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found' });
  }

  const updated = db.update('qr_bookings', { id: req.params.id }, { status });
  res.json({ booking: updated });
});

router.delete('/:id', authenticateToken, requireRestaurant, (req, res) => {
  const booking = db.findOne('qr_bookings', { id: req.params.id, restaurant_id: req.restaurantId });
  
  if (!booking) {
    return res.status(404).json({ error: 'Booking not found' });
  }

  db.update('qr_bookings', { id: req.params.id }, { status: 'cancelled' });
  res.json({ success: true });
});

module.exports = router;