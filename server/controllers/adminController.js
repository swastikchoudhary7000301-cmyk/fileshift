import User from '../models/User.js';
import Notice from '../models/Notice.js';
import Complaint from '../models/Complaint.js';
import LeaveRequest from '../models/LeaveRequest.js';
import DocumentRequest from '../models/DocumentRequest.js';
import { asyncHandler } from '../utils/asyncHandler.js';
export const stats=asyncHandler(async(_req,res)=>{
 const [students,faculty,complaints,pendingComplaints,notices,pendingLeaves,documentRequests]=await Promise.all([
 User.countDocuments({role:'student',isActive:true}),User.countDocuments({role:'faculty',isActive:true}),
 Complaint.countDocuments(),Complaint.countDocuments({status:{$in:['Pending','Assigned','In Progress']}}),
 Notice.countDocuments({isPublished:true}),LeaveRequest.countDocuments({status:'Pending'}),DocumentRequest.countDocuments({status:'Pending'})
 ]);
 res.json({students,faculty,complaints,pendingComplaints,notices,pendingLeaves,documentRequests});
});
export const users=asyncHandler(async(req,res)=>{
 const filter={}; if(req.query.role)filter.role=req.query.role; if(req.query.department)filter.department=req.query.department;
 if(req.query.search)filter.$or=[{name:new RegExp(req.query.search,'i')},{email:new RegExp(req.query.search,'i')},{collegeId:new RegExp(req.query.search,'i')}];
 const page=Math.max(1,Number(req.query.page)||1),limit=10;
 const [items,total]=await Promise.all([User.find(filter).select('-password').sort({createdAt:-1}).skip((page-1)*limit).limit(limit),User.countDocuments(filter)]);
 res.json({items,total,page,pages:Math.ceil(total/limit)});
});
export const createUser=asyncHandler(async(req,res)=>{
 const {name,email,password,role,department,collegeId}=req.body;
 if(!name||!email||!password||!['student','faculty','admin'].includes(role))return res.status(400).json({message:'All required fields must be valid'});
 const user=await User.create({name,email,password,role,department,collegeId}); res.status(201).json({id:user._id,name:user.name,email:user.email,role:user.role});
});
export const editUser=asyncHandler(async(req,res)=>{
 const data={}; ['name','department','collegeId','phone','role','isActive'].forEach(k=>{if(req.body[k]!==undefined)data[k]=req.body[k]});
 if(req.body.password)data.password=req.body.password;
 const user=await User.findById(req.params.id); if(!user)return res.status(404).json({message:'User not found'});
 Object.assign(user,data); await user.save(); res.json({id:user._id,name:user.name,email:user.email,role:user.role,isActive:user.isActive});
});
export const removeUser=asyncHandler(async(req,res)=>{
 if(String(req.params.id)===String(req.user._id))return res.status(400).json({message:'You cannot delete your own account'});
 const user=await User.findByIdAndDelete(req.params.id); if(!user)return res.status(404).json({message:'User not found'}); res.json({message:'User deleted'});
});
