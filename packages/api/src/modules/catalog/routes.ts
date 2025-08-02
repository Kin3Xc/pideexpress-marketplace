import { Router } from 'express';

const router = Router();

// Rutas de productos
router.get('/products', (req, res) => {
  res.json({ message: 'Lista de productos' });
});

router.get('/products/:id', (req, res) => {
  res.json({ message: `Producto ${req.params.id}` });
});

router.post('/products', (req, res) => {
  res.json({ message: 'Producto creado' });
});

router.put('/products/:id', (req, res) => {
  res.json({ message: `Producto ${req.params.id} actualizado` });
});

router.delete('/products/:id', (req, res) => {
  res.json({ message: `Producto ${req.params.id} eliminado` });
});

// Rutas de categorías
router.get('/categories', (req, res) => {
  res.json({ message: 'Lista de categorías' });
});

export default router; 