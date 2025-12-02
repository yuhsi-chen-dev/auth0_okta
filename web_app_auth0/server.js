const express = require('express');
const { engine } = require('express-handlebars');
require('dotenv').config();
const { auth } = require('express-openid-connect');
const mountRoutes = require('./routes/router');

const app = express();
const port = process.env.PORT || 3000;

// Configure Handlebars
app.engine('hbs', engine({
  extname: '.hbs',
  defaultLayout: 'main',
}));
app.set('view engine', 'hbs');
app.set('views', './views');

const config = {
  authRequired: false,
  auth0Logout: true,
  secret: process.env.AUTH0_SECRET,
  baseURL: process.env.AUTH0_BASE_URL,
  clientID: process.env.AUTH0_CLIENT_ID,
  clientSecret: process.env.AUTH0_CLIENT_SECRET,
  issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL,
  authorizationParams: {
    response_type: 'code',
    ...(process.env.AUTH0_AUDIENCE && { audience: process.env.AUTH0_AUDIENCE })
  }
};

// Auth middleware
app.use(auth(config));

// Mount all routes
mountRoutes(app);

// Error handling middleware
app.use((err, req, res, next) => {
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

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});