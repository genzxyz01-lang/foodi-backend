const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../database/db');
const { authenticateToken, requireRole, generateToken } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

router.get('/', authenticateToken, requireRole(['super_admin']), (req, res) => {
  try {
    const restaurants = db.getAll('restaurants');
    res.json({ restaurants });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', authenticateToken, requireRole(['super_admin', 'restaurant_owner']), (req, res) => {
  try {
    const restaurant = db.findById('restaurants', req.params.id);
    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }
    res.json({ restaurant });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', authenticateToken, requireRole(['super_admin']), async (req, res) => {
  try {
    const { 
      name, email, phone, address, cuisine, logo, 
      primaryColor, customDomain, ownerName, ownerEmail, ownerPassword
    } = req.body;

    const existing = db.findOne('restaurants', { email });
    if (existing) {
      return res.status(400).json({ error: 'Restaurant email already exists' });
    }

    const restaurantId = uuidv4();
    const restaurant = db.insert('restaurants', {
      id: restaurantId,
      name,
      email,
      phone,
      address,
      cuisine,
      logo,
      primaryColor: primaryColor || '#ff6b35',
      customDomain,
      isActive: true,
      createdAt: new Date().toISOString()
    });

    const hashedPassword = await bcrypt.hash(ownerPassword, 10);
    const owner = db.insert('users', {
      email: ownerEmail,
      password: hashedPassword,
      name: ownerName,
      phone,
      role: 'restaurant_owner',
      restaurant_id: restaurantId,
      isActive: true
    });

    db.insert('restaurant_settings', {
      restaurant_id: restaurantId,
      currency: 'INR',
      currencySymbol: '₹',
      timezone: 'Asia/Kolkata',
      taxPercentage: 0,
      deliveryFee: 0,
      minimumOrder: 0
    });

    db.insert('feature_flags', {
      restaurant_id: restaurantId,
      walletEnabled: false,
      loyaltyEnabled: false,
      tableBookingEnabled: false,
      deliveryTrackingEnabled: true
    });

    db.insert('payment_gateway_settings', {
      restaurant_id: restaurantId,
      razorpayEnabled: false,
      codEnabled: true
    });

    res.json({ restaurant, owner: { ...owner, password: undefined } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', authenticateToken, requireRole(['super_admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = db.findById('restaurants', id);
    
    if (!restaurant) {
      return res.status(404).json({ error: 'Restaurant not found' });
    }

    const updated = db.update('restaurants', { id }, req.body);
    res.json({ restaurant: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', authenticateToken, requireRole(['super_admin']), (req, res) => {
  try {
    const { id } = req.params;
    db.update('restaurants', { id }, { isActive: false });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id/stats', authenticateToken, requireRole(['super_admin', 'restaurant_owner']), (req, res) => {
  try {
    const restaurantId = req.params.id;
    
    const totalOrders = db.find('orders', { restaurant_id: restaurantId }).length;
    const totalRevenue = db.find('orders', { 
      restaurant_id: restaurantId, 
      paymentStatus: 'completed' 
    }).reduce((sum, order) => sum + order.totalAmount, 0);
    
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = db.find('orders', { 
      restaurant_id: restaurantId 
    }).filter(o => o.createdAt.startsWith(today)).length;

    const activeUsers = db.find('users', { 
      restaurant_id: restaurantId, 
      role: 'customer' 
    }).length;

    res.json({
      totalOrders,
      totalRevenue,
      todayOrders,
      activeUsers
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;