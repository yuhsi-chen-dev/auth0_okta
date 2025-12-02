// Central router entry point
// Mounts all application routes

module.exports = (app) => {
  // Public and protected page routes
  app.use('/', require('./index'));
  app.use('/', require('./dashboard'));

  // API routes
  app.use('/', require('./api'));
};
