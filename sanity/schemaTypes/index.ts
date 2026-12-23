import { type SchemaTypeDefinition } from 'sanity';
import { categoryType } from './category';
import { homePageType } from './homePage';
import { legalPageType } from './legalPage';
import { productType } from './product';
import { siteSettingsType } from './siteSettings';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [siteSettingsType, homePageType, categoryType, productType, legalPageType],
};
