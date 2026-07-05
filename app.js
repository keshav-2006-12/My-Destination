require("dotenv").config();
const express = require("express");
const app = express();
const http = require("http");
const server = http.createServer(app);
const { Server } = require("socket.io");
const io = new Server(server);
const mongoose = require("mongoose");
const Listing = require("./models/listings/listings.js");
const path = require("path");
const session = require("express-session");
const MongoStore = require("connect-mongo");
const User = require("./models/users/user.js");
const ChatMessage = require("./models/chats/chatMessage.js");
const ejsMate = require("ejs-mate");
const wrapAsync = require("./utils/wrapasync.js");
const ExpressError = require("./utils/ExpressError.js");
const methodOverride = require("method-override");

// Import routers
const listingsRouter = require("./routes/listings.router.js");
const usersRouter = require("./routes/users.router.js");
const bookingsRouter = require("./routes/bookings.router.js");
const chatsRouter = require("./routes/chats.router.js");

// App configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// Session setup
const store = MongoStore.create({
  mongoUrl: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/airbnb",
  touchAfter: 24 * 60 * 60,
});

app.use(
  session({
    store,
    name: "session",
    secret: process.env.SESSION_SECRET || "thisshouldbeabettersecret!",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  })
);

// Middleware to set locals (current user, success message)
app.use(async (req, res, next) => {
  res.locals.currentUser = null;
  if (req.session.userId) {
    try {
      const user = await User.findById(req.session.userId).select("username");
      if (user) {
        res.locals.currentUser = user;
      }
    } catch (err) {
      console.error(err);
    }
  }
  let success = req.session.success || null;
  if (req.query.logoutSuccess) {
    success = "You have been logged out successfully!";
  }
  res.locals.success = success;
  delete req.session.success;
  next();
});

// Connect to MongoDB
main()
  .then(() => {
    console.log("MongoDB database is connected");
  })
  .catch((err) => console.log(err));

async function main() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/airbnb');
}

// Test error route
app.get("/testerror", (req, res) => {
  throw new ExpressError(500, "Testing ExpressError!");
});

// Root route (home page)
app.get("/", wrapAsync(async (req, res) => {
  const topListings = await Listing.find({}).limit(4);
  res.render("home", { topListings });
}));

// Use routers
app.use("/", usersRouter);
app.use("/listings", listingsRouter);
app.use("/", bookingsRouter);
app.use("/", chatsRouter);

// Error middleware
app.use((err, req, res, next) => {
  const { statusCode = 500, message = "Something went wrong!" } = err;
  console.log(err);
  console.log("middleware is working 2");
  res.status(statusCode).render("error.ejs", { message });
});

// Socket.io connection
io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // Join a room for a specific user
  socket.on("join-room", (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined room ${userId}`);
  });

  // Handle sending a message
  socket.on("send-message", async (data) => {
    try {
      const chatMessage = new ChatMessage({
        listing: data.listingId,
        sender: data.senderId,
        receiver: data.receiverId,
        content: data.content,
      });
      await chatMessage.save();

      // Emit the message to both sender and receiver
      io.to(data.senderId).emit("new-message", chatMessage);
      io.to(data.receiverId).emit("new-message", chatMessage);
    } catch (err) {
      console.error(err);
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
