import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

@Injectable()
export class EmailQueueService {
  constructor(@InjectQueue('email') private readonly emailQueue: Queue) {}

  async sendWelcome(data: { email: string; name: string }) {
    await this.emailQueue.add('welcome', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
  }

  async sendVerification(data: { email: string; name: string; token: string }) {
    await this.emailQueue.add('verify-email', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
  }

  async sendPasswordReset(data: { email: string; name: string; token: string }) {
    await this.emailQueue.add('reset-password', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
  }

  async sendAchievementUnlocked(data: { email: string; name: string; achievement: string; xp: number; coins: number }) {
    await this.emailQueue.add('achievement', data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
  }

  async sendWeeklyReport(data: { email: string; name: string; stats: any }) {
    await this.emailQueue.add('weekly-report', data, {
      attempts: 2,
      backoff: { type: 'fixed', delay: 5000 },
    });
  }
}
