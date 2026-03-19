const db = require('../database/db');

async function getSystemConfig(restaurant_id = null) {
  const globalSettings = db.findOne('system_settings', {}) || {};
  const externalSettings = db.findOne('external_service_settings', {}) || {};

  let config = {
    ...globalSettings,
    ...externalSettings
  };

  if (restaurant_id) {
    const restaurantConfig = db.findOne('restaurant_settings', { restaurant_id }) || {};
    const featureFlags = db.findOne('feature_flags', { restaurant_id }) || {};
    config = { ...config, ...restaurantConfig, ...featureFlags };
  }

  return config;
}

async function getPaymentGatewaySettings(restaurant_id = null) {
  const globalGateway = db.findOne('payment_gateway_settings', { restaurant_id: 'global' }) || {};
  
  if (restaurant_id) {
    const restaurantGateway = db.findOne('payment_gateway_settings', { restaurant_id }) || {};
    return { ...globalGateway, ...restaurantGateway };
  }
  
  return globalGateway;
}

async function updateSystemSettings(settings) {
  const existing = db.findOne('system_settings', {});
  if (existing) {
    return db.update('system_settings', { id: existing.id }, settings);
  }
  return db.insert('system_settings', settings);
}

async function updateRestaurantSettings(restaurant_id, settings) {
  const existing = db.findOne('restaurant_settings', { restaurant_id });
  if (existing) {
    return db.update('restaurant_settings', { id: existing.id }, settings);
  }
  return db.insert('restaurant_settings', { restaurant_id, ...settings });
}

async function updateFeatureFlags(restaurant_id, flags) {
  const existing = db.findOne('feature_flags', { restaurant_id });
  if (existing) {
    return db.update('feature_flags', { id: existing.id }, flags);
  }
  return db.insert('feature_flags', { restaurant_id, ...flags });
}

async function updatePaymentGatewaySettings(restaurant_id, settings) {
  const existing = db.findOne('payment_gateway_settings', { restaurant_id });
  if (existing) {
    return db.update('payment_gateway_settings', { id: existing.id }, settings);
  }
  return db.insert('payment_gateway_settings', { restaurant_id, ...settings });
}

module.exports = {
  getSystemConfig,
  getPaymentGatewaySettings,
  updateSystemSettings,
  updateRestaurantSettings,
  updateFeatureFlags,
  updatePaymentGatewaySettings
};