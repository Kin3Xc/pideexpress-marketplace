import { Router } from 'express';
import { register, login, logout, getProfile } from './controllers';

const router = Router();

// Rutas públicas
router.post('/register', register);
router.post('/login', login);
router.post('/logout', logout);

// Rutas protegidas
router.get('/profile', getProfile);

export default router; 