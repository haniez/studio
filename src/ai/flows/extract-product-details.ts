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
import {
  ExtractProductDetailsInputSchema,
  ExtractProductDetailsOutputSchema,
  type ExtractProductDetailsInput,
  type ExtractProductDetailsOutput,
} from '@/lib/types';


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
  prompt: `You are an expert at extracting product information from a webpage URL. Your task is to identify the product's title.

First, you MUST use the 'resolveUrl' tool to get the final destination URL for the provided URL: {{{url}}}.

Then, analyze the HTML content of the *resolved* URL. To find the product details, use the following strategies:
1.  **Look for JSON-LD Structured Data**: Find a \`<script type="application/ld+json">\` tag. Inside the JSON, look for a schema of type "Product". The product title is in the "name" property.
2.  **Check Open Graph Tags**: Look for meta tags like \`<meta property="og:title" ...>\`.
3.  **Find the Main Heading**: The product title is often inside the main \`<h1>\` tag of the page.

Return the extracted information. The finalUrl in the output must be the one returned by the resolveUrl tool. If you cannot extract a title, return a title of "Could not extract product details".`,
});

const extractProductDetailsFlow = ai.defineFlow(
  {
    name: 'extractProductDetailsFlow',
    inputSchema: ExtractProductDetailsInputSchema,
    outputSchema: ExtractProductDetailsOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await prompt(input);
      if (!output) {
        // This is a fallback, but the catch block is more likely to handle schema failures.
        return {
          productTitle: 'Could not extract product details.',
          finalUrl: input.url,
        };
      }
      return output;
    } catch (error) {
      console.error('Error in extractProductDetailsFlow:', error);
      // If the prompt call fails validation (e.g., returns null), catch it here.
      return {
        productTitle: 'Could not extract product details due to an error.',
        finalUrl: input.url,
      };
    }
  }
);
