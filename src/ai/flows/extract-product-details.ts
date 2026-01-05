'use server';

/**
 * @fileOverview A flow that extracts product details from a URL using server-side parsing.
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
import axios from 'axios';
import * as cheerio from 'cheerio';

export async function extractProductDetails(
  input: ExtractProductDetailsInput
): Promise<ExtractProductDetailsOutput> {
  return extractProductDetailsFlow(input);
}


const extractProductDetailsFlow = ai.defineFlow(
  {
    name: 'extractProductDetailsFlow',
    inputSchema: ExtractProductDetailsInputSchema,
    outputSchema: ExtractProductDetailsOutputSchema,
  },
  async ({ url }) => {
    try {
      if (!url) {
        throw new Error("Missing URL");
      }

      // 1. Follow redirect and fetch HTML using axios
      const response = await axios.get(url, {
        maxRedirects: 5,
        headers: {
          // Use a common user-agent to avoid being blocked
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        },
      });

      const finalUrl = response.request.res.responseUrl;
      const html = response.data;

      // 2. Load HTML into cheerio
      const $ = cheerio.load(html);

      // 3. Extract data (prioritizing Open Graph tags)
      const productTitle =
        $('meta[property="og:title"]').attr('content')?.trim() ||
        $('title').text()?.trim();
        
      const imageUrl =
        $('meta[property="og:image"]').attr('content')?.trim() || null;

      if (!productTitle) {
         return {
          productTitle: 'Could not extract product title',
          finalUrl: finalUrl,
          imageUrl: null,
        };
      }

      return {
        productTitle,
        finalUrl,
        imageUrl,
      };

    } catch (error: any) {
      console.error('Error in extractProductDetailsFlow:', error.message);
      // Return a structured error response that matches the schema
      return {
        productTitle: 'Could not extract product details due to an error.',
        finalUrl: url,
        imageUrl: null,
      };
    }
  }
);
