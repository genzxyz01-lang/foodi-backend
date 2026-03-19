const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../database/db');
const { generateToken, authenticateToken, requireRole } = require('../middleware/auth');

router.post('/register', async (req, res) => {
  try {
    const { email, password, name, phone, role = 'customer', restaurant_id } = req.body;

    const existingUser = db.findOne('users', { email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const user = db.insert('users', {
      email,
      password: hashedPassword,
      name,
      phone,
      role,
      restaurant_id: restaurant_id || null,
      isActive: true,
      fcmToken: null
    });

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      restaurant_id: user.restaurant_id
    });

    res.json({ user: { ...user, password: undefined }, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, restaurant_id } = req.body;

    let user = db.findOne('users', { email });
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (restaurant_id && user.restaurant_id && user.restaurant_id !== restaurant_id) {
      return res.status(401).json({ error: 'Invalid credentials for this restaurant' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is disabled' });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      restaurant_id: user.restaurant_id
    });

    res.json({ user: { ...user, password: undefined }, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/firebase-auth', async (req, res) => {
  try {
    const { firebaseUid, email, name, phone, role = 'customer', restaurant_id } = req.body;

    let user = db.findOne('users', { firebaseUid });
    
    if (!user) {
      user = db.insert('users', {
        firebaseUid,
        email,
        name,
        phone,
        role,
        restaurant_id: restaurant_id || null,
        isActive: true
      });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      restaurant_id: user.restaurant_id
    });

    res.json({ user, token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/me', authenticateToken, (req, res) => {
  const user = db.findById('users', req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  res.json({ user: { ...user, password: undefined } });
});

router.put('/update-fcm', authenticateToken, (req, res) => {
  const { fcmToken } = req.body;
  const user = db.update('users', { id: req.user.id }, { fcmToken });
  res.json({ success: true, user: { ...user, password: undefined } });
});

module.exports = router;