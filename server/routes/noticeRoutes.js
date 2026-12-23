import {Router} from 'express';
import {listNotices,createNotice,updateNotice,deleteNotice} from '../controllers/noticeController.js';
import {protect,allow} from '../middleware/auth.js';
const router=Router(); router.use(protect);
router.get('/',listNotices); router.post('/',allow('admin','faculty'),createNotice);
router.put('/:id',allow('admin','faculty'),updateNotice); router.delete('/:id',allow('admin'),deleteNotice);
export default router;
