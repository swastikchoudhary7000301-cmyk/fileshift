import mongoose from 'mongoose';
const documentSchema = new mongoose.Schema({
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  documentType: { type: String, required: true, enum: ['Bonafide Certificate','Character Certificate','College ID Assistance','Other'] },
  details: { type: String, default: '', maxlength: 2000 },
  status: { type: String, enum: ['Pending','Approved','Rejected','Completed'], default: 'Pending' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  remarks: { type: String, default: '' },
  history: [{ status: String, note: String, updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true });
export default mongoose.model('DocumentRequest', documentSchema);
