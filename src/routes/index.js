import { Router } from 'express';
import { upload } from '../middleware/upload.js';
import { renderDoc, createDoc, createDocWithImage, createDocWithImageHtml } from '../controllers/docController.js';

const router = Router();

router.post('/render', renderDoc);
router.post('/doc', createDoc);
router.post('/doc/image', upload.single('foto'), createDocWithImage);
router.post('/doc/image-html', upload.single('foto'), createDocWithImageHtml);

export default router;
