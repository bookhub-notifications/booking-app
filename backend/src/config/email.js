import nodemailer from "nodemailer";

export const transporter =
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

export async function sendMail({
  to,
  subject,
  html,
}) {
  try {
    console.log("Avvio invio email");
    const info =
      await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        html,
      });

    console.log("Email inviata correttamente");

    return info;
  } catch (error) {
    console.error("Errore durante l'invio email");

    throw error;
  }
}