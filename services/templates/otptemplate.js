const otpEmailTemplate = (name, otp) => `
  <!DOCTYPE html>
  <html>
  <body style="font-family: Arial, sans-serif; background: #f9f9f9; padding: 20px;">
    <div style="max-width: 600px; background: white; margin: auto; padding: 30px; border-radius: 10px; box-shadow: 0 0 10px rgba(0,0,0,0.1);">
      <h2 style="color: #4CAF50;">Verify Your Email</h2>
      <p>Hi <strong>${name}</strong>,</p>
      <p>Thanks for registering. Use the OTP below to verify your email:</p>
      <div style="text-align: center; margin: 20px 0;">
        <span style="font-size: 28px; padding: 15px 30px; background: #eee; border-radius: 8px;">${otp}</span>
      </div>
      <p>This OTP is valid for 10 minutes.</p>
      <p>Regards,<br/>Matrimony Team</p>
    </div>
  </body>
  </html>
`;
module.exports = otpEmailTemplate;
