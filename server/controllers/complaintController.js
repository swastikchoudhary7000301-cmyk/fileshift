import Complaint from '../models/Complaint.js';
import { asyncHandler } from '../utils/asyncHandler.js';
export const listComplaints = asyncHandler(async (req,res) => {
  const filter = req.user.role === 'student' ? {createdBy:req.user._id} : req.user.role === 'faculty' ? {assignedTo:req.user._id} : {};
  if (req.query.status) filter.status = req.query.status;
  const page=Math.max(1,Number(req.query.page)||1), limit=10;
  const [items,total]=await Promise.all([Complaint.find(filter).populate('createdBy','name email department').populate('assignedTo','name').sort({createdAt:-1}).skip((page-1)*limit).limit(limit),Complaint.countDocuments(filter)]);
  res.json({items,total,page,pages:Math.ceil(total/limit)});
});
export const createComplaint = asyncHandler(async (req,res) => {
  const item = await Complaint.create({...req.body,attachment:req.file?`/uploads/${req.file.filename}`:'',createdBy:req.user._id,history:[{status:'Pending',note:'Complaint submitted',updatedBy:req.user._id}]});
  res.status(201).json(item);
});
export const updateComplaint = asyncHandler(async (req,res) => {
  const item=await Complaint.findById(req.params.id);
  if(!item) return res.status(404).json({message:'Complaint not found'});
  if(req.user.role==='faculty' && String(item.assignedTo)!==String(req.user._id)) return res.status(403).json({message:'Complaint not assigned to you'});
  if(req.body.status) item.status=req.body.status;
  if(req.body.assignedTo && req.user.role==='admin') item.assignedTo=req.body.assignedTo;
  item.history.push({status:item.status,note:req.body.note||'Status updated',updatedBy:req.user._id});
  await item.save(); res.json(await item.populate('createdBy assignedTo','name email'));
});
