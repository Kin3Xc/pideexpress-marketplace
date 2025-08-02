import { Router } from 'express';

const router = Router();

// Rutas públicas del marketplace
router.get('/products', (req, res) => {
  res.json({ message: 'Productos del marketplace' });
});

router.get('/sellers', (req, res) => {
  res.json({ message: 'Vendedores del marketplace' });
});

router.get('/categories', (req, res) => {
  res.json({ message: 'Categorías del marketplace' });
});

export default router; 