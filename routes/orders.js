const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const ORDER_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];

router.get('/', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    const query = { restaurant_id: req.restaurantId };
    
    if (status) {
      query.status = status;
    }

    let orders = db.find('orders', query);
    orders = orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    const total = orders.length;
    orders = orders.slice(parseInt(offset), parseInt(offset) + parseInt(limit));

    res.json({ orders, total });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const order = db.findOne('orders', { id: req.params.id, restaurant_id: req.restaurantId });
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod, notes, tableId } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      const menuItem = db.findById('menu_items', item.itemId);
      if (!menuItem || !menuItem.isAvailable) {
        return res.status(400).json({ error: `Item ${item.itemId} is not available` });
      }
      
      let itemPrice = menuItem.price;
      if (item.customizations && item.customizations.length > 0) {
        for (const custom of item.customizations) {
          itemPrice += custom.price || 0;
        }
      }
      
      totalAmount += itemPrice * item.quantity;
      orderItems.push({
        itemId: menuItem.id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: item.quantity,
        customizations: item.customizations || []
      });
    }

    const order = db.insert('orders', {
      restaurant_id: req.restaurantId,
      user_id: req.user.id,
      items: orderItems,
      totalAmount,
      deliveryAddress,
      paymentMethod,
      notes,
      tableId,
      status: 'pending',
      paymentStatus: 'pending'
    });

    res.json({ order });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id/status', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner', 'chef']), (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = db.findOne('orders', { id, restaurant_id: req.restaurantId });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const updated = db.update('orders', { id }, { status });
    res.json({ order: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id/payment', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus, transactionId } = req.body;

    const order = db.findOne('orders', { id, restaurant_id: req.restaurantId });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const updated = db.update('orders', { id }, { 
      paymentStatus,
      transactionId
    });
    res.json({ order: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/assign-delivery', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    const { deliveryPartnerId } = req.body;

    const order = db.findOne('orders', { id, restaurant_id: req.restaurantId });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const partner = db.findById('delivery_partners', deliveryPartnerId);
    if (!partner || partner.restaurant_id !== req.restaurantId) {
      return res.status(404).json({ error: 'Delivery partner not found' });
    }

    const updated = db.update('orders', { id }, { 
      deliveryPartnerId,
      status: 'out_for_delivery'
    });
    res.json({ order: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    const order = db.findOne('orders', { id, restaurant_id: req.restaurantId });
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ error: 'Cannot cancel order in progress' });
    }

    db.update('orders', { id }, { status: 'cancelled' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;