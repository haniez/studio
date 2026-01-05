'use server';

/**
 * @fileOverview A flow that extracts product details from a URL.
 *
 * - extractProductDetails - A function that extracts product details.
 * - ExtractProductDetailsInput - The input type for the extractProductDetails function.
 * - ExtractProductDetailsOutput - The return type for the extractProductDetails function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractProductDetailsInputSchema = z.object({
  url: z.string().url().describe('The URL of the product page.'),
});
export type ExtractProductDetailsInput = z.infer<typeof ExtractProductDetailsInputSchema>;

const ExtractProductDetailsOutputSchema = z.object({
  productTitle: z.string().describe('The extracted title of the product.'),
  imageUrl: z.string().url().optional().describe('The URL of the main product image.'),
  imageHint: z.string().optional().describe('A hint for the AI to find a similar image.'),
});
export type ExtractProductDetailsOutput = z.infer<typeof ExtractProductDetailsOutputSchema>;


export async function extractProductDetails(
  input: ExtractProductDetailsInput
): Promise<ExtractProductDetailsOutput> {
  return extractProductDetailsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractProductDetailsPrompt',
  input: {schema: ExtractProductDetailsInputSchema},
  output: {schema: ExtractProductDetailsOutputSchema},
  prompt: `You are an expert at extracting product information from a webpage URL. Analyze the content of the given URL and extract the product title and the main product image URL.

If you cannot find an image URL, do not include the imageUrl field in your response.

URL: {{{url}}}`,
});

const extractProductDetailsFlow = ai.defineFlow(
  {
    name: 'extractProductDetailsFlow',
    inputSchema: ExtractProductDetailsInputSchema,
    outputSchema: ExtractProductDetailsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
