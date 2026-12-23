import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Notice from '../models/Notice.js';
import Complaint from '../models/Complaint.js';
import LeaveRequest from '../models/LeaveRequest.js';
import DocumentRequest from '../models/DocumentRequest.js';

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User.deleteMany({}),Notice.deleteMany({}),Complaint.deleteMany({}),LeaveRequest.deleteMany({}),DocumentRequest.deleteMany({})]);
const users=await User.create([
 {name:'Campus Administrator',email:'admin@campusflow.demo',password:'Admin@123',role:'admin',department:'Administration',collegeId:'ADM001'},
 {name:'Aarav Sharma',email:'faculty1@campusflow.demo',password:'Faculty@123',role:'faculty',department:'Information Technology',collegeId:'FAC001'},
 {name:'Priya Verma',email:'faculty2@campusflow.demo',password:'Faculty@123',role:'faculty',department:'Computer Science',collegeId:'FAC002'},
 ...['Rohan','Ananya','Vikram','Meera','Kunal'].map((name,i)=>({name,email:`student${i+1}@campusflow.demo`,password:'Student@123',role:'student',department:i%2?'Computer Science':'Information Technology',collegeId:`STU00${i+1}`} ))
]);
const [admin,fac1,,s1,s2,s3]=users;
await Notice.create([
 {title:'End Semester Examination Schedule',description:'The end semester examination timetable will be published on the student portal. Students should check the notice board regularly.',category:'Examination',isImportant:true,createdBy:admin},
 {title:'Library Operating Hours',description:'The central library will remain open from 9:00 AM to 6:00 PM on working days.',category:'General',createdBy:admin},
 {title:'Technical Workshop Registration',description:'Registration is open for the department technical workshop. Contact your faculty coordinator for details.',category:'Events',createdBy:fac1}
]);
await Complaint.create([
 {title:'Projector not working in Room 204',category:'Classroom',description:'The classroom projector does not turn on.',location:'Academic Block, Room 204',createdBy:s1,assignedTo:fac1,status:'In Progress',history:[{status:'Pending',note:'Complaint submitted',updatedBy:s1},{status:'Assigned',note:'Assigned to faculty',updatedBy:admin},{status:'In Progress',note:'Inspection started',updatedBy:fac1}]},
 {title:'Wi-Fi connectivity issue',category:'Internet/Wi-Fi',description:'Unable to connect to campus Wi-Fi.',location:'IT Department Lab',createdBy:s2,status:'Pending',history:[{status:'Pending',note:'Complaint submitted',updatedBy:s2}]}
]);
await LeaveRequest.create([{createdBy:s1,startDate:new Date('2027-01-10'),endDate:new Date('2027-01-11'),reason:'Family function',status:'Pending'},{createdBy:s2,startDate:new Date('2027-01-14'),endDate:new Date('2027-01-14'),reason:'Personal work',status:'Approved',reviewedBy:fac1,remarks:'Approved'}]);
await DocumentRequest.create([{createdBy:s1,documentType:'Bonafide Certificate',details:'Required for scholarship application',status:'Pending'},{createdBy:s3,documentType:'Character Certificate',details:'Required for internship',status:'Approved',reviewedBy:admin}]);
console.log('Seed completed. Demo accounts are documented in README.md.');
await mongoose.disconnect();
