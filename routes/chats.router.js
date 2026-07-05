const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapasync.js");
const ChatMessage = require("../models/chats/chatMessage.js");
const User = require("../models/users/user.js");
const Listing = require("../models/listings/listings.js");

// Middleware to check if user is logged in
const isLoggedIn = (req, res, next) => {
  if (!req.session.userId) {
    return res.redirect("/login");
  }
  next();
};

// Show messages page
router.get("/messages", isLoggedIn, wrapAsync(async (req, res) => {
  // Get all conversations for the current user
  const conversations = await ChatMessage.find({
    $or: [
      { sender: req.session.userId },
      { receiver: req.session.userId }
    ]
  })
  .populate("sender", "username")
  .populate("receiver", "username")
  .populate("listing", "title")
  .sort({ createdAt: -1 });

  // Group messages by listing and user
  const groupedConversations = {};
  conversations.forEach(msg => {
    const otherUserId = msg.sender._id.toString() === req.session.userId ? msg.receiver._id.toString() : msg.sender._id.toString();
    const key = `${msg.listing._id.toString()}-${otherUserId}`;
    if (!groupedConversations[key]) {
      groupedConversations[key] = {
        listing: msg.listing,
        otherUser: msg.sender._id.toString() === req.session.userId ? msg.receiver : msg.sender,
        messages: []
      };
    }
    groupedConversations[key].messages.unshift(msg);
  });

  res.render("chats/messages.ejs", { conversations: Object.values(groupedConversations) });
}));

// Show specific chat
router.get("/messages/:listingId/:userId", isLoggedIn, wrapAsync(async (req, res) => {
  const { listingId, userId } = req.params;
  
  // Get messages
  const messages = await ChatMessage.find({
    listing: listingId,
    $or: [
      { $and: [{ sender: req.session.userId }, { receiver: userId }] },
      { $and: [{ sender: userId }, { receiver: req.session.userId }] }
    ]
  })
  .populate("sender", "username")
  .sort({ createdAt: 1 });

  const listing = await Listing.findById(listingId);
  const otherUser = await User.findById(userId);

  res.render("chats/chat.ejs", { messages, listing, otherUser });
}));

module.exports = router;
