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

      // 1. Request with social preview user-agent to get OG tags reliably
      const response = await axios.get(url, {
        maxRedirects: 5,
        timeout: 8000, // 8-second timeout
        headers: {
          // This user-agent mimics social media crawlers (like Facebook's)
          // and often encourages sites to return clean OG meta tags.
          'User-Agent': 'facebookexternalhit/1.1',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'DNT': '1', // Do Not Track
          'Upgrade-Insecure-Requests': '1'
        },
      });

      const finalUrl = response.request.res.responseUrl;
      const html = response.data;

      // 2. Load HTML into cheerio
      const $ = cheerio.load(html);

      // 3. Extract data from Open Graph (OG) meta tags
      const productTitle =
        $('meta[property="og:title"]').attr('content')?.trim() || null;
        
      const imageUrl =
        $('meta[property="og:image"]').attr('content')?.trim() || null;

      // If we can't get a title, it's a failure
      if (!productTitle) {
         return {
          productTitle: 'Could not extract product title',
          finalUrl: finalUrl || url,
          imageUrl: null,
        };
      }

      // 4. Return the structured data
      return {
        productTitle,
        finalUrl,
        imageUrl,
      };

    } catch (error: any) {
      console.error(`Error in extractProductDetailsFlow fetching '${url}':`, error.message);
      
      if (error.code === 'ENOTFOUND') {
        return {
          productTitle: 'Could not reach the server at the provided URL.',
          finalUrl: url,
          imageUrl: null,
        };
      }
      
      // Return a structured error response that matches the schema
      return {
        productTitle: 'Could not extract product details. The URL may be invalid or the server is not responding.',
        finalUrl: url,
        imageUrl: null,
      };
    }
  }
);
