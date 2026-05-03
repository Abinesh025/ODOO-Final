const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendEmail = async ({ to, subject, html }) => {
  const mailOptions = {
    from: `"Odoo Appointment System" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  };

  await transporter.sendMail(mailOptions);
};

const sendOtpEmail = async (email, otp, purpose) => {
  const purposeText = purpose === 'signup' ? 'verify your account' : 'reset your password';
  await sendEmail({
    to: email,
    subject: `Your OTP - Odoo Appointment System`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; background-color: #f3f4f6; padding: 20px;">
        <div style="background: #ffffff; padding: 30px; border-radius: 10px; text-align: center; border: 1px solid #e5e7eb;">
          <h2 style="color: #714B67; margin-bottom: 10px;">Odoo Appointment System</h2>
          <p style="color: #8b95a1;">Use the OTP below to ${purposeText}</p>
          <div style="background: #f8fafc; border-radius: 8px; border: 1px solid #e5e7eb; padding: 20px; margin: 20px 0;">
            <h1 style="color: #111827; font-size: 36px; letter-spacing: 8px; margin: 0;">${otp}</h1>
          </div>
          <p style="color: #8b95a1; font-size: 14px;">This OTP expires in <strong style="color: #714B67;">10 minutes</strong></p>
          <p style="color: #8b95a1; font-size: 12px; margin-top: 20px;">If you didn't request this, please ignore this email.</p>
        </div>
      </div>
    `,
  });
};

module.exports = { sendEmail, sendOtpEmail };
