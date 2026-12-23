import { defineField, defineType } from 'sanity';

export const legalPageType = defineType({
  name: 'legalPage',
  title: 'Páginas Legais',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Título',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug (termos-de-uso ou politica-de-privacidade)',
      type: 'slug',
      options: { source: 'title', maxLength: 64 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'updatedLabel',
      title: 'Data de atualização exibida',
      type: 'string',
    }),
    defineField({
      name: 'sections',
      title: 'Seções de texto',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'heading', title: 'Título da Seção', type: 'string' }),
            defineField({ name: 'content', title: 'Conteúdo', type: 'text', rows: 4 }),
          ],
        },
      ],
    }),
  ],
});
