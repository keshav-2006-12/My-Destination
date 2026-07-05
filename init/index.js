require("dotenv").config();
const mongoose = require("mongoose");
const Listingdata = require("./data.js");
const Listing = require("../models/listings/listings.js");
const User = require("../models/users/user.js");

main()
.then(()=>{
    console.log("mongodb database is connected");
})
.catch((err) => console.log(err));

async function main() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/airbnb');
}

const Listingsinit = async()=>{
    await Listing.deleteMany({});
    await User.deleteMany({});
    const users = await User.create(Listingdata.users);
    const listings = Listingdata.listings.map((listing, idx) => {
        return { ...listing, owner: users[idx % users.length]._id };
    });
    await Listing.create(listings);
    console.log("insertion completed succesfully");
}

Listingsinit();
