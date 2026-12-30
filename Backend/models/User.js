/* Educatsy user schema  */

const mongoose = require("mongoose");


const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  sessionDigest: { type: String, index: { unique: true, sparse: true } },
  sessionExpiresAt: Date,
  learningCompleted: { type: [String], default: [] },
  password: {
    type: String,
    required: true,
  },
});



const EducatsyUser = new mongoose.model("User", userSchema);
module.exports = EducatsyUser