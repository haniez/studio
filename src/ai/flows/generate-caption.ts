'use server';

/**
 * @fileOverview A flow that generates a product caption from a title.
 *
 * - generateCaption - A function that generates a product caption.
 * - GenerateCaptionInput - The input type for the generateCaption function.
 * - GenerateCaptionOutput - The return type for the generateCaption function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateCaptionInputSchema = z.object({
  productTitle: z.string().describe('The title of the product.'),
});
export type GenerateCaptionInput = z.infer<typeof GenerateCaptionInputSchema>;

const GenerateCaptionOutputSchema = z.object({
  caption: z
    .string()
    .describe('A short, engaging, and friendly caption for the product.'),
});
export type GenerateCaptionOutput = z.infer<typeof GenerateCaptionOutputSchema>;

export async function generateCaption(
  input: GenerateCaptionInput
): Promise<GenerateCaptionOutput> {
  return generateCaptionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCaptionPrompt',
  input: {schema: GenerateCaptionInputSchema},
  output: {schema: GenerateCaptionOutputSchema},
  prompt: `You are an expert copywriter for social media sellers.
Given the product title below, write a short, engaging, and friendly caption.
The caption should be no more than 2-3 sentences.

Product Title: {{{productTitle}}}
`,
});

const generateCaptionFlow = ai.defineFlow(
  {
    name: 'generateCaptionFlow',
    inputSchema: GenerateCaptionInputSchema,
    outputSchema: GenerateCaptionOutputSchema,
  },
  async input => {
    if (!input.productTitle || input.productTitle.startsWith('Could not extract')) {
      return { caption: '' };
    }
    const {output} = await prompt(input);
    return output!;
  }
);
