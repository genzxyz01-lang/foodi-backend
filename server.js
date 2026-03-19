require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const db = require('./database/db');
const authRoutes = require('./routes/auth');
const menuRoutes = require('./routes/menu');
const orderRoutes = require('./routes/orders');
const restaurantRoutes = require('./routes/restaurant');
const settingsRoutes = require('./routes/settings');
const deliveryRoutes = require('./routes/delivery');
const qrRoutes = require('./routes/qr');
const reportRoutes = require('./routes/reports');
const uploadRoutes = require('./routes/upload');
const walletRoutes = require('./routes/wallet');
const notificationRoutes = require('./routes/notifications');
const invoiceRoutes = require('./routes/invoices');
const bookingRoutes = require('./routes/bookings');

const { initScheduler } = require('./services/scheduler');
const { seedDatabase } = require('./database/seed');

seedDatabase();

app.use('/api/auth', authRoutes);
app.use('/api/menus', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/config', settingsRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/bookings', bookingRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/invoices', express.static(path.join(__dirname, 'invoices')));

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Foodi Backend running on port ${PORT}`);
  initScheduler();
});

module.exports = app;