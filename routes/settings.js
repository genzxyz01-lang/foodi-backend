const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');
const settings = require('../config/settings');

router.get('/system', authenticateToken, requireRole(['super_admin']), async (req, res) => {
  try {
    const config = await settings.getSystemConfig();
    res.json({ config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/system', authenticateToken, requireRole(['super_admin']), async (req, res) => {
  try {
    const config = await settings.updateSystemSettings(req.body);
    res.json({ config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/restaurant', authenticateToken, requireRestaurant, async (req, res) => {
  try {
    const config = await settings.getSystemConfig(req.restaurantId);
    res.json({ config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/restaurant', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), async (req, res) => {
  try {
    const config = await settings.updateRestaurantSettings(req.restaurantId, req.body);
    res.json({ config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/features', authenticateToken, requireRestaurant, async (req, res) => {
  try {
    const flags = db.findOne('feature_flags', { restaurant_id: req.restaurantId });
    res.json({ features: flags || {} });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/features', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), async (req, res) => {
  try {
    const flags = await settings.updateFeatureFlags(req.restaurantId, req.body);
    res.json({ features: flags });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/payment', authenticateToken, requireRestaurant, async (req, res) => {
  try {
    const config = await settings.getPaymentGatewaySettings(req.restaurantId);
    res.json({ payment: config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/payment', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), async (req, res) => {
  try {
    const config = await settings.updatePaymentGatewaySettings(req.restaurantId, req.body);
    res.json({ payment: config });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;