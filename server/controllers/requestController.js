import LeaveRequest from '../models/LeaveRequest.js';
import DocumentRequest from '../models/DocumentRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
const make = Model => asyncHandler(async(req,res)=>{
  const filter=req.user.role==='student'?{createdBy:req.user._id}:{};
  if(req.query.status) filter.status=req.query.status;
  const items=await Model.find(filter).populate('createdBy','name email department').populate('reviewedBy','name').sort({createdAt:-1}).limit(100);
  res.json(items);
});
const create = (Model, fields) => asyncHandler(async(req,res)=>{
  const data={}; fields.forEach(k=>data[k]=req.body[k]);
  if(fields.includes('startDate') && new Date(data.endDate)<new Date(data.startDate)) return res.status(400).json({message:'End date must be on or after start date'});
  const item=await Model.create({...data,createdBy:req.user._id,history:[{status:'Pending',note:'Request submitted',updatedBy:req.user._id}]});
  res.status(201).json(item);
});
const review = Model => asyncHandler(async(req,res)=>{
  const item=await Model.findById(req.params.id);
  if(!item) return res.status(404).json({message:'Request not found'});
  item.status=req.body.status; item.remarks=req.body.remarks||''; item.reviewedBy=req.user._id;
  item.history.push({status:item.status,note:item.remarks,updatedBy:req.user._id});
  await item.save(); res.json(item);
});
export const listLeaves=make(LeaveRequest), createLeave=create(LeaveRequest,['startDate','endDate','reason']), reviewLeave=review(LeaveRequest);
export const listDocuments=make(DocumentRequest), createDocument=create(DocumentRequest,['documentType','details']), reviewDocument=review(DocumentRequest);
