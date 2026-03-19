const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');

function generateQRToken(tableNumber, restaurantId) {
  const data = `${tableNumber}-${restaurantId}-${Date.now()}`;
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 16);
}

router.get('/', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const qrCodes = db.find('qr_bookings', { restaurant_id: req.restaurantId });
    res.json({ qrCodes });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/generate', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { tableNumber, tableName } = req.body;

    const token = generateQRToken(tableNumber, req.restaurantId);
    
    const qrCode = db.insert('qr_bookings', {
      restaurant_id: req.restaurantId,
      tableNumber,
      tableName,
      token,
      isActive: true,
      scans: 0
    });

    res.json({ qrCode, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/scan', (req, res) => {
  try {
    const { token } = req.body;

    const qrCode = db.findOne('qr_bookings', { token, isActive: true });
    if (!qrCode) {
      return res.status(404).json({ error: 'Invalid QR code' });
    }

    db.update('qr_bookings', { id: qrCode.id }, { scans: qrCode.scans + 1 });

    const restaurant = db.findById('restaurants', qrCode.restaurant_id);
    
    res.json({ 
      valid: true, 
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        logo: restaurant.logo,
        primaryColor: restaurant.primaryColor
      },
      table: {
        number: qrCode.tableNumber,
        name: qrCode.tableName
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    db.update('qr_bookings', { id }, { isActive: false });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;