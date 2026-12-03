import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { readingFamilies, zorgkastReadingUrl } from './zorgkast-readings';

export const getZorgkastReading = createServerFn({method:'GET'})
  .inputValidator(data => z.object({family:z.enum(readingFamilies),language:z.enum(['nl','en','ps']),part:z.number().int().min(1).max(20).default(1)}).parse(data))
  .handler(async ({data}) => {
    const { fetchZorgkastReading } = await import('./zorgkast-reading.server');
    return fetchZorgkastReading(zorgkastReadingUrl(data.family,data.language,data.part));
  });
