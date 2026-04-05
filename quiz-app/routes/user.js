const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Result = require('../models/Result');
const { isAuthenticated, isUser } = require('../middleware/auth');

router.use(isAuthenticated, isUser);

// Dashboard
router.get('/dashboard', async (req, res) => {
  const quizzes = await Quiz.find({ isActive: true }).sort('-createdAt');
  const results = await Result.find({ userId: req.session.user._id }).populate('quizId', 'title').sort('-attemptDate').limit(5);
  const attemptCount = await Result.countDocuments({ userId: req.session.user._id });
  res.render('user/dashboard', { quizzes, results, attemptCount });
});

// My Results
router.get('/results', async (req, res) => {
  const results = await Result.find({ userId: req.session.user._id }).populate('quizId', 'title category difficulty').sort('-attemptDate');
  res.render('user/results', { results });
});

// Practice - list attempted quizzes
router.get('/practice', async (req, res) => {
  const attemptedQuizIds = await Result.distinct('quizId', { userId: req.session.user._id });
  const quizzes = await Quiz.find({ _id: { $in: attemptedQuizIds } });
  res.render('user/practice', { quizzes });
});

module.exports = router;
