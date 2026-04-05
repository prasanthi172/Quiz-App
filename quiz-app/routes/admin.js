const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const User = require('../models/User');
const Result = require('../models/Result');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

router.use(isAuthenticated, isAdmin);

// Dashboard
router.get('/dashboard', async (req, res) => {
  const quizCount = await Quiz.countDocuments();
  const userCount = await User.countDocuments({ role: 'user' });
  const resultCount = await Result.countDocuments();
  const quizzes = await Quiz.find().sort('-createdAt').limit(5);
  res.render('admin/dashboard', { quizCount, userCount, resultCount, quizzes });
});

// All Quizzes
router.get('/quizzes', async (req, res) => {
  const quizzes = await Quiz.find().sort('-createdAt').populate('createdBy', 'name');
  res.render('admin/quizzes', { quizzes });
});

// Create Quiz Form
router.get('/quizzes/create', (req, res) => res.render('admin/create-quiz'));

// POST Create Quiz
router.post('/quizzes', async (req, res) => {
  try {
    const { title, description, duration, category, difficulty } = req.body;
    await Quiz.create({ title, description, duration, category, difficulty, createdBy: req.session.user._id });
    req.flash('success', 'Quiz created successfully!');
    res.redirect('/admin/quizzes');
  } catch (err) {
    req.flash('error', 'Failed to create quiz.');
    res.redirect('/admin/quizzes/create');
  }
});

// Edit Quiz Form
router.get('/quizzes/:id/edit', async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) { req.flash('error', 'Quiz not found.'); return res.redirect('/admin/quizzes'); }
  res.render('admin/edit-quiz', { quiz });
});

// PUT Update Quiz
router.put('/quizzes/:id', async (req, res) => {
  try {
    const { title, description, duration, category, difficulty, isActive } = req.body;
    await Quiz.findByIdAndUpdate(req.params.id, { title, description, duration, category, difficulty, isActive: isActive === 'on', updatedAt: Date.now() });
    req.flash('success', 'Quiz updated!');
    res.redirect('/admin/quizzes');
  } catch (err) {
    req.flash('error', 'Failed to update quiz.');
    res.redirect('/admin/quizzes');
  }
});

// DELETE Quiz
router.delete('/quizzes/:id', async (req, res) => {
  await Quiz.findByIdAndDelete(req.params.id);
  await Question.deleteMany({ quizId: req.params.id });
  req.flash('success', 'Quiz deleted.');
  res.redirect('/admin/quizzes');
});

// Questions for a Quiz
router.get('/quizzes/:id/questions', async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) { req.flash('error', 'Quiz not found.'); return res.redirect('/admin/quizzes'); }
  const questions = await Question.find({ quizId: req.params.id });
  res.render('admin/questions', { quiz, questions });
});

// Add Question Form
router.get('/quizzes/:id/questions/add', async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  res.render('admin/add-question', { quiz });
});

// POST Add Question
router.post('/quizzes/:id/questions', async (req, res) => {
  try {
    const { questionText, optionA, optionB, optionC, optionD, correctAnswer, marks, explanation } = req.body;
    await Question.create({
      quizId: req.params.id,
      questionText,
      options: { A: optionA, B: optionB, C: optionC, D: optionD },
      correctAnswer,
      marks: marks || 1,
      explanation
    });
    req.flash('success', 'Question added!');
    res.redirect(`/admin/quizzes/${req.params.id}/questions`);
  } catch (err) {
    req.flash('error', 'Failed to add question.');
    res.redirect(`/admin/quizzes/${req.params.id}/questions/add`);
  }
});

// Edit Question
router.get('/questions/:id/edit', async (req, res) => {
  const question = await Question.findById(req.params.id).populate('quizId');
  res.render('admin/edit-question', { question });
});

router.put('/questions/:id', async (req, res) => {
  const { questionText, optionA, optionB, optionC, optionD, correctAnswer, marks, explanation } = req.body;
  const q = await Question.findById(req.params.id);
  await Question.findByIdAndUpdate(req.params.id, {
    questionText,
    options: { A: optionA, B: optionB, C: optionC, D: optionD },
    correctAnswer, marks, explanation
  });
  req.flash('success', 'Question updated!');
  res.redirect(`/admin/quizzes/${q.quizId}/questions`);
});

// DELETE Question
router.delete('/questions/:id', async (req, res) => {
  const q = await Question.findByIdAndDelete(req.params.id);
  req.flash('success', 'Question deleted.');
  res.redirect(`/admin/quizzes/${q.quizId}/questions`);
});

// All Users
router.get('/users', async (req, res) => {
  const users = await User.find({ role: 'user' }).sort('-createdAt');
  res.render('admin/users', { users });
});

// User Results
router.get('/results', async (req, res) => {
  const results = await Result.find().populate('userId', 'name email').populate('quizId', 'title').sort('-attemptDate');
  res.render('admin/results', { results });
});

module.exports = router;
