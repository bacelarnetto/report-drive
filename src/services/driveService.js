import axios from 'axios';

const DRIVE = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';

export async function getOrCreateFolder(name, h) {
  const { data } = await axios.get(DRIVE + '/files', {
    params: {
      q: `name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: 'files(id,name)',
    },
    headers: h,
  });
  if (data.files.length > 0) return data.files[0].id;
  const { data: folder } = await axios.post(
    DRIVE + '/files',
    { name, mimeType: 'application/vnd.google-apps.folder' },
    { headers: h }
  );
  return folder.id;
}

export async function uploadImage(buffer, mimeType, name, folderId, h) {
  const boundary = 'boundary_' + Date.now();
  const metadata = JSON.stringify({ name, parents: [folderId] });
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`),
    buffer,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  const { data } = await axios.post(UPLOAD + '/files?uploadType=multipart', body, {
    headers: { ...h, 'Content-Type': `multipart/related; boundary=${boundary}` },
    maxBodyLength: Infinity,
  });
  return data;
}

export async function makePublic(fileId, h) {
  await axios.post(`${DRIVE}/files/${fileId}/permissions`, { role: 'reader', type: 'anyone' }, { headers: h });
  return `https://drive.google.com/uc?id=${fileId}`;
}

export async function createGoogleDoc(name, content, folderId, h) {
  const boundary = 'boundary_' + Date.now();
  const metadata = JSON.stringify({
    name,
    mimeType: 'application/vnd.google-apps.document',
    parents: [folderId],
  });
  const body = [
    '--' + boundary,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    '--' + boundary,
    'Content-Type: text/plain; charset=UTF-8',
    '',
    content,
    '--' + boundary + '--',
  ].join('\r\n');

  const { data } = await axios.post(UPLOAD + '/files?uploadType=multipart', body, {
    headers: { ...h, 'Content-Type': `multipart/related; boundary=${boundary}` },
  });
  return data;
}

export async function createGoogleDocFromHtml(name, html, folderId, h) {
  const boundary = 'boundary_' + Date.now();
  const metadata = JSON.stringify({
    name,
    mimeType: 'application/vnd.google-apps.document',
    parents: [folderId],
  });
  const body = [
    '--' + boundary,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    '--' + boundary,
    'Content-Type: text/html; charset=UTF-8',
    '',
    html,
    '--' + boundary + '--',
  ].join('\r\n');

  const { data } = await axios.post(UPLOAD + '/files?uploadType=multipart', body, {
    headers: { ...h, 'Content-Type': `multipart/related; boundary=${boundary}` },
  });
  return data;
}
