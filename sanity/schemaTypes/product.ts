import { defineArrayMember, defineField, defineType } from 'sanity';

export const productType = defineType({
  name: 'product',
  title: 'Produtos Digitais',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Título do Produto',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug (mesmo nome da pasta no Google Drive)',
      type: 'slug',
      description:
        'Use o mesmo nome da pasta no Google Drive (ex.: kit-pascoa-fofo). NUNCA cole o link do Google Drive no Sanity (dataset público).',
      options: { source: 'title', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Categoria',
      type: 'reference',
      to: [{ type: 'category' }],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'coverImage',
      title: 'Imagem Principal do Produto (Capa)',
      type: 'image',
      description: 'Foto principal exibida no card da vitrine e no topo da página do produto.',
      options: { hotspot: true },
      fields: [defineField({ name: 'alt', title: 'Texto alternativo', type: 'string' })],
    }),
    defineField({
      name: 'shortDescription',
      title: 'Resumo curto (card)',
      type: 'string',
      validation: (Rule) => Rule.required().max(160),
    }),
    defineField({
      name: 'description',
      title: 'Descrição completa',
      type: 'text',
      rows: 5,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'priceCents',
      title: 'Preço em centavos (ex.: 2990 = R$ 29,90)',
      type: 'number',
      validation: (Rule) => Rule.required().integer().positive(),
    }),
    defineField({
      name: 'formats',
      title: 'Formatos inclusos (ex.: PDF, PNG, SVG)',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
    }),
    defineField({
      name: 'previewImages',
      title: 'Imagens de Preview (somente vitrine pública)',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'image',
          options: { hotspot: true },
          fields: [defineField({ name: 'alt', title: 'Texto alternativo', type: 'string' })],
        }),
      ],
    }),
    defineField({
      name: 'featured',
      title: 'Destaque na Home?',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'active',
      title: 'Ativo na vitrine?',
      type: 'boolean',
      initialValue: true,
    }),
  ],
});
