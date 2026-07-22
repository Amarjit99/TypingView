import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { EmailService } from './email.service';

@Processor('email')
export class EmailQueueProcessor extends WorkerHost {
  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case 'welcome':
        await this.emailService.sendWelcomeEmail(job.data.email, { name: job.data.name });
        break;
      case 'verify-email':
        await this.emailService.sendVerificationEmail(job.data.email, {
          name: job.data.name,
          verificationLink: job.data.token,
        });
        break;
      case 'reset-password':
        await this.emailService.sendPasswordReset(job.data.email, {
          name: job.data.name,
          resetLink: job.data.token,
        });
        break;
      case 'achievement':
        await this.emailService.sendAchievementUnlocked(job.data.email, {
          name: job.data.name,
          achievementName: job.data.achievement,
          description: `Unlocked ${job.data.achievement}`,
          xp: job.data.xp,
          coins: job.data.coins,
        });
        break;
      case 'weekly-report':
        await this.emailService.sendWeeklyReport(job.data.email, {
          name: job.data.name,
          ...job.data.stats,
        });
        break;
      default:
        break;
    }
  }
}
