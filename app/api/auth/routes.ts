import { NextResponse } from 'next/server';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

// ✨ စမ်းသပ်ဖို့အတွက် ပုံမှန် Database အစား ခေတ္တသုံးမည့် Mock User Table
// (တကယ့် Database သုံးတဲ့အခါ Prisma သို့မဟုတ် Mongoose နဲ့ ချိတ်ပြီး အစားထိုးနိုင်ပါတယ်)
const mockUsersDatabase = [
  { email: 'user@example.com', password: 'OldPassword123', resetToken: '', tokenExpiry: 0 }
];

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    // ၁။ Database ထဲမှာ ရိုက်လိုက်တဲ့ Email ရှိမရှိ စစ်ဆေးခြင်း
    const user = mockUsersDatabase.find(u => u.email === email.toLowerCase());
    
    if (!user) {
      return NextResponse.json(
        { message: 'This email address is not registered in our system.' },
        { status: 44 }
      );
    }

    // ၂။ ခန့်မှန်းလို့မရတဲ့ လျှို့ဝှက် Reset Token (Secure Token) တစ်ခု ထုတ်ယူခြင်း
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiry = Date.now() + 3600000; // ၁ နာရီအတွင်းပဲ သက်တမ်းရှိမယ်

    // Database ထဲမှာ Token သွားသိမ်းမယ်
    user.resetToken = resetToken;
    user.tokenExpiry = tokenExpiry;

    // ၃။ Customer ဆီကို ပို့မည့် လင့်ခ် (Reset Link) ကို တည်ဆောက်ခြင်း
    const resetUrl = `http://localhost:3000/customer/reset-password?token=${resetToken}`;

    // ၄။ Nodemailer ဖြင့် တကယ့် Email ပို့ရန် Setup ပြုလုပ်ခြင်း
    // (မှတ်ချက် - လက်တွေ့သုံးရင် မင်းရဲ့ တကယ့် Gmail App Password ကို .env ထဲထည့်သုံးရပါမယ်)
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'your-beautyglow-email@gmail.com', 
        pass: 'your-gmail-app-password' 
      }
    });

    // Email စာသား ပုံစံသွင်းခြင်း
    const mailOptions = {
      from: '"Beauty Glow Support" <support@beautyglow.com>',
      to: email,
      subject: '🔑 Reset Your Beauty Glow Password',
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #333;">
          <h2>Hello,</h2>
          <p>We received a request to reset your password. Click the link below to set a new password:</p>
          <a href="${resetUrl}" style="background-color: #ff758f; color: white; padding: 12px 20px; text-decoration: none; border-radius: 8px; display: inline-block; margin: 15px 0;">Reset Password</a>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this, you can safely ignore this email.</p>
        </div>
      `
    };

    // စမ်းသပ်ဆဲကာလ ဖြစ်သောကြောင့် Console မှာ လင့်ခ်ကို အရင်ထုတ်ပြထားပေးမယ်
    console.log("👉 Real-world Generated Reset Link:", resetUrl);

    // အောင်မြင်ကြောင်း Frontend ဆီ Response ပြန်ပေးခြင်း
    return NextResponse.json({ message: 'Success! Link generated successfully.' }, { status: 200 });

  } catch (error) {
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}