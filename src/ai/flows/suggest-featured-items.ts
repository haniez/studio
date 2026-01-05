'use server';

/**
 * @fileOverview A flow that suggests featured items for a seller's profile page.
 *
 * - suggestFeaturedItems - A function that suggests featured items.
 * - SuggestFeaturedItemsInput - The input type for the suggestFeaturedItems function.
 * - SuggestFeaturedItemsOutput - The return type for the suggestFeaturedItems function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestFeaturedItemsInputSchema = z.object({
  items: z.array(
    z.object({
      itemNumber: z.number().describe('The unique item number for the product.'),
      title: z.string().describe('The title of the product.'),
      description: z.string().describe('A description of the product.'),
      clickThroughRate: z
        .number()
        .optional()
        .describe('The click-through rate of the product.'),
    })
  ).describe('A list of items to choose featured items from.'),
  maxItems: z
    .number()
    .default(3)
    .describe('The maximum number of featured items to suggest.'),
});
export type SuggestFeaturedItemsInput = z.infer<typeof SuggestFeaturedItemsInputSchema>;

const SuggestFeaturedItemsOutputSchema = z.object({
  featuredItemNumbers: z
    .array(z.number())
    .describe('A list of item numbers to feature.'),
});
export type SuggestFeaturedItemsOutput = z.infer<typeof SuggestFeaturedItemsOutputSchema>;

export async function suggestFeaturedItems(
  input: SuggestFeaturedItemsInput
): Promise<SuggestFeaturedItemsOutput> {
  return suggestFeaturedItemsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestFeaturedItemsPrompt',
  input: {schema: SuggestFeaturedItemsInputSchema},
  output: {schema: SuggestFeaturedItemsOutputSchema},
  prompt: `You are an expert in selecting featured items for online sellers to highlight on their profile page.

Given the following list of items, recommend up to {{{maxItems}}} items to feature. Consider the item title, description, and click-through rate when available to determine the popularity and relevance of the item. Only return the item numbers.

Items:
{{#each items}}
- Item Number: {{itemNumber}}, Title: {{title}}, Description: {{description}}{{#if clickThroughRate}}, Click-Through Rate: {{clickThroughRate}}{{/if}}
{{/each}}

Featured Item Numbers:`,
});

const suggestFeaturedItemsFlow = ai.defineFlow(
  {
    name: 'suggestFeaturedItemsFlow',
    inputSchema: SuggestFeaturedItemsInputSchema,
    outputSchema: SuggestFeaturedItemsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
