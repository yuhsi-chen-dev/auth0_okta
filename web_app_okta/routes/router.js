// Central router entry point
// Mounts all application routes

module.exports = (app, oidc) => {
  // Public and protected page routes
  app.use('/', require('./index'));
  app.use('/', require('./dashboard')(oidc));

  // API routes
  app.use('/', require('./api'));
};
