const cron = require('node-cron');
const db = require('../database/db');
const fs = require('fs');
const path = require('path');

function initScheduler() {
  cron.schedule('0 0 * * *', async () => {
    console.log('Running daily sales export...');
    await generateDailySalesReport();
  });

  cron.schedule('0 * * * *', async () => {
    console.log('Running hourly order cleanup...');
    cleanupOldPendingOrders();
  });
}

async function generateDailySalesReport() {
  const restaurants = db.getAll('restaurants');
  const today = new Date().toISOString().split('T')[0];

  for (const restaurant of restaurants) {
    const orders = db.find('orders', { 
      restaurant_id: restaurant.id 
    }).filter(o => o.createdAt.startsWith(today));

    const totalSales = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = orders.length;

    console.log(`Restaurant ${restaurant.name}: ${totalOrders} orders, ₹${totalSales}`);
  }
}

function cleanupOldPendingOrders() {
  const cutoffDate = new Date();
  cutoffDate.setHours(cutoffDate.getHours() - 24);

  const restaurants = db.getAll('restaurants');
  
  for (const restaurant of restaurants) {
    const pendingOrders = db.find('orders', {
      restaurant_id: restaurant.id,
      status: 'pending'
    });

    for (const order of pendingOrders) {
      const orderDate = new Date(order.createdAt);
      if (orderDate < cutoffDate) {
        db.update('orders', { id: order.id }, { status: 'cancelled' });
      }
    }
  }
}

module.exports = { initScheduler };