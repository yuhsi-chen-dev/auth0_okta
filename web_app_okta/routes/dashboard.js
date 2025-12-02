const express = require('express');
const router = express.Router();

module.exports = (oidc) => {
  router.get('/dashboard', oidc.ensureAuthenticated(), async (req, res) => {
    const user = req.userContext.userinfo;

    // Check for tier in custom claims (similar to Auth0 app_metadata)
    const tier = user.tier || null;
    const isPremium = tier === 'premium';

    // Get access token if available
    const accessToken = req.userContext.tokens.access_token || null;

    res.render('dashboard', {
      user: user,
      userJson: JSON.stringify(user, null, 2),
      isAuthenticated: true,
      isPremium: isPremium,
      accessToken: accessToken,
      hasAccessToken: !!accessToken
    });
  });

  return router;
};
