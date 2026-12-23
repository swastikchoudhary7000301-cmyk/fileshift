import Notice from '../models/Notice.js';
import { asyncHandler } from '../utils/asyncHandler.js';
export const listNotices = asyncHandler(async (req,res) => {
  const { search='', category='' } = req.query;
  const filter = { isPublished: true };
  if (category) filter.category = category;
  if (search) filter.$or = [{ title: new RegExp(search,'i') },{ description: new RegExp(search,'i') }];
  const page = Math.max(1, Number(req.query.page)||1), limit = 10;
  const [items,total] = await Promise.all([Notice.find(filter).populate('createdBy','name').sort({isImportant:-1,createdAt:-1}).skip((page-1)*limit).limit(limit), Notice.countDocuments(filter)]);
  res.json({ items, total, page, pages: Math.ceil(total/limit) });
});
export const createNotice = asyncHandler(async (req,res) => res.status(201).json(await Notice.create({ ...req.body, createdBy:req.user._id })));
export const updateNotice = asyncHandler(async (req,res) => {
  const item = await Notice.findByIdAndUpdate(req.params.id, req.body, {new:true,runValidators:true});
  if (!item) return res.status(404).json({message:'Notice not found'}); res.json(item);
});
export const deleteNotice = asyncHandler(async (req,res) => {
  const item = await Notice.findByIdAndDelete(req.params.id);
  if (!item) return res.status(404).json({message:'Notice not found'}); res.json({message:'Notice deleted'});
});
