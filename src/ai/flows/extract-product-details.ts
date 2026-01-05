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

export const ExtractProductDetailsInputSchema = z.object({
  url: z.string().url(),
});
export type ExtractProductDetailsInput = z.infer<
  typeof ExtractProductDetailsInputSchema
>;

export const ExtractProductDetailsOutputSchema = z.object({
  productTitle: z.string().describe('The extracted title of the product.'),
  imageUrl: z
    .string()
    .url()
    .optional()
    .describe('The URL of the main product image.'),
  imageHint: z
    .string()
    .optional()
    .describe('A hint for the AI to find a similar image.'),
  finalUrl: z
    .string()
    .url()
    .describe('The final, resolved URL after any redirects.'),
});
export type ExtractProductDetailsOutput = z.infer<
  typeof ExtractProductDetailsOutputSchema
>;


export async function extractProductDetails(
  input: ExtractProductDetailsInput
): Promise<ExtractProductDetailsOutput> {
  return extractProductDetailsFlow(input);
}

const resolveUrl = ai.defineTool(
  {
    name: 'resolveUrl',
    description:
      'Resolves a given URL, following any redirects, and returns the final destination URL.',
    inputSchema: z.object({url: z.string().url()}),
    outputSchema: z.object({finalUrl: z.string().url()}),
  },
  async ({url}) => {
    try {
      const response = await fetch(url, {method: 'HEAD', redirect: 'follow'});
      return {finalUrl: response.url};
    } catch (error) {
      console.error('Error resolving URL:', error);
      // If HEAD fails, try GET as a fallback for servers that don't support it.
      try {
        const response = await fetch(url, {redirect: 'follow'});
        return {finalUrl: response.url};
      } catch (e) {
        console.error('Error resolving URL with GET:', e);
        // If all fails, return the original URL
        return {finalUrl: url};
      }
    }
  }
);

const prompt = ai.definePrompt({
  name: 'extractProductDetailsPrompt',
  input: {schema: ExtractProductDetailsInputSchema},
  output: {schema: ExtractProductDetailsOutputSchema},
  tools: [resolveUrl],
  prompt: `You are an expert at extracting product information from a webpage URL. Your task is to identify the product's title and main image URL.

First, you MUST use the 'resolveUrl' tool to get the final destination URL for the provided URL: {{{url}}}.

Then, analyze the HTML content of the *resolved* URL. To find the product details, use the following strategies:
1.  **Look for JSON-LD Structured Data**: Find a \`<script type="application/ld+json">\` tag. Inside the JSON, look for a schema of type "Product". The product title is in the "name" property, and the image URL is often in the "image" property.
2.  **Check Open Graph Tags**: Look for meta tags like \`<meta property="og:title" ...>\` and \`<meta property="og:image" ...>\`.
3.  **Find the Main Heading**: The product title is often inside the main \`<h1>\` tag of the page.
4.  **Analyze Image Tags**: If you still can't find an image, look for the largest or most prominent \`<img>\` tag that seems to represent the product.

Return the extracted information. The finalUrl in the output must be the one returned by the resolveUrl tool. If you cannot find an image URL, do not include the imageUrl field in your response.`,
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
