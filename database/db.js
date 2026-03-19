const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function getCollectionPath(collectionName) {
  return path.join(DATA_DIR, `${collectionName}.json`);
}

function readCollection(collectionName) {
  const filePath = getCollectionPath(collectionName);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    console.error(`Error reading ${collectionName}:`, error);
    return [];
  }
}

function writeCollection(collectionName, data) {
  const filePath = getCollectionPath(collectionName);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Error writing ${collectionName}:`, error);
    return false;
  }
}

class JsonDB {
  constructor() {
    this.cache = {};
    this.initCollections();
  }

  initCollections() {
    const collections = [
      'system_settings', 'restaurant_settings', 'payment_gateway_settings',
      'external_service_settings', 'feature_flags', 'restaurants', 'users',
      'menu_categories', 'menu_items', 'orders', 'wallets', 'transactions',
      'delivery_partners', 'qr_bookings', 'notifications'
    ];
    collections.forEach(col => {
      if (!fs.existsSync(getCollectionPath(col))) {
        writeCollection(col, []);
      }
    });
  }

  find(collection, query = {}) {
    const data = readCollection(collection);
    return data.filter(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
  }

  findOne(collection, query = {}) {
    const data = this.find(collection, query);
    return data[0] || null;
  }

  insert(collection, document) {
    const data = readCollection(collection);
    document.id = document.id || require('uuid').v4();
    document.createdAt = document.createdAt || new Date().toISOString();
    document.updatedAt = new Date().toISOString();
    data.push(document);
    writeCollection(collection, data);
    return document;
  }

  update(collection, query, update) {
    const data = readCollection(collection);
    const index = data.findIndex(item => {
      return Object.keys(query).every(key => item[key] === query[key]);
    });
    if (index !== -1) {
      data[index] = { ...data[index], ...update, updatedAt: new Date().toISOString() };
      writeCollection(collection, data);
      return data[index];
    }
    return null;
  }

  delete(collection, query) {
    const data = readCollection(collection);
    const filtered = data.filter(item => {
      return !Object.keys(query).every(key => item[key] === query[key]);
    });
    writeCollection(collection, filtered);
    return filtered.length < data.length;
  }

  findById(collection, id) {
    return this.findOne(collection, { id });
  }

  getAll(collection) {
    return readCollection(collection);
  }

  clear(collection) {
    writeCollection(collection, []);
  }
}

module.exports = new JsonDB();