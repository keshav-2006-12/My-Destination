const express = require("express");
const router = express.Router({ mergeParams: true });
const Listing = require("../models/listings/listings.js");
const Review = require("../models/reviews/review.js");
const Booking = require("../models/bookings/booking.js");
const { listingSchemaValidation } = require("../utils/schema.js");
const wrapAsync = require("../utils/wrapasync.js");
const ExpressError = require("../utils/ExpressError.js");
const multer = require("multer");
const { storage, isCloudinaryConfigured } = require("../utils/cloudinary.js");
const upload = multer({ storage });

// Middleware to check if user is logged in
function isLoggedIn(req, res, next) {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
}

// Middleware to check if user is listing owner
async function isListingOwner(req, res, next) {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    return next(new ExpressError(404, "Listing not found"));
  }
  if (!req.session.userId || !listing.owner || listing.owner.toString() !== req.session.userId.toString()) {
    return res.status(403).render("error", { message: "Only the owner can modify this listing." });
  }
  req.listing = listing;
  next();
}

// Middleware to validate listing schema
function validateListing(req, res, next) {
  console.log("middleware is doing 1");
  const { error } = listingSchemaValidation.validate(req.body.newListing);
  console.log("middleware is doing 2");
  if (error) {
    console.log("middleware is doing 3");
    throw new ExpressError(400, error.details.map(el => el.message).join(","));
  } else {
    console.log("middleware is doing 4");
    next();
  }
}

// Index route
router.get("/", wrapAsync(async (req, res) => {
  const { q = "", country = "" } = req.query;
  const filter = {};
  if (q) {
    filter.$or = [
      { title: new RegExp(q, "i") },
      { description: new RegExp(q, "i") },
      { location: new RegExp(q, "i") },
    ];
  }
  if (country) {
    filter.country = new RegExp(country, "i");
  }
  const allListings = await Listing.find(filter);
  res.render("./listings/index", { allListings, q, country });
}));

// New listing form route
router.get("/new", isLoggedIn, (req, res) => {
  res.render("./listings/new");
});

// Show listing route
router.get("/:id", wrapAsync(async (req, res) => {
  const { id } = req.params;
  const myListing = await Listing.findById(id)
    .populate("owner", "username")
    .populate({
      path: "reviews",
      populate: {
        path: "author",
        select: "username"
      }
    });
  if (!myListing) {
    throw new ExpressError(404, "Listing not found");
  }
  res.render("./listings/show", { myListing });
}));

// Create listing route
router.post("/", isLoggedIn, upload.single("newListing[image]"), validateListing, wrapAsync(async (req, res) => {
  const newListing = new Listing({
    ...req.body.newListing,
    owner: req.session.userId,
  });
  // Only use uploaded image if Cloudinary is configured
  if (req.file && isCloudinaryConfigured) {
    newListing.image.url = req.file.path;
  }
  await newListing.save();
  req.session.success = "Listing created successfully!";
  res.redirect("/listings");
}));

// Edit listing form route
router.get("/:id/edit", isLoggedIn, wrapAsync(isListingOwner), async (req, res) => {
  const myListing = req.listing;
  res.render("./listings/edit", { myListing });
});

// Update listing route
router.put("/:id", isLoggedIn, wrapAsync(isListingOwner), upload.single("myListing[image]"), wrapAsync(async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  const updateData = { ...req.body.myListing };
  // Only use uploaded image if Cloudinary is configured
  if (req.file && isCloudinaryConfigured) {
    updateData.image = { url: req.file.path };
  }
  await Listing.findByIdAndUpdate(id, updateData, { runValidators: true });
  req.session.success = "Listing updated successfully!";
  res.redirect(`/listings/${id}`);
}));

// Delete listing route
router.delete("/:id", isLoggedIn, wrapAsync(isListingOwner), wrapAsync(async (req, res) => {
  const { id } = req.params;
  await Listing.findByIdAndDelete(id);
  req.session.success = "Listing deleted successfully!";
  res.redirect("/listings");
}));

// Add review route
router.post("/:id/reviews", isLoggedIn, wrapAsync(async (req, res) => {
  const { id } = req.params;
  const listing = await Listing.findById(id);
  if (!listing) {
    throw new ExpressError(404, "Listing not found");
  }
  const review = new Review({
    body: req.body.body,
    rating: req.body.rating,
    author: req.session.userId
  });
  await review.save();
  listing.reviews.push(review._id);
  await listing.save();
  req.session.success = "Review added successfully!";
  res.redirect(`/listings/${id}`);
}));

// Create booking route
router.post("/:id/book", isLoggedIn, wrapAsync(async (req, res) => {
  const { id } = req.params;
  const { checkIn, checkOut, guests } = req.body;
  const listing = await Listing.findById(id);
  if (!listing) {
    throw new ExpressError(404, "Listing not found");
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);
  const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
  const totalPrice = listing.price * nights;

  const booking = new Booking({
    listing: id,
    user: req.session.userId,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    guests,
    totalPrice
  });
  await booking.save();
  req.session.success = "Booking successful!";
  res.redirect(`/listings/${id}`);
}));

module.exports = router;
