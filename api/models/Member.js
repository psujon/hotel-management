const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  name: { type: String, required: true },
  mobile: { type: String, required: true },
  remarks: { type: String },
}, { timestamps: true });

module.exports = mongoose.models.Member || mongoose.model('Member', memberSchema);