const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog'); // আপনার ব্লগ মডেলের সঠিক পাথ দিন

router.get('/sitemap.xml', async (req, res) => {
    try {
        // ১. ডাটাবেস থেকে সব ব্লগ নিয়ে আসা (শুধু slug, id এবং updatedAt দরকার)
        const blogs = await Blog.find({}, 'slug _id updatedAt').sort({ updatedAt: -1 });

        const baseUrl = 'https://www.advprince.com';

        // ২. XML এর শুরু (Header)
        let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
            
            <url>
                <loc>${baseUrl}/</loc>
                <changefreq>daily</changefreq>
                <priority>1.0</priority>
            </url>
            <url>
                <loc>${baseUrl}/about</loc>
                <changefreq>monthly</changefreq>
                <priority>0.8</priority>
            </url>
             <url>
                <loc>${baseUrl}/blogs</loc>
                <changefreq>daily</changefreq>
                <priority>0.9</priority>
            </url>
             <url>
                <loc>${baseUrl}/contact</loc>
                <changefreq>monthly</changefreq>
                <priority>0.7</priority>
            </url>
        `;

        // ৩. DYNAMIC BLOG PAGES (লুপ চালিয়ে সব ব্লগ যোগ করা)
        blogs.forEach(blog => {
            // যদি slug থাকে তবে slug, না থাকলে id ব্যবহার করবে
            const link = blog.slug ? blog.slug : blog._id;
            
            sitemap += `
            <url>
                <loc>${baseUrl}/blogs/${link}</loc>
                <lastmod>${new Date(blog.updatedAt).toISOString()}</lastmod>
                <changefreq>weekly</changefreq>
                <priority>0.8</priority>
            </url>`;
        });

        // ৪. XML শেষ করা (Footer)
        sitemap += `</urlset>`;

        // ৫. রেসপন্স পাঠানো (Browser বা Google বুঝবে এটা XML ফাইল)
        res.header('Content-Type', 'application/xml');
        res.send(sitemap);

    } catch (error) {
        console.error("Sitemap Error:", error);
        res.status(500).end();
    }
});

module.exports = router;