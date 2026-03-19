const jwt = require('jsonwebtoken');
const db = require('../database/db');

const JWT_SECRET = process.env.JWT_SECRET || 'foodi-secret-key-change-in-production';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}

function requireRestaurant(req, res, next) {
  const restaurantId = req.headers['x-restaurant-id'] || req.user?.restaurant_id;
  
  if (!restaurantId) {
    return res.status(400).json({ error: 'Restaurant ID is required' });
  }
  
  req.restaurantId = restaurantId;
  next();
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

function validateRestaurantAccess(req, res, next) {
  const requestedRestaurant = req.headers['x-restaurant-id'] || req.params.restaurant_id;
  
  if (req.user.role === 'super_admin') {
    return next();
  }
  
  if (req.user.restaurant_id && req.user.restaurant_id !== requestedRestaurant) {
    return res.status(403).json({ error: 'Access denied to this restaurant' });
  }
  
  next();
}

module.exports = {
  authenticateToken,
  requireRestaurant,
  requireRole,
  generateToken,
  validateRestaurantAccess,
  JWT_SECRET
};