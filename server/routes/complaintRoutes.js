import {Router} from 'express';
import {listComplaints,createComplaint,updateComplaint} from '../controllers/complaintController.js';
import {protect,allow} from '../middleware/auth.js'; import {upload} from '../middleware/upload.js';
const router=Router(); router.use(protect);
router.get('/',listComplaints); router.post('/',allow('student'),upload.single('attachment'),createComplaint);
router.patch('/:id',allow('admin','faculty'),updateComplaint);
export default router;
