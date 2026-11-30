import type { APIRoute } from 'astro';
import { href } from '../data/paths';
import { plugins } from '../data/plugins';

// Every page worth finding; submit this address in Google Search Console.
export const GET: APIRoute = ({ site }) => {
  const urls = ['', 'start/', ...plugins.map((p) => `plugins/${p.name}/`)].map((path) => `  <url><loc>${new URL(href(path), site).href}</loc></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
