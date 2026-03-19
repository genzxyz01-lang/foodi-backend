const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');

router.get('/', authenticateToken, requireRestaurant, (req, res) => {
  try {
    const categories = db.find('menu_categories', { restaurant_id: req.restaurantId });
    
    const categoriesWithItems = categories.map(category => {
      const items = db.find('menu_items', { 
        restaurant_id: req.restaurantId, 
        category_id: category.id 
      });
      return { ...category, items };
    });

    res.json({ categories: categoriesWithItems });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/categories', authenticateToken, requireRestaurant, (req, res) => {
  const categories = db.find('menu_categories', { restaurant_id: req.restaurantId });
  res.json({ categories });
});

router.post('/categories', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { name, description, image, isActive = true, sortOrder = 0 } = req.body;
    
    const category = db.insert('menu_categories', {
      restaurant_id: req.restaurantId,
      name,
      description,
      image,
      isActive,
      sortOrder
    });

    res.json({ category });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/categories/:id', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    const category = db.findOne('menu_categories', { id, restaurant_id: req.restaurantId });
    
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const updated = db.update('menu_categories', { id }, req.body);
    res.json({ category: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/categories/:id', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    const items = db.find('menu_items', { category_id: id, restaurant_id: req.restaurantId });
    
    if (items.length > 0) {
      return res.status(400).json({ error: 'Cannot delete category with items' });
    }

    db.delete('menu_categories', { id, restaurant_id: req.restaurantId });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/items', authenticateToken, requireRestaurant, (req, res) => {
  const { category_id } = req.query;
  const query = { restaurant_id: req.restaurantId };
  
  if (category_id) {
    query.category_id = category_id;
  }

  const items = db.find('menu_items', query);
  res.json({ items });
});

router.post('/items', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { 
      category_id, name, description, price, image, 
      isAvailable = true, isVegetarian = false, 
      preparationTime = 15, customizations = [] 
    } = req.body;

    const category = db.findOne('menu_categories', { id: category_id, restaurant_id: req.restaurantId });
    if (!category) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const item = db.insert('menu_items', {
      restaurant_id: req.restaurantId,
      category_id,
      name,
      description,
      price,
      image,
      isAvailable,
      isVegetarian,
      preparationTime,
      customizations
    });

    res.json({ item });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/items/:id', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    const item = db.findOne('menu_items', { id, restaurant_id: req.restaurantId });
    
    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    const updated = db.update('menu_items', { id }, req.body);
    res.json({ item: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/items/:id', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const { id } = req.params;
    db.delete('menu_items', { id, restaurant_id: req.restaurantId });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;