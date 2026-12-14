const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog');
const News = require('../models/News');
const { publishedFilter } = require('../utils/contentHelpers');

// Static pages change rarely. Update this date by hand when a static page's
// content actually changes — do NOT use "today": a lastmod that moves every
// day is a false signal and Google learns to ignore it.
const STATIC_LASTMOD = '2026-12-14';

function xmlEscape(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

router.get('/www-advprince-com-sitemap.xml', async (req, res) => {
    try {
        const domain = 'https://www.advprince.com';

        const staticPages = [
            { url: '', priority: '1.0' },          // Home
            { url: 'about', priority: '0.9' },     // About
            { url: 'services', priority: '0.9' },  // Services
            { url: 'blogs', priority: '0.9' },     // Blogs Main
            { url: 'news', priority: '0.9' },      // News Main
            { url: 'contact', priority: '0.9' }    // Contact
        ];

        // Published only: drafts never appear in the sitemap.
        const [blogs, newsItems] = await Promise.all([
            Blog.find(publishedFilter(), 'slug updatedAt').sort({ updatedAt: -1 }).lean(),
            News.find(publishedFilter(), 'slug updatedAt').sort({ updatedAt: -1 }).lean(),
        ]);

        let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

        staticPages.forEach(page => {
            const fullUrl = page.url ? `${domain}/${page.url}` : `${domain}/`;
            sitemap += `
            <url>
                <loc>${xmlEscape(fullUrl)}</loc>
                <lastmod>${STATIC_LASTMOD}</lastmod>
                <priority>${page.priority}</priority>
            </url>`;
        });

        const addDynamic = (items, folder) => {
            items.forEach(item => {
                const slug = item.slug ? item.slug : item._id;
                const itemDate = new Date(item.updatedAt).toISOString().split('T')[0];
                sitemap += `
            <url>
                <loc>${xmlEscape(`${domain}/${folder}/${encodeURI(String(slug))}`)}</loc>
                <lastmod>${itemDate}</lastmod>
                <priority>0.8</priority>
            </url>`;
            });
        };

        addDynamic(blogs, 'blogs');
        addDynamic(newsItems, 'news');

        sitemap += `</urlset>`;

        res.header('Content-Type', 'application/xml');
        res.header('Cache-Control', 'public, max-age=3600');
        res.status(200).send(sitemap);

    } catch (error) {
        console.error("Sitemap Generation Error:", error);
        res.status(500).send("Error generating sitemap");
    }
});

module.exports = router;
