import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailerService {
  private transporter: nodemailer.Transporter;
  private fromEmail: string;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('EMAIL_HOST'),
      port: this.configService.get<number>('EMAIL_PORT'),
      secure: true,
      auth: {
        user: this.configService.get('EMAIL_USERNAME'),
        pass: this.configService.get('EMAIL_PASSWORD'),
      },
      dkim: {
        domainName: this.configService.get('EMAIL_DOMAIN') || '',
        keySelector: this.configService.get('EMAIL_KEY_SELECTOR') || '',
        privateKey: this.configService.get('EMAIL_PRIVATE_KEY') || '',
      },
    });

    this.fromEmail =
      this.configService.get('EMAIL_USERNAME') || 'no-reply@example.com';
  }

  async sendActivationEmail(to: string, token: string): Promise<void> {
    const subject = 'Activate your account';
    const activationLink = `${this.configService.get(
      'CLIENT_URL',
    )}/auth/activate?token=${token}`;
    const html = this.templates.activation(activationLink, this.fromEmail);
    await this.sendEmail(to, subject, html);
  }

  async sendResetPasswordEmail(to: string, token: string): Promise<void> {
    const subject = 'Reset your password';
    const resetLink = `${this.configService.get(
      'CLIENT_URL',
    )}/auth/reset-password?token=${token}`;
    const html = this.templates.resetPassword(resetLink, this.fromEmail);
    await this.sendEmail(to, subject, html);
  }

  private async sendEmail(
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    await this.transporter.sendMail({
      from: this.fromEmail,
      to,
      subject,
      html,
    });
  }

  private templates = {
    activation: (activationLink: string, from: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Activate Account</title>
  <style>
    body, p { margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; background-color: #f5f5f5; line-height: 1.6; }
    .container {
      max-width: 600px; margin: 20px auto; background-color: #fff;
      padding: 20px; border: 1px solid #ddd; border-radius: 4px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    h1 { font-size: 24px; color: #18499a; margin-bottom: 20px; }
    p { font-size: 16px; color: #333; margin-bottom: 20px; }
    .btn {
      display: inline-block; padding: 12px 24px; background-color: #18499a;
      color: #fff !important; text-decoration: none; border-radius: 4px;
      font-size: 16px; font-weight: bold; margin-top: 20px;
    }
    .footer { margin-top: 40px; font-size: 12px; color: #888; text-align: center; }
    .footer a { color: #18499a; text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Activate Your Enovis Account</h1>
    <p>Hello,</p>
    <p>Thank you for choosing Enovis! You’re receiving this email because you recently signed up for an account.</p>
    <p>Please click the button below to activate your account and get started:</p>
    <p><a href="${activationLink}" class="btn">Activate My Account</a></p>
    <p>If you didn’t sign up for an Enovis account, you can safely ignore this email.</p>
    <p>Best regards,<br>The Enovis Team</p>
    <div class="footer">
      <p>Need help? Contact us at <a href="mailto:${from}">${from}</a></p>
    </div>
  </div>
</body>
</html>
    `,
    resetPassword: (resetLink: string, from: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset Password</title>
  <style>
    body, p { margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; background-color: #f5f5f5; line-height: 1.6; }
    .container {
      max-width: 600px; margin: 20px auto; background-color: #fff;
      padding: 20px; border: 1px solid #ddd; border-radius: 4px;
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    h1 { font-size: 24px; color: #18499a; margin-bottom: 20px; }
    p { font-size: 16px; color: #333; margin-bottom: 20px; }
    .btn {
      display: inline-block; padding: 12px 24px; background-color: #18499a;
      color: #fff !important; text-decoration: none; border-radius: 4px;
      font-size: 16px; font-weight: bold; margin-top: 20px;
    }
    .footer { margin-top: 40px; font-size: 12px; color: #888; text-align: center; }
    .footer a { color: #18499a; text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Reset Your Enovis Password</h1>
    <p>Hello,</p>
    <p>We received a request to reset the password for your Enovis account. If you made this request, click the button below to reset your password:</p>
    <p><a href="${resetLink}" class="btn">Reset Password</a></p>
    <p>If you didn’t request this password reset, please ignore this email. Your account remains secure.</p>
    <p>Best regards,<br>The Enovis Team</p>
    <div class="footer">
      <p>Need help? Contact us at <a href="mailto:${from}">${from}</a></p>
    </div>
  </div>
</body>
</html>
    `,
  };
}
