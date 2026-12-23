import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
const tokenFor = user => jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const safeUser = user => ({ id: user._id, name: user.name, email: user.email, role: user.role, department: user.department, collegeId: user.collegeId, phone: user.phone });
export const register = asyncHandler(async (req,res) => {
  const { name,email,password,department,collegeId } = req.body;
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ message: 'Name, email and password (6+ characters) are required' });
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already registered' });
  const user = await User.create({ name,email,password,department,collegeId,role:'student' });
  res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
});
export const login = asyncHandler(async (req,res) => {
  const user = await User.findOne({ email: req.body.email?.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password || ''))) return res.status(401).json({ message: 'Invalid email or password' });
  if (!user.isActive) return res.status(403).json({ message: 'Your account is deactivated' });
  res.json({ token: tokenFor(user), user: safeUser(user) });
});
export const me = asyncHandler(async (req,res) => res.json({ user: safeUser(req.user) }));
export const updateProfile = asyncHandler(async (req,res) => {
  const allowed = ['name','department','collegeId','phone'];
  allowed.forEach(k => { if (req.body[k] !== undefined) req.user[k] = req.body[k]; });
  await req.user.save(); res.json({ user: safeUser(req.user) });
});
