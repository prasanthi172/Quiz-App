const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Result = require('../models/Result');
const { isAuthenticated, isUser } = require('../middleware/auth');

router.use(isAuthenticated, isUser);

// Start Quiz
router.get('/:id/start', async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz || !quiz.isActive) { req.flash('error', 'Quiz not available.'); return res.redirect('/user/dashboard'); }
  const questions = await Question.find({ quizId: req.params.id });
  if (questions.length === 0) { req.flash('error', 'No questions available.'); return res.redirect('/user/dashboard'); }
  res.render('quiz/attempt', { quiz, questions });
});

// Submit Quiz
router.post('/:id/submit', async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    const questions = await Question.find({ quizId: req.params.id });
    let score = 0;
    let totalMarks = 0;
    const answers = [];

    questions.forEach(q => {
      const selected = req.body[q._id.toString()];
      const isCorrect = selected === q.correctAnswer;
      if (isCorrect) score += q.marks;
      totalMarks += q.marks;
      answers.push({ questionId: q._id, selectedAnswer: selected || null, isCorrect });
    });

    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const timeTaken = parseInt(req.body.timeTaken) || 0;

    const result = await Result.create({
      userId: req.session.user._id,
      quizId: req.params.id,
      score, totalMarks, percentage, answers, timeTaken
    });

    res.redirect(`/quiz/${req.params.id}/result/${result._id}`);
  } catch (err) {
    req.flash('error', 'Failed to submit quiz.');
    res.redirect('/user/dashboard');
  }
});

// Result Page
router.get('/:quizId/result/:resultId', async (req, res) => {
  const result = await Result.findById(req.params.resultId).populate('quizId');
  if (!result || result.userId.toString() !== req.session.user._id.toString()) {
    req.flash('error', 'Result not found.'); return res.redirect('/user/dashboard');
  }
  const questions = await Question.find({ quizId: req.params.quizId });
  res.render('quiz/result', { result, questions });
});

// Practice Quiz
router.get('/:id/practice', async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  const questions = await Question.find({ quizId: req.params.id });
  const lastResult = await Result.findOne({ userId: req.session.user._id, quizId: req.params.id }).sort('-attemptDate');
  res.render('quiz/practice', { quiz, questions, lastResult });
});

module.exports = router;
