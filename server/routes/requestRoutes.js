import {Router} from 'express';
import {listLeaves,createLeave,reviewLeave,listDocuments,createDocument,reviewDocument} from '../controllers/requestController.js';
import {protect,allow} from '../middleware/auth.js';
const router=Router(); router.use(protect);
router.get('/leaves',listLeaves); router.post('/leaves',allow('student'),createLeave); router.patch('/leaves/:id',allow('faculty','admin'),reviewLeave);
router.get('/documents',listDocuments); router.post('/documents',allow('student'),createDocument); router.patch('/documents/:id',allow('admin'),reviewDocument);
export default router;
