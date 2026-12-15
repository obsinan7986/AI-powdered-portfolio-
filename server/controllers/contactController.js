import Message from '../models/Message.js';
import Stats   from '../models/Stats.js';
import SiteSettings from '../models/SiteSettings.js';
import { asyncHandler }    from '../middleware/errorHandler.js';
import { sendContactEmail } from '../utils/email.js';
import { recordAudit } from '../utils/audit.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeStatus(msg) {
  if (msg.status) return msg.status;
  if (!msg.read) return 'new';
  if (msg.replied) return 'replied';
  return 'read';
}

function isLikelySpam({ name, message, honeypot }) {
  if (honeypot && String(honeypot).trim().length > 0) return true;
  if (/<\s*script\b/i.test(message) || /<\s*script\b/i.test(name)) return true;
  const urlMatches = message.match(/https?:\/\//gi) || [];
  if (urlMatches.length > 5) return true;
  return false;
}

// POST /api/contact  (public)
export const submitContact = asyncHandler(async (req, res) => {
  const name    = String(req.body.name || '').replace(/[\r\n]+/g, ' ').trim();
  const email   = String(req.body.email || '').toLowerCase().trim();
  const subject = String(req.body.subject || '').replace(/[\r\n]+/g, ' ').trim() || 'No subject';
  const message = String(req.body.message || '').trim();
  const honeypot = req.body.website;

  if (isLikelySpam({ name, message, honeypot })) {
    return res.status(400).json({
      success: false,
      error: 'Your submission could not be accepted. Please remove suspicious links or scripts and try again.',
    });
  }

  // Prevent duplicate identical submissions within 5 minutes
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const duplicate = await Message.findOne({
    email,
    message,
    createdAt: { $gte: fiveMinutesAgo },
  }).select('_id').lean();

  if (duplicate) {
    return res.status(429).json({
      success: false,
      error: 'You already sent this message recently. Please wait a few minutes before sending again.',
    });
  }

  const doc = await Message.create({
    name,
    email,
    subject,
    message,
    status: 'new',
    read: false,
    replied: false,
    ip: req.ip || req.connection?.remoteAddress || '',
  });

  await Stats.increment('contactForms', 1).catch(() => {});

  const settings = await SiteSettings.getGlobal().catch(() => ({ emailNotificationsEnabled: true }));
  const emailResult = settings.emailNotificationsEnabled !== false
    ? await sendContactEmail({ name, email, subject, message })
    : { sent: false };

  res.status(201).json({
    success: true,
    message: emailResult.sent
      ? "Thank you! Your message has been received and I've been notified. I'll get back to you soon."
      : "Thank you! Your message has been saved. I'll get back to you soon.",
    data: { id: doc._id },
  });
});

/* ===== ADMIN ===== */

// GET /api/admin/messages
export const getMessages = asyncHandler(async (req, res) => {
  const { status, search } = req.query;

  const all = await Message.find().sort({ createdAt: -1 }).lean();
  const normalized = all.map((m) => ({
    ...m,
    status: normalizeStatus(m),
  }));

  const statusCounts = {
    all:      normalized.length,
    new:      normalized.filter((m) => m.status === 'new').length,
    read:     normalized.filter((m) => m.status === 'read').length,
    replied:  normalized.filter((m) => m.status === 'replied').length,
    archived: normalized.filter((m) => m.status === 'archived').length,
  };

  let filtered = normalized;
  if (status && status !== 'all') {
    filtered = filtered.filter((m) => m.status === status);
  }
  if (search && String(search).trim()) {
    const rx = new RegExp(escapeRegex(String(search).trim()), 'i');
    filtered = filtered.filter(
      (m) => rx.test(m.name) || rx.test(m.email) || rx.test(m.subject) || rx.test(m.message)
    );
  }

  res.json({
    success: true,
    count: filtered.length,
    statusCounts,
    data: filtered,
  });
});

// PATCH /api/admin/messages/:id/mark-read
export const markMessageRead = asyncHandler(async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg) return res.status(404).json({ success: false, error: 'Message not found.' });

  const nextRead = req.body.read ?? true;
  msg.read = Boolean(nextRead);
  if (nextRead && msg.status === 'new') {
    msg.status = 'read';
  } else if (!nextRead) {
    msg.status = 'new';
    msg.replied = false;
  }
  await msg.save();

  await recordAudit({
    admin:    req.admin,
    category: 'message',
    action:   nextRead ? 'MESSAGE_MARK_READ' : 'MESSAGE_MARK_UNREAD',
    entity:   'Message',
    entityId: msg._id,
    summary:  `Marked message from "${msg.name}" as ${nextRead ? 'read' : 'unread'}`,
  });

  res.json({ success: true, data: msg });
});

// PATCH /api/admin/messages/:id/status
export const updateMessageStatus = asyncHandler(async (req, res) => {
  const msg = await Message.findById(req.params.id);
  if (!msg) return res.status(404).json({ success: false, error: 'Message not found.' });

  const { status, adminNotes } = req.body;

  if (status) {
    msg.status = status;
    if (status === 'new') {
      msg.read = false;
      msg.replied = false;
      msg.repliedAt = null;
      msg.archivedAt = null;
    } else if (status === 'read') {
      msg.read = true;
      msg.archivedAt = null;
    } else if (status === 'replied') {
      msg.read = true;
      msg.replied = true;
      msg.repliedAt = msg.repliedAt || new Date();
      msg.archivedAt = null;
    } else if (status === 'archived') {
      msg.read = true;
      msg.archivedAt = new Date();
    }
  }

  if (adminNotes !== undefined) {
    msg.adminNotes = String(adminNotes).trim().slice(0, 1000);
  }

  await msg.save();

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'message',
    action:   'MESSAGE_STATUS_UPDATE',
    entity:   'Message',
    entityId: msg._id,
    summary:  `Set message from "${msg.name}" status to ${msg.status}`,
  });

  res.json({ success: true, data: msg });
});

// DELETE /api/admin/messages/:id
export const deleteMessage = asyncHandler(async (req, res) => {
  const msg = await Message.findByIdAndDelete(req.params.id);
  if (!msg) return res.status(404).json({ success: false, error: 'Message not found.' });

  await recordAudit({
    req,
    admin:    req.admin,
    category: 'message',
    action:   'MESSAGE_DELETE',
    entity:   'Message',
    entityId: msg._id,
    summary:  `Deleted message from "${msg.name}"`,
  });

  res.json({ success: true, message: 'Message deleted.' });
});
