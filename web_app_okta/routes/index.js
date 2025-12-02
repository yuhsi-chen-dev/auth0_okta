const express = require('express');
const router = express.Router();

// Home page route
router.get('/', (req, res) => {
  res.render('index', {
    isAuthenticated: req.isAuthenticated && req.isAuthenticated(),
    user: req.userContext ? req.userContext.userinfo : null
  });
});

module.exports = router;
