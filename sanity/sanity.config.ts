import { defineConfig } from 'sanity';
import { structureTool, type StructureBuilder } from 'sanity/structure';
import { dataset, projectId, studioUrl } from './env';
import { schema } from './schemaTypes';

const SINGLETON_TYPES = new Set(['siteSettings', 'homePage']);

const structure = (S: StructureBuilder) =>
  S.list()
    .title('mittyfofuras · Painel Editorial')
    .items([
      S.listItem()
        .title('Configurações da Loja & WhatsApp')
        .id('siteSettings')
        .child(
          S.document()
            .schemaType('siteSettings')
            .documentId('siteSettings')
            .title('Configurações da Loja & WhatsApp')
        ),
      S.listItem()
        .title('Página Inicial & FAQ')
        .id('homePage')
        .child(
          S.document()
            .schemaType('homePage')
            .documentId('homePage')
            .title('Página Inicial & FAQ')
        ),
      S.divider(),
      ...S.documentTypeListItems().filter((item) => !SINGLETON_TYPES.has(item.getId() || '')),
    ]);

export default defineConfig({
  basePath: studioUrl,
  projectId: projectId || 'demo-project',
  dataset,
  title: `mittyfofuras (${dataset})`,
  schema,
  plugins: [structureTool({ structure })],
});
