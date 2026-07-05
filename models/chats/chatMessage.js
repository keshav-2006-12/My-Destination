const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema({
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    read: { type: Boolean, default: false },
}, { timestamps: true });

chatMessageSchema.index({ listing: 1, sender: 1, receiver: 1 });

module.exports = mongoose.model("ChatMessage", chatMessageSchema);
