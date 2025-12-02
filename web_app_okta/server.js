const express = require('express');
const { engine } = require('express-handlebars');
const session = require('express-session');
require('dotenv').config();
const { ExpressOIDC } = require('@okta/oidc-middleware');
const mountRoutes = require('./routes/router');

const app = express();
const port = process.env.PORT || 8080;

// Configure Handlebars
app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'main',
}));
app.set('view engine', 'hbs');
app.set('views', './views');

// Session configuration (required by Okta OIDC middleware)
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: true,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true in production with HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Okta OIDC configuration
const oidc = new ExpressOIDC({
  issuer: process.env.OKTA_ISSUER,
  client_id: process.env.OKTA_CLIENT_ID,
  client_secret: process.env.OKTA_CLIENT_SECRET,
  appBaseUrl: process.env.OKTA_BASE_URL,
  redirect_uri: `${process.env.OKTA_BASE_URL}/authorization-code/callback`,
  scope: 'openid profile email',
  routes: {
    login: {
      path: '/login'
    },
    loginCallback: {
      path: '/authorization-code/callback',
      afterCallback: '/dashboard'
    }
  },
  logoutRedirectUri: process.env.OKTA_BASE_URL
});

// Okta OIDC middleware
app.use(oidc.router);

// Custom logout route to handle GET requests
app.get('/logout', oidc.forceLogoutAndRevoke());

// Make oidc available to routes
app.use((req, res, next) => {
  res.locals.isAuthenticated = req.isAuthenticated && req.isAuthenticated();
  res.locals.user = req.userContext ? req.userContext.userinfo : null;
  next();
});

// Mount all routes
mountRoutes(app, oidc);

// Error handling middleware
app.use((err, _req, res, _next) => {
  console.error('Error:', err.message);

  // Handle authentication/authorization errors
  if (err.status === 401 || err.name.includes('Token') || err.name === 'UnauthorizedError') {
    return res.status(401).json({
      error: 'Unauthorized',
      message: err.message
    });
  }

  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

oidc.on('ready', () => {
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
});

oidc.on('error', (err) => {
  console.error('OIDC Error:', err);
});
