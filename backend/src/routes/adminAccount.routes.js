import { Router } from 'express';
import {
  createAdmin,
  deleteAdminById,
  listAdmins,
  updateAdminById,
  updateMyPassword,
  updateMyProfile,
} from '../controllers/adminAccount.controller.js';

const router = Router();

router.get('/', listAdmins);
router.put('/me', updateMyProfile);
router.put('/me/password', updateMyPassword);
router.post('/', createAdmin);
router.put('/:id', updateAdminById);
router.delete('/:id', deleteAdminById);

export default router;
