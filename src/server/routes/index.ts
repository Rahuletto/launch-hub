import { Router } from 'express';
import initRoutes from './init';
import internalRoutes from './internal';
import productsRoutes from './products';
import settingsRoutes from './settings';
import modRoutes from './mod';
import schedulerRoutes from './scheduler';

const router = Router();

router.use(initRoutes);
router.use(internalRoutes);
router.use(productsRoutes);
router.use(settingsRoutes);
router.use(modRoutes);
router.use(schedulerRoutes);

export default router;
