import Message from '../models/Message.js';
import Stats   from '../models/Stats.js';
import { asyncHandler }    from '../middleware/errorHandler.js';
import { sendContactEmail } from '../utils/email.js';
import { recordAudit } from '../utils/audit.js';

// POST /api/contact
export const submitContact = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;

  // Always save to MongoDB first — guaranteed regardless of email status
  const doc = await Message.create({
    name,
    email,
    subject: subject || 'No subject',
    message,
    ip: req.ip || req.connection?.remoteAddress || '',
  });

  await Stats.increment('contactForms', 1).catch(() => {});

  // Try to send email — non-blocking, captures result for response
  const emailResult = await sendContactEmail({
    name,
    email,
    subject: subject || 'No subject',
    message,
  });

  // Always 201 — message is saved. Tell user if email also went.
  res.status(201).json({
    success: true,
    message: emailResult.sent
      ? "Thank you! Your message has been received and I've been notified. I'll get back to you soon."
      : "Thank you! Your message has been saved. I'll get back to you soon.",
    emailSent: emailResult.sent,
    data: { id: doc._id },
  });
});

/* ===== ADMIN ===== */

export const getMessages = asyncHandler(async (req, res) => {
  const messages = await Message.find().sort({ createdAt: -1 });
  res.json({ success: true, count: messages.length, data: messages });
});

export const markMessageRead = asyncHandler(async (req, res) => {
  const nextRead = req.body.read ?? true;
  const msg = await Message.findByIdAndUpdate(
    req.params.id,
    { read: nextRead },
    { new: true }
  );
  if (!msg) return res.status(404).json({ success: false, error: 'Message not found.' });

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

export const deleteMessage = asyncHandler(async (req, res) => {
  const msg = await Message.findByIdAndDelete(req.params.id);
  if (!msg) return res.status(404).json({ success: false, error: 'Message not found.' });

  await recordAudit({
    admin:    req.admin,
    category: 'message',
    action:   'MESSAGE_DELETE',
    entity:   'Message',
    entityId: msg._id,
    summary:  `Deleted message from "${msg.name}"`,
  });

  res.json({ success: true, message: 'Message deleted.' });
});
