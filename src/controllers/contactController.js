const express = require("express");
const mongoose = require("mongoose");
const { requireAdmin } = require("../middlewares/requireAdmin");
const ContactMessage = require("../models/ContactMessage");

const router = express.Router();

// Admin endpoints require a signed-in Clerk user with
// publicMetadata.role === "admin" (see middlewares/requireAdmin.js).
// POST / stays public (validated + honeypot + rate limited below).

/* ------------------------------------------------------------------ */
/* Simple in-memory rate limit: max 5 submissions / 15 min / IP.       */
/* Resets on server restart; fine for a single-instance deployment.   */
/* ------------------------------------------------------------------ */
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const hits = new Map(); // ip -> [timestamps]

function rateLimit(req, res, next) {
  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    return res.status(429).json({
      success: false,
      message: "Too many messages. Please try again later or contact us on WhatsApp.",
    });
  }
  recent.push(now);
  hits.set(ip, recent);
  // Opportunistic cleanup so the map cannot grow unbounded.
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (!times.some((t) => now - t < RATE_LIMIT_WINDOW_MS)) hits.delete(key);
    }
  }
  next();
}

/* ------------------------------------------------------------------ */
/* Email notification (best-effort — NEVER fails the request).         */
/* Priority: Resend API (fetch, no new dependency) -> SMTP via         */
/* nodemailer ONLY if it is already installed -> save-only.            */
/* Env: RESEND_API_KEY + CONTACT_EMAIL (+ optional CONTACT_FROM_EMAIL) */
/*      or SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS + CONTACT_EMAIL.    */
/* ------------------------------------------------------------------ */
const escapeHtml = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

async function sendNotificationEmail(msg) {
  const to = process.env.CONTACT_EMAIL;
  if (!to) return false;

  const subject = `[Website Contact] ${msg.subject}`;
  const text = [
    `Name: ${msg.name}`,
    `Phone: ${msg.phone}`,
    `Email: ${msg.email}`,
    msg.service ? `Area of practice: ${msg.service}` : null,
    `Subject: ${msg.subject}`,
    "",
    msg.message,
  ]
    .filter((line) => line !== null)
    .join("\n");
  const html = `<h2>New contact message — advprince.com</h2>
<p><b>Name:</b> ${escapeHtml(msg.name)}<br>
<b>Phone:</b> ${escapeHtml(msg.phone)}<br>
<b>Email:</b> ${escapeHtml(msg.email)}<br>
${msg.service ? `<b>Area of practice:</b> ${escapeHtml(msg.service)}<br>` : ""}
<b>Subject:</b> ${escapeHtml(msg.subject)}</p>
<p style="white-space:pre-wrap">${escapeHtml(msg.message)}</p>`;

  // 1) Resend API via built-in fetch (Node 18+). No new dependency.
  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Adv Prince Website <onboarding@resend.dev>",
        to: [to],
        reply_to: msg.email,
        subject,
        text,
        html,
      }),
    });
    if (!res.ok) {
      throw new Error(`Resend API ${res.status}: ${await res.text().catch(() => "")}`);
    }
    return true;
  }

  // 2) SMTP — only if nodemailer happens to be installed already
  //    (it is NOT in the current backend package.json, and we add no deps).
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    let nodemailer;
    try {
      nodemailer = require("nodemailer");
    } catch {
      console.warn(
        "[contact] SMTP env set but nodemailer is not installed; skipping email (message still saved).",
      );
      return false;
    }
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: process.env.CONTACT_FROM_EMAIL || process.env.SMTP_USER,
      to,
      replyTo: msg.email,
      subject,
      text,
      html,
    });
    return true;
  }

  // 3) No email env configured -> save-only mode.
  return false;
}

/* ------------------------------------------------------------------ */
/* POST /api/contact — public, validated, honeypot + rate limited.     */
/* ------------------------------------------------------------------ */
router.post("/", rateLimit, async (req, res) => {
  try {
    const { name, phone, email, service, subject, message, website } = req.body || {};

    // Honeypot: real users never fill `website`. Pretend success, save nothing.
    if (website) {
      return res.status(201).json({ success: true, message: "Message sent successfully." });
    }

    const clean = {
      name: typeof name === "string" ? name.trim() : "",
      phone: typeof phone === "string" ? phone.trim() : "",
      email: typeof email === "string" ? email.trim().toLowerCase() : "",
      service: typeof service === "string" ? service.trim() : "",
      subject: typeof subject === "string" ? subject.trim() : "",
      message: typeof message === "string" ? message.trim() : "",
    };

    const errors = [];
    if (clean.name.length < 2 || clean.name.length > 100) errors.push("Please add your name.");
    if (!/^[+\d][\d\s-]{6,24}$/.test(clean.phone)) errors.push("Please add a valid phone number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email) || clean.email.length > 150)
      errors.push("Please add a valid email address.");
    if (clean.service.length > 80) errors.push("Service value is too long.");
    if (!clean.subject || clean.subject.length > 200) errors.push("Please add a subject.");
    if (clean.message.length < 10 || clean.message.length > 5000)
      errors.push("Please write a message of at least 10 characters.");

    if (errors.length) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const saved = await ContactMessage.create(clean);

    // Email is best-effort: failure must never fail the request.
    try {
      const sent = await sendNotificationEmail(saved);
      if (sent) {
        saved.emailNotified = true;
        await saved.save();
      }
    } catch (emailErr) {
      console.error("[contact] Notification email failed (message saved):", emailErr.message);
    }

    return res.status(201).json({
      success: true,
      message: "Message sent successfully. We will contact you soon.",
      id: saved._id,
    });
  } catch (err) {
    console.error("[contact] POST /api/contact failed:", err);
    return res.status(500).json({
      success: false,
      message: "Could not send your message. Please try WhatsApp or call us directly.",
    });
  }
});

/* ------------------------------------------------------------------ */
/* GET /api/contact — admin only.                                      */
/* ?unread=1 (status=new) | ?status=new|read|replied|archived          */
/* &page=1&limit=50. unread=1 wins if both are sent.                   */
/* ------------------------------------------------------------------ */
router.get("/", requireAdmin, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const filter = {};
    if (req.query.unread === "1" || req.query.unread === "true") {
      filter.status = "new";
    } else if (["new", "read", "replied", "archived"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    const [messages, total] = await Promise.all([
      ContactMessage.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ContactMessage.countDocuments(filter),
    ]);
    res.json({ success: true, total, page, limit, messages });
  } catch (err) {
    console.error("[contact] GET /api/contact failed:", err);
    res.status(500).json({ success: false, message: "Failed to load messages." });
  }
});

/* ------------------------------------------------------------------ */
/* GET /api/contact/unread-count — admin only (inbox badge).           */
/* Registered before the /:id routes. Returns both unreadCount and     */
/* count (same value) so either frontend naming works.                 */
/* ------------------------------------------------------------------ */
router.get("/unread-count", requireAdmin, async (req, res) => {
  try {
    const unreadCount = await ContactMessage.countDocuments({ status: "new" });
    res.json({ success: true, unreadCount, count: unreadCount });
  } catch (err) {
    console.error("[contact] GET unread-count failed:", err);
    res.status(500).json({ success: false, message: "Failed to load unread count." });
  }
});

/* ------------------------------------------------------------------ */
/* PATCH /api/contact/:id/read — admin only. Marks a "new" message     */
/* read; replied/archived messages keep their status.                  */
/* ------------------------------------------------------------------ */
router.patch("/:id/read", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }
    const message = await ContactMessage.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }
    if (message.status === "new") {
      message.status = "read";
      await message.save();
    }
    res.json({ success: true, message });
  } catch (err) {
    console.error("[contact] PATCH read failed:", err);
    res.status(500).json({ success: false, message: "Failed to mark as read." });
  }
});

/* ------------------------------------------------------------------ */
/* DELETE /api/contact/:id — admin only.                               */
/* ------------------------------------------------------------------ */
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }
    const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }
    res.json({ success: true, message: "Message deleted.", id: req.params.id });
  } catch (err) {
    console.error("[contact] DELETE failed:", err);
    res.status(500).json({ success: false, message: "Failed to delete message." });
  }
});

/* ------------------------------------------------------------------ */
/* PATCH /api/contact/:id/status — admin only.                         */
/* ------------------------------------------------------------------ */
router.patch("/:id/status", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!["new", "read", "replied", "archived"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status." });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }
    const updated = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true },
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }
    res.json({ success: true, message: updated });
  } catch (err) {
    console.error("[contact] PATCH status failed:", err);
    res.status(500).json({ success: false, message: "Failed to update status." });
  }
});

module.exports = router;
