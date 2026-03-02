#!/usr/bin/env node
import { OAuth2Client } from 'google-auth-library';
import axios from 'axios';

const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';

async function getToken() {
  if (process.env.ACCESS_TOKEN) return process.env.ACCESS_TOKEN;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    console.error('\n  Credenciais nao configuradas. Use uma das opcoes:\n');
    console.error('  1) Configure o arquivo .env com base no .env.example\n');
    console.error('  2) Ou execute com token temporario:\n     ACCESS_TOKEN="ya29.xxx" npm start\n');
    process.exit(1);
  }
  const client = new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI || 'https://oauth.pstmn.io/v1/callback');
  client.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
  const { credentials } = await client.refreshAccessToken();
  return credentials.access_token;
}

async function run() {
  console.log('POC report-drive - Google Drive API\n');
  const token = await getToken();
  const h = { Authorization: 'Bearer ' + token };
  try {
    const folder = (await axios.post(DRIVE + '/files', { name: 'POC-' + Date.now(), mimeType: 'application/vnd.google-apps.folder', parents: ['root'] }, { headers: h })).data;
    console.log('1. Pasta:', folder.id);
    const file = (await axios.post(DRIVE + '/files', { name: 'arquivo.txt', parents: [folder.id] }, { headers: h })).data;
    console.log('2. Arquivo:', file.id);
    const boundary = 'batch_' + Date.now();
    const metadata = JSON.stringify({ name: 'doc.txt', parents: [folder.id] });
    const body = [
      '--' + boundary,
      'Content-Type: application/json; charset=UTF-8',
      '',
      metadata,
      '--' + boundary,
      'Content-Type: text/plain',
      '',
      'Teste',
      '--' + boundary + '--'
    ].join('\r\n');
    const up = (await axios.post(UPLOAD + '/files?uploadType=multipart', body, { headers: { ...h, 'Content-Type': 'multipart/related; boundary=' + boundary }, maxBodyLength: Infinity })).data;
    console.log('3. Upload:', up.id);
    const list = (await axios.get(DRIVE + '/files', { params: { q: "'" + folder.id + "' in parents", fields: 'files(name)' }, headers: h })).data;
    console.log('4. Lista:', list.files.map((f) => f.name).join(', '));
    await axios.patch(DRIVE + '/files/' + file.id, { name: 'renomeado.txt' }, { headers: h });
    console.log('5. Renomeado OK');
    await axios.patch(UPLOAD + '/files/' + file.id + '?uploadType=media', 'Atualizado!', { headers: { ...h, 'Content-Type': 'text/plain' } });
    console.log('6. Conteudo atualizado OK');
    const copy = (await axios.post(DRIVE + '/files/' + up.id + '/copy', { name: 'copia.txt', parents: [folder.id] }, { headers: h })).data;
    console.log('7. Copia template:', copy.id);
    const buf = (await axios.get(DRIVE + '/files/' + file.id, { params: { alt: 'media' }, responseType: 'arraybuffer', headers: h })).data;
    console.log('8. Download:', Buffer.from(buf).toString().substring(0, 30) + '...');
    console.log('\nPOC concluida!');
  } catch (e) {
    const msg = e.response?.data?.error?.message || e.response?.data?.error || e.message;
    const detail = e.response?.data?.errors?.[0]?.message;
    console.error('Erro:', msg, detail ? '- ' + detail : '');
    process.exit(1);
  }
}
run();
