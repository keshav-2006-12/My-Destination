const express = require("express");
const router = express.Router({ mergeParams: true });
const User = require("../models/users/user.js");
const wrapAsync = require("../utils/wrapasync.js");
const ExpressError = require("../utils/ExpressError.js");

// Middleware to check if user is logged in
function isLoggedIn(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
}

// Register routes
router.get("/register", (req, res) => {
  res.render("users/register");
});

router.post("/register", wrapAsync(async (req, res) => {
  const { username, email, password } = req.body;
  const existingUser = await User.findOne({ username });
  if (existingUser) {
    throw new ExpressError(400, "Username already taken");
  }
  const user = new User({ username, email, password });
  await user.save();
  req.session.userId = user._id;
  req.session.username = user.username;
  req.session.success = "Welcome! You have successfully registered.";
  res.redirect("/");
}));

// Login routes
router.get("/login", (req, res) => {
  res.render("users/login");
});

router.post("/login", wrapAsync(async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user) {
    throw new ExpressError(400, "Invalid username or password");
  }
  const validPassword = await user.validatePassword(password);
  if (!validPassword) {
    throw new ExpressError(400, "Invalid username or password");
  }
  req.session.userId = user._id;
  req.session.username = user.username;
  req.session.success = "Welcome back!";
  res.redirect("/");
}));

// Logout route
router.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.redirect("/");
    }
    res.clearCookie("session");
    req.session = null;
    res.redirect("/?logoutSuccess=true");
  });
});

module.exports = router;
