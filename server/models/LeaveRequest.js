import mongoose from 'mongoose';
const leaveSchema = new mongoose.Schema({
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: Date, required: true }, endDate: { type: Date, required: true },
  reason: { type: String, required: true, maxlength: 2000 },
  status: { type: String, enum: ['Pending','Approved','Rejected'], default: 'Pending' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  remarks: { type: String, default: '' },
  history: [{ status: String, note: String, updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true });
export default mongoose.model('LeaveRequest', leaveSchema);
