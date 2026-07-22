import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { config } from '../../config/app.config';
import { renderTemplate } from '../../common/templates';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private readonly from: string;

  constructor() {
    this.from = config.smtp.from;

    if (config.smtp.host && config.smtp.user) {
      this.transporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.port === 465,
        auth: {
          user: config.smtp.user,
          pass: config.smtp.pass,
        },
        pool: true,
        maxConnections: 5,
        rateDelta: 1000,
        rateLimit: 10,
      });

      this.transporter.verify().then(() => {
        this.logger.log('SMTP connection verified');
      }).catch((err: Error) => {
        this.logger.error('SMTP connection failed', err.message);
      });
    } else {
      this.logger.warn('SMTP not configured — emails will be logged to console in development');
    }
  }

  private async sendMail(
    to: string,
    subject: string,
    templateName: string,
    variables: Record<string, any>,
  ): Promise<void> {
    let html: string;
    try {
      html = renderTemplate(templateName, variables);
    } catch (err) {
      this.logger.error(`Failed to render template "${templateName}"`, (err as Error).message);
      throw err;
    }

    if (!this.transporter) {
      this.logger.log(`[EMAIL FALLBACK] To: ${to} | Subject: "${subject}" | Template: ${templateName}`);
      this.logger.debug(`HTML body length: ${html.length} characters`);
      return;
    }

    try {
      await this.transporter.sendMail({
        from: `"TypingMaster AI" <${this.from}>`,
        to,
        subject,
        html,
      });
      this.logger.log(`Email sent successfully to ${to} — Subject: "${subject}"`);
    } catch (err) {
      this.logger.error(`Failed to send email to ${to}`, (err as Error).message);
      throw err;
    }
  }

  async sendWelcomeEmail(
    to: string,
    variables: { name?: string; username?: string; dashboardLink?: string },
  ): Promise<void> {
    await this.sendMail(to, 'Welcome to TypingMaster AI!', 'welcome', variables);
  }

  async sendVerificationEmail(
    to: string,
    variables: { name?: string; username?: string; verificationLink: string },
  ): Promise<void> {
    await this.sendMail(to, 'Verify your email address', 'verifyEmail', variables);
  }

  async sendPasswordReset(
    to: string,
    variables: { name?: string; username?: string; resetLink: string },
  ): Promise<void> {
    await this.sendMail(to, 'Reset your password', 'resetPassword', variables);
  }

  async sendAchievementUnlocked(
    to: string,
    variables: {
      name?: string;
      username?: string;
      achievementName: string;
      description: string;
      xp: number;
      coins: number;
      link?: string;
    },
  ): Promise<void> {
    await this.sendMail(to, 'Achievement Unlocked!', 'achievementUnlocked', variables);
  }

  async sendWeeklyReport(
    to: string,
    variables: {
      name?: string;
      username?: string;
      sessions: number;
      totalTime: string;
      avgWpm: number;
      accuracy: number;
      improvement: string;
      topAchievement?: string;
      reportLink?: string;
    },
  ): Promise<void> {
    await this.sendMail(to, 'Your Weekly Typing Report', 'weeklyReport', variables);
  }
}
