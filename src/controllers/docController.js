import { getToken } from '../services/authService.js';
import { renderTemplate, renderHtmlTemplate, TEMPLATES } from '../services/templateService.js';
import { getOrCreateFolder, createGoogleDoc, createGoogleDocFromHtml, uploadImage, makePublic } from '../services/driveService.js';
import { findPlaceholderIndex, replacePlaceholderWithImage } from '../services/docsService.js';

const FOLDER_NAME = 'report-doc';

export function renderDoc(req, res) {
  const { type, ...values } = req.body;
  if (!type || !TEMPLATES.includes(type)) {
    return res.status(400).json({ error: `type inválido. Use: ${TEMPLATES.join(', ')}` });
  }
  const result = renderTemplate(type, values);
  res.json({ type, result });
}

export async function createDoc(req, res) {
  const { type, nome, ...values } = req.body;
  if (!type || !TEMPLATES.includes(type)) {
    return res.status(400).json({ error: `type inválido. Use: ${TEMPLATES.join(', ')}` });
  }
  try {
    const token = await getToken();
    const h = { Authorization: 'Bearer ' + token };
    const folderId = await getOrCreateFolder(FOLDER_NAME, h);
    const content = renderTemplate(type, values);
    const docName = nome || `${type}-${Date.now()}`;
    const doc = await createGoogleDoc(docName, content, folderId, h);
    res.json({
      type,
      docId: doc.id,
      docUrl: `https://docs.google.com/document/d/${doc.id}/edit`,
      nome: docName,
      pasta: FOLDER_NAME,
    });
  } catch (e) {
    const msg = e.response?.data?.error?.message || e.message;
    res.status(500).json({ error: msg });
  }
}

// Opção 2: batchUpdate via Docs API — imagem substitui {{foto}} com posicionamento exato
export async function createDocWithImage(req, res) {
  const { nome, ...values } = req.body;
  if (!req.file) return res.status(400).json({ error: 'Envie o campo "foto" com o arquivo de imagem.' });
  try {
    const token = await getToken();
    const h = { Authorization: 'Bearer ' + token };
    const folderId = await getOrCreateFolder(FOLDER_NAME, h);

    const imgFile = await uploadImage(req.file.buffer, req.file.mimetype, req.file.originalname, folderId, h);
    const imageUrl = await makePublic(imgFile.id, h);

    const content = renderTemplate('ficha-inspecao', values);
    const docName = nome || `ficha-inspecao-${Date.now()}`;
    const doc = await createGoogleDoc(docName, content, folderId, h);

    const placeholder = await findPlaceholderIndex(doc.id, '{{foto}}', h);
    if (placeholder) {
      await replacePlaceholderWithImage(doc.id, placeholder.startIndex, placeholder.endIndex, imageUrl, h);
    }

    res.json({
      tipo: 'opcao2-batchUpdate',
      docId: doc.id,
      docUrl: `https://docs.google.com/document/d/${doc.id}/edit`,
      nome: docName,
      pasta: FOLDER_NAME,
    });
  } catch (e) {
    const msg = e.response?.data?.error?.message || e.message;
    res.status(500).json({ error: msg });
  }
}

// Opção 3: HTML com <img src="URL"> — convertido direto para Google Doc
export async function createDocWithImageHtml(req, res) {
  const { nome, ...values } = req.body;
  if (!req.file) return res.status(400).json({ error: 'Envie o campo "foto" com o arquivo de imagem.' });
  try {
    const token = await getToken();
    const h = { Authorization: 'Bearer ' + token };
    const folderId = await getOrCreateFolder(FOLDER_NAME, h);

    const imgFile = await uploadImage(req.file.buffer, req.file.mimetype, req.file.originalname, folderId, h);
    const imageUrl = await makePublic(imgFile.id, h);

    const html = renderHtmlTemplate('ficha-inspecao-html', { ...values, foto: imageUrl });
    const docName = nome || `ficha-inspecao-html-${Date.now()}`;
    const doc = await createGoogleDocFromHtml(docName, html, folderId, h);

    res.json({
      tipo: 'opcao3-html',
      docId: doc.id,
      docUrl: `https://docs.google.com/document/d/${doc.id}/edit`,
      nome: docName,
      pasta: FOLDER_NAME,
    });
  } catch (e) {
    const msg = e.response?.data?.error?.message || e.message;
    res.status(500).json({ error: msg });
  }
}
