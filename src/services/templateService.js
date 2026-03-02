import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, '../../templates');

export const TEMPLATES = ['relatorio', 'notificacao', 'ficha-inspecao'];

export function renderHtmlTemplate(name, values) {
  const template = readFileSync(join(TEMPLATES_DIR, `${name}.html`), 'utf-8');
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? `{{${key}}}`);
}

export function renderTemplate(type, values) {
  const template = readFileSync(join(TEMPLATES_DIR, `${type}.txt`), 'utf-8');
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? `{{${key}}}`);
}
