const express = require('express');
const router = express.Router();
const { auth } = require('express-oauth2-jwt-bearer');

// JWT verification middleware
const checkJwt = auth({
  audience: process.env.AUTH0_AUDIENCE,
  issuerBaseURL: process.env.AUTH0_ISSUER_BASE_URL,
  tokenSigningAlg: 'RS256'
});

// Permission check middleware
const checkPermissions = (requiredPermissions) => {
  return (req, res, next) => {
    // req.auth contains the entire JWT payload
    // permissions is a custom claim added by Auth0
    const permissions = req.auth.permissions || req.auth.payload?.permissions || [];

    const hasPermission = requiredPermissions.every(permission =>
      permissions.includes(permission)
    );

    if (!hasPermission) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions',
        required: requiredPermissions,
        userPermissions: permissions
      });
    }

    next();
  };
};

// Protected API endpoint - requires 'read:premium-data' permission
router.get('/api/premium-data', checkJwt, checkPermissions(['read:premium-data']), (req, res) => {
  res.json({
    message: 'Premium API access granted',
    userId: req.auth.sub,
    permissions: req.auth.permissions
  });
});

// Admin panel API - requires 'read:admin-panel' permission
router.get('/api/admin-panel', checkJwt, checkPermissions(['read:admin-panel']), (req, res) => {
  res.json({
    message: 'Admin panel access granted',
    userId: req.auth.sub,
    permissions: req.auth.permissions
  });
});

// User management API - requires 'manage:users' permission
router.get('/api/users', checkJwt, checkPermissions(['manage:users']), (req, res) => {
  res.json({
    message: 'User management access granted',
    userId: req.auth.sub,
    users: [
      { id: 1, name: 'User 1', email: 'user1@example.com' },
      { id: 2, name: 'User 2', email: 'user2@example.com' }
    ]
  });
});

// Public API endpoint - no authentication required
router.get('/api/public-data', (req, res) => {
  res.json({
    message: 'Public API access granted'
  });
});

module.exports = router;
