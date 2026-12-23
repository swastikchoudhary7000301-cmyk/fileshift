import {Router} from 'express';
import {stats,users,createUser,editUser,removeUser} from '../controllers/adminController.js';
import {protect,allow} from '../middleware/auth.js';
const router=Router(); router.use(protect,allow('admin'));
router.get('/stats',stats); router.get('/users',users); router.post('/users',createUser); router.patch('/users/:id',editUser); router.delete('/users/:id',removeUser);
export default router;
