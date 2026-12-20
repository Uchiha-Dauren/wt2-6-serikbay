const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.render('home', { title: 'Travel Planner' });
});

router.get('/about', (req, res) => {
  res.render('about', {
    title: 'About',
    studentName: 'Dauren Serikbay',
    studentId: '<254423>',
    variant: 6,
    domain: 'Travel Planner',
  });
});

module.exports = router;