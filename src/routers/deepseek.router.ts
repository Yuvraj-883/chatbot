import express from 'express';
import { Request, Response } from 'express';
import { connectDeepSeek } from '../controllers/deepseek.controller';

const router = express.Router();

router.post('/', connectDeepSeek)

export default router; 