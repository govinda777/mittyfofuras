import { defineField, defineType } from 'sanity';

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Configurações da Loja & WhatsApp',
  type: 'document',
  fields: [
    defineField({
      name: 'storeName',
      title: 'Nome da Loja',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'whatsappNumber',
      title: 'WhatsApp da Andreia / Mit (apenas dígitos com DDI 55)',
      type: 'string',
      description: 'Exemplo: 5511999999999 (sem espaços, traços ou parênteses).',
      validation: (Rule) =>
        Rule.required().regex(/^\d{12,15}$/, {
          name: 'apenas dígitos com DDI e DDD',
        }),
    }),
    defineField({
      name: 'seoTitle',
      title: 'Título SEO',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'seoDescription',
      title: 'Descrição SEO',
      type: 'text',
      rows: 3,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'canonicalUrl',
      title: 'URL Canônica',
      type: 'url',
    }),
    defineField({
      name: 'instagramUrl',
      title: 'Instagram',
      type: 'url',
    }),
    defineField({
      name: 'supportEmail',
      title: 'E-mail de Suporte / LGPD',
      type: 'string',
    }),
    defineField({
      name: 'companyFooter',
      title: 'Texto do Rodapé',
      type: 'string',
    }),
  ],
});
