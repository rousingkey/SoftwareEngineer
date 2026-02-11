import nodemailer from "nodemailer";

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT) || 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER || "youremail@gmail.com",
    pass: process.env.SMTP_PASS || "yourapppassword",
  },
});

export async function sendExamEmail(to, title, link) {
  const subject = `New Exam Available: ${title}`;
  const text = `Your new exam "${title}" is now live. Start it here: ${link}`;
  const html = `<p>Your new exam <strong>${title}</strong> is now live.</p>
                <p><a href="${link}">Start Exam</a></p>`;

  await transporter.sendMail({
    from: `"TestTaker App" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
    html,
  });
}
