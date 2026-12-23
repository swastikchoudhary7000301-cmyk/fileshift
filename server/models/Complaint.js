import mongoose from 'mongoose';
const eventSchema = new mongoose.Schema({
  status: String, note: { type: String, default: '' }, updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });
const complaintSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  category: { type: String, required: true, enum: ['Classroom','Electricity','Water','Internet/Wi-Fi','Laboratory','Library','Cleanliness','Other'] },
  description: { type: String, required: true, maxlength: 3000 },
  location: { type: String, required: true, maxlength: 160 },
  attachment: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['Pending','Assigned','In Progress','Resolved','Rejected'], default: 'Pending' },
  history: [eventSchema]
}, { timestamps: true });
export default mongoose.model('Complaint', complaintSchema);
