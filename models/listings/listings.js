const { required } = require("joi");
const mongoose = require("mongoose");
const schema = mongoose.Schema;
const Review = require("../reviews/review");
const listingsSchema = new schema({
    title: {
        type: String,
        required:true,
      },
      
    description:{
        type: String,
        required: true,
       
    },
    image:{
        url:{ 
            type:String,
            default :"https://images.unsplash.com/photo-1625505826533-5c80aca7d157?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGdvYXxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60",
            set :(v) =>
               v === "" ? "https://images.unsplash.com/photo-1625505826533-5c80aca7d157?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGdvYXxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60" : v ,
        }
    },
    price:{
        type: Number,
        
        default: 0,
        required: true,
    },
    location:{
        type:String,
        required: true,
    },
    country: {
            type: String,
            required: true,
            message: "Please enter a valid country name."
          },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Review"
      }
    ]
}, { timestamps: true });

listingsSchema.post("findOneAndDelete", async function (doc) {
  if (doc) {
    await Review.deleteMany({ _id: { $in: doc.reviews } });
  }
});

const Listing = mongoose.model("Listing",listingsSchema);
module.exports =Listing;
