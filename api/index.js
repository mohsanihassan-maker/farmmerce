const { app, ensureDefaultsInitialized } = require('../backend/dist/app');

module.exports = async (req, res) => {
  if (req.url && req.url.startsWith('/api')) {
    if (req.url.startsWith('/api/fulfilment/delivery-zones')) {
      await ensureDefaultsInitialized();
    } else {
      ensureDefaultsInitialized();
    }
  }
  return app(req, res);
};
