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

const getPageContent = ai.defineTool(
  {
    name: 'getPageContent',
    description: 'Fetches the HTML content of a given URL.',
    inputSchema: z.object({url: z.string().url()}),
    outputSchema: z.object({content: z.string()}),
  },
  async ({url}) => {
    try {
      const response = await fetch(url);
      if (!response.ok) {
        return {content: `Error: Could not fetch content. Status: ${response.status}`};
      }
      const content = await response.text();
      // Basic santization to remove some script/style tags to reduce token count
      const sanitizedContent = content
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
        .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, '');
      return {content: sanitizedContent};
    } catch (error: any) {
      console.error('Error fetching page content:', error);
      return {content: `Error: ${error.message}`};
    }
  }
);

const prompt = ai.definePrompt({
  name: 'extractProductDetailsPrompt',
  input: {schema: ExtractProductDetailsInputSchema},
  output: {schema: ExtractProductDetailsOutputSchema},
  tools: [resolveUrl, getPageContent],
  prompt: `You are an expert at extracting a product title from a webpage URL.

Follow these steps precisely:
1. Use the 'resolveUrl' tool to get the final URL for the user's input: {{{url}}}.
2. Take the 'finalUrl' from step 1 and use the 'getPageContent' tool to fetch the page's HTML.
3. Analyze the returned HTML content to find the product title. The most reliable sources are the page's \`<h1>\` tag or the \`<title>\` tag.
4. Return the extracted product title and the final URL.
5. If you cannot find a title after analyzing the content, you MUST return "Could not extract product title" for the productTitle field. Do not leave it blank.`,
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
        return {
          productTitle: 'Could not extract product details.',
          finalUrl: input.url,
        };
      }
      return output;
    } catch (error) {
      console.error('Error in extractProductDetailsFlow:', error);
      return {
        productTitle: 'Could not extract product details due to an error.',
        finalUrl: input.url,
      };
    }
  }
);
