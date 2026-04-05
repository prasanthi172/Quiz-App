exports.isAuthenticated = (req, res, next) => {
  if (req.session.user) return next();
  req.flash('error', 'Please login to continue.');
  res.redirect('/auth/login');
};

exports.isAdmin = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'admin') return next();
  req.flash('error', 'Access denied. Admins only.');
  res.redirect('/user/dashboard');
};

exports.isUser = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'user') return next();
  req.flash('error', 'Access denied.');
  res.redirect('/admin/dashboard');
};

exports.isGuest = (req, res, next) => {
  if (!req.session.user) return next();
  if (req.session.user.role === 'admin') return res.redirect('/admin/dashboard');
  res.redirect('/user/dashboard');
};
