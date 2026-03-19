const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');

router.get('/partners', authenticateToken, requireRestaurant, (req, res) => {
  const partners = db.find('delivery_partners', { restaurant_id: req.restaurantId });
  res.json({ partners });
});

router.post('/partners', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { name, phone, vehicleNumber, vehicleType } = req.body;
    
    const partner = db.insert('delivery_partners', {
      restaurant_id: req.restaurantId,
      name,
      phone,
      vehicleNumber,
      vehicleType,
      isActive: true,
      currentLat: null,
      currentLng: null,
      status: 'offline'
    });

    res.json({ partner });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/partners/:id/location', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { lat, lng } = req.body;

    const partner = db.findOne('delivery_partners', { id });
    if (!partner) {
      return res.status(404).json({ error: 'Partner not found' });
    }

    db.update('delivery_partners', { id }, { currentLat: lat, currentLng: lng });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/partners/:id/status', authenticateToken, (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    db.update('delivery_partners', { id }, { status });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;