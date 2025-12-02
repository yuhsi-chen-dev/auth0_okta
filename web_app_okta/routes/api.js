const express = require('express');
const router = express.Router();
const OktaJwtVerifier = require('@okta/jwt-verifier');

// JWT verification middleware
const oktaJwtVerifier = new OktaJwtVerifier({
  issuer: process.env.OKTA_ISSUER,
  clientId: process.env.OKTA_CLIENT_ID,
  assertClaims: {
    aud: process.env.OKTA_AUDIENCE || 'api://default'
  }
});

// Middleware to verify JWT token
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/Bearer (.+)/);

    if (!match) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Missing or invalid authorization header'
      });
    }

    const accessToken = match[1];
    const jwt = await oktaJwtVerifier.verifyAccessToken(accessToken, process.env.OKTA_AUDIENCE || 'api://default');

    req.jwt = jwt;
    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: err.message
    });
  }
};

// Permission check middleware
const checkPermissions = (requiredPermissions) => {
  return (req, res, next) => {
    // Read permissions from custom 'permissions' claim (set by group membership)
    const permissions = req.jwt.claims.permissions || [];
    const permissionsArray = Array.isArray(permissions) ? permissions : [permissions];

    const hasPermission = requiredPermissions.every(permission =>
      permissionsArray.includes(permission)
    );

    if (!hasPermission) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions',
        required: requiredPermissions,
        userPermissions: permissionsArray
      });
    }

    next();
  };
};

// Protected API endpoint - requires 'read:premium-data' permission
router.get('/api/premium-data', verifyToken, checkPermissions(['read:premium-data']), (req, res) => {
  res.json({
    message: 'Premium API access granted',
    userId: req.jwt.claims.sub,
    permissions: req.jwt.claims.permissions || []
  });
});

// Admin panel API - requires 'read:admin-panel' permission
router.get('/api/admin-panel', verifyToken, checkPermissions(['read:admin-panel']), (req, res) => {
  res.json({
    message: 'Admin panel access granted',
    userId: req.jwt.claims.sub,
    permissions: req.jwt.claims.scp
  });
});

// User management API - requires 'manage:users' permission
router.get('/api/users', verifyToken, checkPermissions(['manage:users']), (req, res) => {
  res.json({
    message: 'User management access granted',
    userId: req.jwt.claims.sub,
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
