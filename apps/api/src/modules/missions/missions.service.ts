import { Injectable, NotFoundException, Inject, Logger, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

export interface ObjectiveProgress {
  objectiveIndex: number;
  current: number;
  target: number;
}

@Injectable()
export class MissionsService {
  private readonly logger = new Logger(MissionsService.name);

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async findAll() {
    return this.prisma.mission.findMany({
      where: { isActive: true },
      orderBy: [{ chapter: 'asc' }, { stage: 'asc' }, { order: 'asc' }],
    });
  }

  async findById(id: string) {
    const mission = await this.prisma.mission.findUnique({ where: { id } });
    if (!mission) throw new NotFoundException('Mission not found');
    return mission;
  }

  async getUserMissions(userId: string) {
    const missions = await this.prisma.mission.findMany({
      where: { isActive: true },
      orderBy: [{ chapter: 'asc' }, { stage: 'asc' }, { order: 'asc' }],
    });
    const userMissions = await this.prisma.userMission.findMany({
      where: { userId },
    });
    const umMap = new Map(userMissions.map((um) => [um.missionId, um]));

    return missions.map((m) => ({
      ...m,
      progress: umMap.get(m.id)?.progress ?? [],
      isCompleted: umMap.get(m.id)?.isCompleted ?? false,
      completedAt: umMap.get(m.id)?.completedAt ?? null,
      startedAt: umMap.get(m.id)?.startedAt ?? null,
    }));
  }

  async completeObjective(userId: string, missionId: string, objectiveIndex: number) {
    const mission = await this.prisma.mission.findUnique({ where: { id: missionId } });
    if (!mission || !mission.isActive) throw new NotFoundException('Mission not found');

    const objectives = mission.objectives as Array<{ type: string; target: number; description: string }>;
    if (objectiveIndex < 0 || objectiveIndex >= objectives.length) {
      throw new BadRequestException('Invalid objective index');
    }

    const userMission = await this.prisma.userMission.findUnique({
      where: { userId_missionId: { userId, missionId } },
    });

    const existingProgress: ObjectiveProgress[] = userMission?.progress
      ? (userMission.progress as ObjectiveProgress[])
      : objectives.map((_, i) => ({ objectiveIndex: i, current: 0, target: objectives[i].target }));

    const progressItem = existingProgress.find((p) => p.objectiveIndex === objectiveIndex);
    if (!progressItem) throw new BadRequestException('Invalid objective index');
    if (progressItem.current >= progressItem.target) {
      throw new BadRequestException('Objective already completed');
    }

    progressItem.current = Math.min(progressItem.current + 1, progressItem.target);
    const allCompleted = existingProgress.every((p) => p.current >= p.target);

    if (userMission) {
      await this.prisma.userMission.update({
        where: { id: userMission.id },
        data: {
          progress: existingProgress,
          ...(allCompleted ? { isCompleted: true, completedAt: new Date() } : {}),
        },
      });
    } else {
      await this.prisma.userMission.create({
        data: {
          userId,
          missionId,
          progress: existingProgress,
          ...(allCompleted ? { isCompleted: true, completedAt: new Date() } : {}),
        },
      });
    }

    if (allCompleted) {
      await this.awardMissionRewards(userId, mission);
    }

    return { progress: existingProgress, isCompleted: allCompleted };
  }

  private async awardMissionRewards(userId: string, mission: any) {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          xp: { increment: mission.xpReward },
          coins: { increment: mission.coinReward },
        },
      });
      await tx.xpTransaction.create({
        data: { userId, amount: mission.xpReward, source: 'mission', referenceId: mission.id, description: `Completed mission: ${mission.title}` },
      });
      await tx.coinTransaction.create({
        data: { userId, amount: mission.coinReward, source: 'mission', referenceId: mission.id, description: `Completed mission: ${mission.title}` },
      });
    });
  }

  async getDailyQuests() {
    return this.prisma.quest.findMany({
      where: { isActive: true, isDaily: true },
    });
  }

  async getWeeklyQuests() {
    return this.prisma.quest.findMany({
      where: { isActive: true, isWeekly: true },
    });
  }

  async getUserQuests(userId: string, isDaily?: boolean, isWeekly?: boolean) {
    const where: any = { isActive: true };
    if (isDaily !== undefined) where.isDaily = isDaily;
    if (isWeekly !== undefined) where.isWeekly = isWeekly;

    const quests = await this.prisma.quest.findMany({ where });
    const userQuests = await this.prisma.userQuest.findMany({ where: { userId } });
    const uqMap = new Map(userQuests.map((uq) => [uq.questId, uq]));

    return quests.map((q) => ({
      ...q,
      objectives: uqMap.get(q.id)?.objectives ?? q.objectives,
      isCompleted: uqMap.get(q.id)?.isCompleted ?? false,
      claimedAt: uqMap.get(q.id)?.claimedAt ?? null,
      completedAt: uqMap.get(q.id)?.completedAt ?? null,
      startedAt: uqMap.get(q.id)?.startedAt ?? null,
    }));
  }

  async claimQuestReward(userId: string, questId: string) {
    const quest = await this.prisma.quest.findUnique({ where: { id: questId } });
    if (!quest || !quest.isActive) throw new NotFoundException('Quest not found');

    const userQuest = await this.prisma.userQuest.findUnique({
      where: { userId_questId: { userId, questId } },
    });
    if (!userQuest) throw new NotFoundException('Quest not started');
    if (!userQuest.isCompleted) throw new ForbiddenException('Quest not completed');
    if (userQuest.claimedAt) throw new ForbiddenException('Reward already claimed');

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          xp: { increment: quest.xpReward },
          coins: { increment: quest.coinReward },
        },
      });
      await tx.userQuest.update({
        where: { id: userQuest.id },
        data: { claimedAt: new Date() },
      });
      await tx.xpTransaction.create({
        data: { userId, amount: quest.xpReward, source: 'quest', referenceId: quest.id, description: `Completed quest: ${quest.title}` },
      });
      await tx.coinTransaction.create({
        data: { userId, amount: quest.coinReward, source: 'quest', referenceId: quest.id, description: `Completed quest: ${quest.title}` },
      });
    });

    return { claimed: true, xpEarned: quest.xpReward, coinsEarned: quest.coinReward };
  }
}
