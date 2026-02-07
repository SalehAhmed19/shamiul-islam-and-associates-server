const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog'); // মডেল পাথ ঠিক আছে তো?

// আপনার দেওয়া নাম অনুযায়ী রাউট
router.get('/www-advprince-com-sitemap.xml', async (req, res) => {
    try {
        const domain = 'https://www.advprince.com';
        
        // ১. আজকের তারিখ (স্ট্যাটিক পেজগুলোর lastmod এর জন্য)
        const today = new Date().toISOString().split('T')[0];

        // ২. আপনার দেওয়া স্ট্যাটিক পেজগুলোর লিস্ট
        const staticPages = [
            { url: '', priority: '1.0' },          // Home
            { url: 'about', priority: '0.9' },     // About
            { url: 'services', priority: '0.9' },  // Services
            { url: 'blogs', priority: '0.9' },     // Blogs Main
            { url: 'contact', priority: '0.9' }    // Contact
        ];

        // ৩. ডাটাবেস থেকে সব ব্লগ নিয়ে আসা (নতুন গুলো আগে)
        const blogs = await Blog.find({}, 'slug updatedAt').sort({ updatedAt: -1 });

        // ৪. XML শুরু
        let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

        // ৫. লুপ চালিয়ে স্ট্যাটিক পেজ যোগ করা
        staticPages.forEach(page => {
            // যদি url ফাঁকা থাকে তবে স্লাশ হবে না, অন্যথায় স্লাশ হবে
            const fullUrl = page.url ? `${domain}/${page.url}` : `${domain}/`;
            
            sitemap += `
            <url>
                <loc>${fullUrl}</loc>
                <lastmod>${today}</lastmod>
                <priority>${page.priority}</priority>
            </url>`;
        });

        // ৬. লুপ চালিয়ে ডায়নামিক ব্লগ পেজ যোগ করা
        blogs.forEach(blog => {
            const slug = blog.slug ? blog.slug : blog._id;
            // ব্লগের আপডেটেড ডেট ফরম্যাট করা (YYYY-MM-DD)
            const blogDate = new Date(blog.updatedAt).toISOString().split('T')[0];

            sitemap += `
            <url>
                <loc>${domain}/blogs/${slug}</loc>
                <lastmod>${blogDate}</lastmod>
                <priority>0.8</priority>
            </url>`;
        });

        // ৭. XML শেষ
        sitemap += `</urlset>`;

        // ৮. রেসপন্স পাঠানো
        res.header('Content-Type', 'application/xml');
        res.status(200).send(sitemap);

    } catch (error) {
        console.error("Sitemap Generation Error:", error);
        res.status(500).send("Error generating sitemap");
    }
});

module.exports = router;