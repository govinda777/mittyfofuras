import { defineArrayMember, defineField, defineType } from 'sanity';

export const homePageType = defineType({
  name: 'homePage',
  title: 'Página Inicial & FAQ',
  type: 'document',
  fields: [
    defineField({
      name: 'heroBadge',
      title: 'Selo do Hero',
      type: 'string',
    }),
    defineField({
      name: 'heroTitle',
      title: 'Título Principal (Hero)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'heroSubtitle',
      title: 'Subtítulo (Hero)',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'heroCtaLabel',
      title: 'Texto do Botão Principal',
      type: 'string',
    }),
    defineField({
      name: 'howItWorksSteps',
      title: 'Como Funciona (3 passos)',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({ name: 'title', title: 'Título', type: 'string' }),
            defineField({ name: 'description', title: 'Descrição', type: 'text', rows: 2 }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'faqItems',
      title: 'Perguntas Frequentes (FAQ)',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({ name: 'question', title: 'Pergunta', type: 'string' }),
            defineField({ name: 'answer', title: 'Resposta', type: 'text', rows: 3 }),
          ],
        }),
      ],
    }),
  ],
});
