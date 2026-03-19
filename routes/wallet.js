const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant } = require('../middleware/auth');

router.get('/balance', authenticateToken, requireRestaurant, (req, res) => {
  const wallet = db.findOne('wallets', { user_id: req.user.id, restaurant_id: req.restaurantId });
  res.json({ balance: wallet?.balance || 0 });
});

router.post('/add', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const { amount } = req.body;
    if (amount <= 0) return res.status(400).json({ error: 'Invalid amount' });

    let wallet = db.findOne('wallets', { user_id: req.user.id, restaurant_id: req.restaurantId });
    if (!wallet) {
      wallet = db.insert('wallets', {
        user_id: req.user.id,
        restaurant_id: req.restaurantId,
        balance: amount
      });
    } else {
      wallet = db.update('wallets', { id: wallet.id }, { balance: wallet.balance + amount });
    }

    db.insert('transactions', {
      wallet_id: wallet.id,
      user_id: req.user.id,
      restaurant_id: req.restaurantId,
      type: 'credit',
      amount,
      description: 'Wallet top-up',
      createdAt: new Date().toISOString()
    });

    res.json({ balance: wallet.balance });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/deduct', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const { amount, orderId } = req.body;

    const wallet = db.findOne('wallets', { user_id: req.user.id, restaurant_id: req.restaurantId });
    if (!wallet || wallet.balance < amount) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    const updated = db.update('wallets', { id: wallet.id }, { balance: wallet.balance - amount });

    db.insert('transactions', {
      wallet_id: wallet.id,
      user_id: req.user.id,
      restaurant_id: req.restaurantId,
      type: 'debit',
      amount,
      orderId,
      description: 'Order payment',
      createdAt: new Date().toISOString()
    });

    res.json({ balance: updated.balance });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/transactions', authenticateToken, requireRestaurant, (req, res) => {
  const transactions = db.find('transactions', { user_id: req.user.id, restaurant_id: req.restaurantId });
  res.json({ transactions: transactions.reverse() });
});

module.exports = router;