const express = require("express");
const router = express.Router({ mergeParams: true });
const Booking = require("../models/bookings/booking.js");
const Listing = require("../models/listings/listings.js");
const wrapAsync = require("../utils/wrapasync.js");
const ExpressError = require("../utils/ExpressError.js");

// Middleware to check if user is logged in
function isLoggedIn(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
}

// My Bookings route
router.get("/my-bookings", isLoggedIn, wrapAsync(async (req, res) => {
  const userId = req.session.userId;
  
  // Get all bookings for current user, populate listing details
  const bookings = await Booking.find({ user: userId })
    .populate("listing", "title location price image")
    .sort({ checkIn: -1 }); // Sort by check-in date (newest first)
  
  // Separate current and past bookings
  const now = new Date();
  const currentBookings = bookings.filter(b => b.checkOut >= now);
  const pastBookings = bookings.filter(b => b.checkOut < now);
  
  res.render("bookings/my-bookings", { currentBookings, pastBookings });
}));

module.exports = router;
