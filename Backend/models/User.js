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
  studyGoal: { type: String, enum: ["Any skill", "DevOps", "Development", "Data"], default: "Any skill" },
  studyMinutes: { type: Number, enum: [5,10,20,30], default: 20 },
  savedLessons: { type: [String], default: [] },
  learningCompleted: { type: [String], default: [] },
  password: {
    type: String,
    required: true,
  },
});



const EducatsyUser = new mongoose.model("User", userSchema);
module.exports = EducatsyUser