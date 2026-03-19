const express = require('express');
const router = express.Router();
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const db = require('../database/db');
const { authenticateToken, requireRestaurant, requireRole } = require('../middleware/auth');

const INVOICES_DIR = path.join(__dirname, '..', 'invoices');
if (!fs.existsSync(INVOICES_DIR)) {
  fs.mkdirSync(INVOICES_DIR, { recursive: true });
}

router.post('/generate/:orderId', authenticateToken, requireRestaurant, requireRole(['admin', 'restaurant_owner']), (req, res) => {
  try {
    const order = db.findOne('orders', { id: req.params.orderId, restaurant_id: req.restaurantId });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const restaurant = db.findById('restaurants', req.restaurantId);
    const invoiceNumber = `INV-${order.id.substring(0, 8).toUpperCase()}-${Date.now()}`;
    const fileName = `${invoiceNumber}.pdf`;
    const filePath = path.join(INVOICES_DIR, fileName);

    const doc = new PDFDocument({ margin: 50 });
    const writeStream = fs.createWriteStream(filePath);

    doc.pipe(writeStream);

    doc.fontSize(24).fillColor('#ff6b35').text('INVOICE', { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12).fillColor('#333');
    doc.text(`Restaurant: ${restaurant.name}`, 50, 100);
    doc.text(`Address: ${restaurant.address || 'N/A'}`, 50, 120);
    doc.text(`Phone: ${restaurant.phone || 'N/A'}`, 50, 140);
    
    doc.text(`Invoice #: ${invoiceNumber}`, 400, 100);
    doc.text(`Date: ${new Date(order.createdAt).toLocaleDateString()}`, 400, 120);
    doc.text(`Order ID: ${order.id.substring(0, 8)}`, 400, 140);

    doc.moveDown(2);
    doc.fontSize(14).text('Order Details', { underline: true });
    doc.moveDown(0.5);

    let y = doc.y;
    doc.fontSize(10);
    doc.text('Item', 50, y);
    doc.text('Qty', 250, y);
    doc.text('Price', 320, y);
    doc.text('Total', 420, y);
    
    y += 20;
    doc.moveTo(50, y).lineTo(500, y).stroke();
    y += 10;

    order.items.forEach(item => {
      doc.text(item.name, 50, y);
      doc.text(item.quantity.toString(), 250, y);
      doc.text(`₹${item.price}`, 320, y);
      doc.text(`₹${item.price * item.quantity}`, 420, y);
      y += 20;
    });

    y += 10;
    doc.moveTo(50, y).lineTo(500, y).stroke();
    y += 20;

    doc.fontSize(12).text(`Total Amount: ₹${order.totalAmount}`, { align: 'right' });
    doc.moveDown(2);
    doc.fontSize(10).text('Payment Method: ' + (order.paymentMethod || 'N/A'), 50);
    doc.text('Payment Status: ' + (order.paymentStatus || 'Pending'));

    doc.moveDown(2);
    doc.fontSize(10).fillColor('#666').text('Thank you for your order!', { align: 'center' });

    doc.end();

    writeStream.on('finish', () => {
      res.json({ 
        invoiceUrl: `/invoices/${fileName}`,
        invoiceNumber 
      });
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/download/:orderId', authenticateToken, requireRestaurant, (req, res) => {
  const order = db.findOne('orders', { id: req.params.orderId, restaurant_id: req.restaurantId });
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const files = fs.readdirSync(INVOICES_DIR);
  const invoiceFile = files.find(f => f.includes(order.id.substring(0, 8).toUpperCase()));

  if (invoiceFile) {
    res.download(path.join(INVOICES_DIR, invoiceFile));
  } else {
    res.status(404).json({ error: 'Invoice not found' });
  }
});

module.exports = router;