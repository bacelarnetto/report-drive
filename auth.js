#!/usr/bin/env node
import axios from 'axios';
import { readFileSync, writeFileSync } from 'fs';

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI = 'https://oauth.pstmn.io/v1/callback',
} = process.env;

if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
  console.error('Configure GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no .env');
  process.exit(1);
}

const code = process.argv[2];

if (!code) {
  const url =
    'https://accounts.google.com/o/oauth2/v2/auth' +
    '?client_id=' + GOOGLE_CLIENT_ID +
    '&redirect_uri=' + encodeURIComponent(GOOGLE_REDIRECT_URI) +
    '&response_type=code' +
    '&scope=' + encodeURIComponent('https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/documents') +
    '&access_type=offline' +
    '&prompt=consent';

  console.log('\n1. Abra essa URL no navegador:\n');
  console.log(url);
  console.log('\n2. Apos o login, copie o "code" da URL de callback e execute:\n');
  console.log('   npm run auth -- "SEU_CODE_AQUI"\n');
  process.exit(0);
}

const { data } = await axios.post(
  'https://oauth2.googleapis.com/token',
  new URLSearchParams({
    code,
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    redirect_uri: GOOGLE_REDIRECT_URI,
    grant_type: 'authorization_code',
  }),
  { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
);

if (!data.refresh_token) {
  console.error('Nenhum refresh_token retornado. Certifique-se de usar prompt=consent na URL.');
  process.exit(1);
}

const envPath = new URL('.env', import.meta.url).pathname;
let env = readFileSync(envPath, 'utf-8');
env = env.replace(/^GOOGLE_REFRESH_TOKEN=.*$/m, 'GOOGLE_REFRESH_TOKEN=' + data.refresh_token);
writeFileSync(envPath, env);

console.log('\nAutenticado com sucesso!');
console.log('GOOGLE_REFRESH_TOKEN salvo no .env automaticamente.');
console.log('Access token (valido por 1h):', data.access_token.substring(0, 20) + '...\n');
