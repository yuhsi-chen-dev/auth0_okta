const express = require('express');
const router = express.Router();
const { requiresAuth } = require('express-openid-connect');

router.get('/dashboard', requiresAuth(), (req, res) => {
  const namespace = 'https://dev-tpur3cfa8hvcw81z.us.auth0.com';
  const tier = req.oidc.user[`${namespace}tier`];

  // Depending on the app_metadata
  const isPremium = tier === 'premium';

  const accessToken = req.oidc.accessToken ? req.oidc.accessToken.access_token : null;

  res.render('dashboard', {
    user: req.oidc.user,
    userJson: JSON.stringify(req.oidc.user, null, 2),
    isAuthenticated: req.oidc.isAuthenticated(),
    isPremium: isPremium,
    accessToken: accessToken,
    hasAccessToken: !!accessToken
  });
});

module.exports = router;