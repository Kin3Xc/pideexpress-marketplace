import { Router } from 'express';

const router = Router();

// Rutas de pedidos
router.get('/', (req, res) => {
  res.json({ message: 'Lista de pedidos' });
});

router.get('/:id', (req, res) => {
  res.json({ message: `Pedido ${req.params.id}` });
});

router.post('/', (req, res) => {
  res.json({ message: 'Pedido creado' });
});

router.put('/:id/status', (req, res) => {
  res.json({ message: `Estado del pedido ${req.params.id} actualizado` });
});

export default router; 