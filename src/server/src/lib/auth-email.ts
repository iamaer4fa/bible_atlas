import nodemailer from 'nodemailer';

let transporter: ReturnType<typeof nodemailer.createTransport> | undefined;

export function isAuthenticationEmailConfigured() {
  const port = Number(process.env.SMTP_PORT || 587);
  const hasUser = Boolean(process.env.SMTP_USER);
  const hasPassword = Boolean(process.env.SMTP_PASS);
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_FROM &&
    Number.isInteger(port) &&
    port > 0 &&
    port <= 65535 &&
    hasUser === hasPassword,
  );
}

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const from = process.env.SMTP_FROM;
  const port = Number(process.env.SMTP_PORT || 587);

  if (!isAuthenticationEmailConfigured() || !host || !from) {
    throw new Error('Authentication email delivery is not configured');
  }

  if (!transporter) {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      ...(user && pass ? { auth: { user, pass } } : {}),
    });
  }

  return { transporter, from };
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export async function sendAuthenticationEmail({
  to,
  subject,
  purpose,
  url,
}: {
  to: string;
  subject: string;
  purpose: string;
  url: string;
}) {
  const { transporter: mailTransport, from } = getTransporter();
  const safeUrl = escapeHtml(url);

  await mailTransport.sendMail({
    from,
    to,
    subject,
    text: `${purpose}\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>${purpose}</p><p><a href="${safeUrl}">Continue to Bible Atlas</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}

export async function queueAuthenticationEmail(message: Parameters<typeof sendAuthenticationEmail>[0]) {
  void sendAuthenticationEmail(message).catch(() => {
    console.error(`Authentication email delivery failed: ${message.subject}`);
  });
}
