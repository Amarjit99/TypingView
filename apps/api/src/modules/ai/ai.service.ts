import { Injectable, Inject, Logger } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { config } from '../../config/app.config';
import {
  AICoachSession,
  AICoachMessage,
  AILessonGeneratorRequest,
  AILessonGeneratorResponse,
  AIRecommendation,
  AIPersonalizedRoadmap,
  AIProgressPrediction,
  AIDailyPlan,
  AIMilestone,
} from '@typingmaster/types';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly aiEnabled = !!config.ai.apiKey;

  constructor(@Inject(PRISMA_CLIENT) private prisma: PrismaClient) {}

  async getCoachSession(userId: string): Promise<AICoachSession> {
    let session = await this.prisma.aICoachSession.findFirst({
      where: { userId },
      orderBy: { lastActivityAt: 'desc' },
    });

    if (!session) {
      session = await this.prisma.aICoachSession.create({
        data: {
          userId,
          messages: [],
          context: {
            recentResults: [],
            weakKeys: [],
            weakFingers: [],
            currentLevel: 1,
            currentStreak: 0,
            totalLessons: 0,
            averageWpm: 0,
            averageAccuracy: 0,
            recentTrend: 'plateau',
            goals: [],
          },
        },
      });
    }

    const result: AICoachSession = {
      id: session.id,
      userId: session.userId,
      messages: (session.messages as unknown as AICoachMessage[]) ?? [],
      context: session.context as unknown as AICoachSession['context'],
      startedAt: session.startedAt,
      lastActivityAt: session.lastActivityAt,
    };

    return result;
  }

  async sendMessage(userId: string, message: string): Promise<AICoachMessage> {
    const session = await this.getCoachSession(userId);

    const userMessage: AICoachMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
      timestamp: new Date(),
      type: 'question',
    };

    const updatedMessages = [...session.messages, userMessage];

    let aiResponse: string;
    let responseType: AICoachMessage['type'] = 'suggestion';

    if (this.aiEnabled) {
      try {
        const result = await this.callOpenAI(updatedMessages, session.context);
        aiResponse = result.content;
        responseType = result.type;
      } catch (error) {
        this.logger.error('AI API call failed, using fallback', error);
        const fallback = this.getMockCoachResponse(message, session.context);
        aiResponse = fallback.content;
        responseType = fallback.type;
      }
    } else {
      const fallback = this.getMockCoachResponse(message, session.context);
      aiResponse = fallback.content;
      responseType = fallback.type;
    }

    const aiMessage: AICoachMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date(),
      type: responseType,
    };

    const allMessages = [...updatedMessages, aiMessage];

    await this.prisma.aICoachSession.update({
      where: { id: session.id },
      data: {
        messages: allMessages as unknown as object[],
        lastActivityAt: new Date(),
      },
    });

    return aiMessage;
  }

  async generateLesson(request: AILessonGeneratorRequest): Promise<AILessonGeneratorResponse> {
    if (this.aiEnabled) {
      try {
        return await this.callLessonGeneration(request);
      } catch (error) {
        this.logger.error('Lesson generation API failed, using fallback', error);
        return this.getMockLesson(request);
      }
    }
    return this.getMockLesson(request);
  }

  async getRecommendations(userId: string): Promise<AIRecommendation[]> {
    const userData = await this.getUserPerformance(userId);
    if (this.aiEnabled) {
      try {
        return await this.callRecommendations(userData);
      } catch (error) {
        this.logger.error('Recommendations API failed, using fallback', error);
        return this.getMockRecommendations(userData);
      }
    }
    return this.getMockRecommendations(userData);
  }

  async getPersonalizedRoadmap(userId: string): Promise<AIPersonalizedRoadmap> {
    const userData = await this.getUserPerformance(userId);
    if (this.aiEnabled) {
      try {
        return await this.callRoadmap(userData);
      } catch (error) {
        this.logger.error('Roadmap API failed, using fallback', error);
        return this.getMockRoadmap(userData);
      }
    }
    return this.getMockRoadmap(userData);
  }

  async getWeaknessAnalysis(userId: string) {
    const results = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 50,
    });

    const keyErrors = new Map<string, number>();
    let totalErrors = 0;

    for (const result of results) {
      const errors = (result.errors ?? []) as Array<{ key?: string; expected?: string; typed?: string }>;
      for (const err of errors) {
        const key = err.key ?? err.expected ?? 'unknown';
        keyErrors.set(key, (keyErrors.get(key) ?? 0) + 1);
        totalErrors++;
      }
    }

    const sortedKeys = [...keyErrors.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([key, count]) => ({
        key,
        count,
        percentage: totalErrors > 0 ? Math.round((count / totalErrors) * 100) : 0,
      }));

    const weakAreas = sortedKeys.filter((k) => k.percentage > 5);

    const recommendations: string[] = [];
    if (weakAreas.length > 0) {
      recommendations.push(
        `Focus on key drills for: ${weakAreas.map((w) => w.key).join(', ')}`,
      );
      recommendations.push('Practice with targeted lessons that emphasize these weak keys');
    }
    if (results.length > 0) {
      const avgAccuracy =
        results.reduce((sum, r) => sum + r.accuracy, 0) / results.length;
      if (avgAccuracy < 90) {
        recommendations.push('Slow down to improve accuracy before increasing speed');
      }
    }

    return {
      totalSessions: results.length,
      weakKeys: sortedKeys,
      keyErrorRate:
        totalErrors > 0
          ? Math.round((totalErrors / results.reduce((s, r) => s + r.totalChars, 0)) * 10000) /
            100
          : 0,
      recommendations,
    };
  }

  async getProgressPrediction(userId: string): Promise<AIProgressPrediction> {
    const userData = await this.getUserPerformance(userId);
    if (this.aiEnabled) {
      try {
        return await this.callProgressPrediction(userData);
      } catch (error) {
        this.logger.error('Progress prediction API failed, using fallback', error);
        return this.getMockPrediction(userData);
      }
    }
    return this.getMockPrediction(userData);
  }

  async getDailyPlan(userId: string): Promise<AIDailyPlan> {
    const userData = await this.getUserPerformance(userId);
    if (this.aiEnabled) {
      try {
        return await this.callDailyPlan(userData);
      } catch (error) {
        this.logger.error('Daily plan API failed, using fallback', error);
        return this.getMockDailyPlan(userData);
      }
    }
    return this.getMockDailyPlan(userData);
  }

  private async getUserPerformance(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        level: true,
        streak: true,
        totalLessons: true,
        averageWpm: true,
        averageAccuracy: true,
        bestWpm: true,
        bestAccuracy: true,
      },
    });

    const recentResults = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 20,
      select: {
        wpm: true,
        accuracy: true,
        lessonType: true,
        completedAt: true,
      },
    });

    const weakKeys = await this.getWeakKeys(userId);

    return {
      ...user,
      recentResults: recentResults.map((r) => ({
        wpm: r.wpm,
        accuracy: r.accuracy,
        lessonType: r.lessonType,
        completedAt: r.completedAt,
      })),
      weakKeys: weakKeys.slice(0, 5).map((k) => k.key),
    };
  }

  private async getWeakKeys(userId: string): Promise<{ key: string; count: number }[]> {
    const results = await this.prisma.typingResult.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 100,
      select: { errors: true },
    });

    const errorMap = new Map<string, number>();
    for (const result of results) {
      const errors = (result.errors ?? []) as Array<{ key?: string; expected?: string }>;
      for (const err of errors) {
        const key = err.key ?? err.expected ?? 'unknown';
        errorMap.set(key, (errorMap.get(key) ?? 0) + 1);
      }
    }

    return [...errorMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([key, count]) => ({ key, count }));
  }

  private async callOpenAI(
    messages: AICoachMessage[],
    context: Record<string, unknown>,
  ): Promise<{ content: string; type: AICoachMessage['type'] }> {
    const systemPrompt = `You are an expert typing coach assistant. Help the user improve their typing skills.
User context: ${JSON.stringify(context)}
Provide concise, actionable advice. Keep responses under 200 words.`;

    const body = {
      model: config.ai.model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.7,
      max_tokens: 500,
    };

    const response = await fetch(`${config.ai.apiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    const content = data.choices?.[0]?.message?.content ?? 'No response generated.';

    const type: AICoachMessage['type'] = content.toLowerCase().includes('tip')
      ? 'tip'
      : content.toLowerCase().includes('encourag')
        ? 'encouragement'
        : 'suggestion';

    return { content, type };
  }

  private async callLessonGeneration(
    request: AILessonGeneratorRequest,
  ): Promise<AILessonGeneratorResponse> {
    const prompt = `Generate a typing lesson with the following parameters:
- Difficulty: ${request.difficulty}
- Focus keys: ${(request.focusKeys ?? []).join(', ')}
- Focus fingers: ${(request.focusFingers ?? []).join(', ')}
- Lesson type: ${request.lessonType}
- Target WPM: ${request.targetWpm ?? 'not specified'}
- Topic: ${request.topic ?? 'general'}
- Length: ${request.length ?? 'medium'}
- Language: ${request.language ?? 'en'}

Return a JSON object with: title, content (the text to type), description, difficulty, focusKeys array, estimatedDuration (seconds), wordCount.`;

    const body = {
      model: config.ai.model,
      messages: [
        {
          role: 'system',
          content: 'You are a typing lesson generator. Always respond with valid JSON only.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.8,
      max_tokens: 2000,
    };

    const response = await fetch(`${config.ai.apiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    const raw = data.choices?.[0]?.message?.content ?? '{}';
    return JSON.parse(raw) as AILessonGeneratorResponse;
  }

  private async callRecommendations(
    userData: Record<string, unknown>,
  ): Promise<AIRecommendation[]> {
    const prompt = `Based on this user's typing performance: ${JSON.stringify(userData)}
Generate 5 personalized recommendations to help them improve. Return a JSON array of objects with:
type (lesson/practice/course/challenge/rest), title, description, reason, priority (1-5), estimatedImpact (high/medium/low).`;

    return this.callAIJson<AIRecommendation[]>(prompt);
  }

  private async callRoadmap(userData: Record<string, unknown>): Promise<AIPersonalizedRoadmap> {
    const prompt = `Based on this user data: ${JSON.stringify(userData)}
Generate a personalized learning roadmap as JSON:
currentLevel, currentWpm, currentAccuracy, shortTermGoals[], mediumTermGoals[], longTermGoals[] (each with type/title/description/reason/priority/estimatedImpact),
estimatedTimeToNextLevel, focusAreas[], milestones[] (each with title/target/estimatedTime/isReached).`;

    return this.callAIJson<AIPersonalizedRoadmap>(prompt);
  }

  private async callProgressPrediction(
    userData: Record<string, unknown>,
  ): Promise<AIProgressPrediction> {
    const prompt = `Based on this user data: ${JSON.stringify(userData)}
Predict their progress as JSON:
predictedWpm, predictedAccuracy, confidence (0-1), timeToTargetWpm (string), timeToTargetAccuracy (string), plateauRisk (low/medium/high), recommendedActions[].`;

    return this.callAIJson<AIProgressPrediction>(prompt);
  }

  private async callDailyPlan(userData: Record<string, unknown>): Promise<AIDailyPlan> {
    const prompt = `Based on this user data: ${JSON.stringify(userData)}
Generate a daily practice plan as JSON:
date (today's date), warmup (type/title/description/reason/priority/estimatedImpact),
mainLesson (same structure), practice[] (array of same), challenge (same), cooldown (same),
totalEstimatedTime (minutes), dailyGoal (string).`;

    return this.callAIJson<AIDailyPlan>(prompt);
  }

  private async callAIJson<T>(prompt: string): Promise<T> {
    const body = {
      model: config.ai.model,
      messages: [
        { role: 'system', content: 'You are a typing analytics AI. Respond with valid JSON only.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    };

    const response = await fetch(`${config.ai.apiBase}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const data = (await response.json()) as { choices: Array<{ message: { content: string } }> };
    const raw = data.choices?.[0]?.message?.content ?? '{}';
    return JSON.parse(raw) as T;
  }

  private getMockCoachResponse(
    message: string,
    context: Record<string, unknown>,
  ): { content: string; type: AICoachMessage['type'] } {
    const msg = message.toLowerCase();

    if (msg.includes('tip') || msg.includes('improve')) {
      return {
        content:
          'Great question! Focus on accuracy over speed—try typing at 80% of your max WPM while maintaining 98%+ accuracy. Consistent practice with targeted drills will help you break through plateaus.',
        type: 'tip',
      };
    }
    if (msg.includes('slow') || msg.includes('struggl')) {
      return {
        content:
          'It\'s normal to hit plateaus! Take a short break, then try a warm-up lesson at a comfortable pace. Focus on the keys that give you trouble—your recent data shows you can improve with targeted practice.',
        type: 'encouragement',
      };
    }

    return {
      content:
        'Keep up the good work! Based on your performance, I recommend practicing with varied content to build muscle memory. Aim for 3-4 sessions of 15 minutes each day for optimal progress.',
      type: 'suggestion',
    };
  }

  private getMockLesson(request: AILessonGeneratorRequest): AILessonGeneratorResponse {
    return {
      title: `Custom ${request.difficulty} Lesson`,
      content:
        'The quick brown fox jumps over the lazy dog near the bank of the river. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump. The five boxing wizards jump quickly.',
      description: `A ${request.difficulty.toLowerCase()} level lesson focusing on typing fundamentals.`,
      difficulty: request.difficulty,
      focusKeys: request.focusKeys ?? ['a', 's', 'd', 'f', 'j', 'k', 'l'],
      estimatedDuration: 60,
      wordCount: 30,
    };
  }

  private getMockRecommendations(
    userData: Record<string, unknown>,
  ): AIRecommendation[] {
    const avgWpm = (userData.averageWpm as number) ?? 40;
    return [
      {
        id: crypto.randomUUID(),
        type: 'lesson',
        title: 'Speed Building Drill',
        description: 'Practice common letter combinations to increase typing speed.',
        reason: `Your current average WPM is ${avgWpm}. Targeted drills can help you reach the next level.`,
        priority: 1,
        estimatedImpact: 'high',
      },
      {
        id: crypto.randomUUID(),
        type: 'practice',
        title: 'Accuracy Focus Session',
        description: 'Slow-paced practice emphasizing accuracy over speed.',
        reason: 'Improving accuracy now prevents bad habits from forming.',
        priority: 2,
        estimatedImpact: 'medium',
      },
      {
        id: crypto.randomUUID(),
        type: 'challenge',
        title: 'Daily Challenge: Timed Sprint',
        description: 'A 60-second sprint to test your current speed limits.',
        reason: 'Regular challenges help measure progress and identify areas for improvement.',
        priority: 3,
        estimatedImpact: 'medium',
      },
    ];
  }

  private getMockRoadmap(userData: Record<string, unknown>): AIPersonalizedRoadmap {
    const avgWpm = (userData.averageWpm as number) ?? 40;
    const avgAcc = (userData.averageAccuracy as number) ?? 95;
    const level = (userData.level as number) ?? 1;

    const milestones: AIMilestone[] = [
      { title: 'Reach 50 WPM', target: '50 WPM', estimatedTime: '2 weeks', isReached: avgWpm >= 50 },
      { title: 'Achieve 98% Accuracy', target: '98%', estimatedTime: '1 week', isReached: avgAcc >= 98 },
      { title: 'Complete Level 5', target: 'Level 5', estimatedTime: '1 month', isReached: level >= 5 },
    ];

    return {
      userId: '',
      currentLevel: level,
      currentWpm: avgWpm,
      currentAccuracy: avgAcc,
      shortTermGoals: [
        {
          id: crypto.randomUUID(),
          type: 'lesson',
          title: 'Improve WPM by 5',
          description: 'Daily speed drills targeting common words.',
          reason: 'Small incremental goals lead to steady improvement.',
          priority: 1,
          estimatedImpact: 'high',
        },
      ],
      mediumTermGoals: [
        {
          id: crypto.randomUUID(),
          type: 'course',
          title: 'Advanced Typing Techniques',
          description: 'Master efficient finger movements and reduce finger travel.',
          reason: 'Building proper technique supports higher speeds.',
          priority: 2,
          estimatedImpact: 'high',
        },
      ],
      longTermGoals: [
        {
          id: crypto.randomUUID(),
          type: 'challenge',
          title: 'Multiplayer Competitive',
          description: 'Compete in multiplayer matches to test skills under pressure.',
          reason: 'Real-world practice accelerates skill development.',
          priority: 3,
          estimatedImpact: 'medium',
        },
      ],
      estimatedTimeToNextLevel: '3-5 days',
      focusAreas: ['Speed consistency', 'Accuracy on common words', 'Left-hand finger reach'],
      milestones,
    };
  }

  private getMockPrediction(userData: Record<string, unknown>): AIProgressPrediction {
    const avgWpm = (userData.averageWpm as number) ?? 40;
    const avgAcc = (userData.averageAccuracy as number) ?? 95;

    return {
      predictedWpm: avgWpm + 12,
      predictedAccuracy: Math.min(avgAcc + 2, 100),
      confidence: 0.78,
      timeToTargetWpm: '4 weeks',
      timeToTargetAccuracy: '2 weeks',
      plateauRisk: avgWpm < 60 ? 'low' : 'medium',
      recommendedActions: [
        'Practice 15 minutes daily',
        'Focus on weak key drills',
        'Take regular breaks to avoid fatigue',
      ],
    };
  }

  private getMockDailyPlan(userData: Record<string, unknown>): AIDailyPlan {
    const today = new Date().toISOString().split('T')[0];
    return {
      date: today,
      warmup: {
        id: crypto.randomUUID(),
        type: 'practice',
        title: 'Finger Stretch Warmup',
        description: 'Simple home-row exercises to warm up your fingers.',
        reason: 'Warmups reduce injury risk and improve initial performance.',
        priority: 1,
        estimatedImpact: 'medium',
      },
      mainLesson: {
        id: crypto.randomUUID(),
        type: 'lesson',
        title: 'Speed Focus: Common Words',
        description: 'Type the 200 most common English words at increasing speed.',
        reason: 'Mastering common words significantly improves overall speed.',
        priority: 1,
        estimatedImpact: 'high',
      },
      practice: [
        {
          id: crypto.randomUUID(),
          type: 'practice',
          title: 'Weak Key Drill',
          description: 'Targeted practice on your identified weak keys.',
          reason: 'Fixing weak keys has the highest impact on accuracy.',
          priority: 2,
          estimatedImpact: 'high',
        },
      ],
      challenge: {
        id: crypto.randomUUID(),
        type: 'challenge',
        title: '60-Second Sprint',
        description: 'Type as fast and accurately as you can in 60 seconds.',
        reason: 'Sprints help build speed under time pressure.',
        priority: 3,
        estimatedImpact: 'medium',
      },
      cooldown: {
        id: crypto.randomUUID(),
        type: 'rest',
        title: 'Relaxed Free Type',
        description: 'Type any text you enjoy at a comfortable pace.',
        reason: 'Cooling down helps consolidate muscle memory.',
        priority: 4,
        estimatedImpact: 'low',
      },
      totalEstimatedTime: 30,
      dailyGoal: 'Complete all sections with 90%+ accuracy',
    };
  }
}
