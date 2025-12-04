require('dotenv').config();

module.exports = {
  JWT_SECRET: process.env.JWT_SECRET || 'yourfallbackjwtsecret',
  OTP_SERVICE_API_KEY: process.env.OTP_SERVICE_API_KEY || 'your_otp_api_key',
  OTP_MESSAGE_SENDER_ID: process.env.OTP_MESSAGE_SENDER_ID || 'ABHIJEET',
  OTP_EXPIRY_MINUTES: parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10), 
};
