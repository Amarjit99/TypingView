import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Inject, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { PRISMA_CLIENT } from '../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';

interface MatchPlayerInfo {
  socketId: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  isReady: boolean;
}

interface TypingProgressPayload {
  matchId: string;
  wpm: number;
  accuracy: number;
  progress: number;
}

interface MatchEndPayload {
  matchId: string;
  results: Array<{
    userId: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    wpm: number;
    accuracy: number;
    progress: number;
    score: number;
    rank: number;
  }>;
}

import { config } from '../config/app.config';

@WebSocketGateway({
  namespace: '/typing',
  cors: {
    origin: config.cors.origins,
    credentials: true,
  },
})
export class TypingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(TypingGateway.name);
  private matchParticipants = new Map<string, Map<string, MatchPlayerInfo>>();
  private userMatchMap = new Map<string, string>();

  @WebSocketServer()
  server: Server;

  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    private jwtService: JwtService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      if (!token) {
        this.logger.warn(`Typing connection denied: no token (${client.id})`);
        client.emit('error', { code: 'AUTH_REQUIRED', message: 'Authentication required' });
        client.disconnect();
        return;
      }

      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.sub;

      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true, displayName: true, avatarUrl: true },
      });

      if (!user) {
        client.emit('error', { code: 'USER_NOT_FOUND', message: 'User not found' });
        client.disconnect();
        return;
      }

      client.data.userId = userId;
      client.data.user = user;

      this.logger.log(`Typing client connected: ${client.id} (user: ${user.username})`);
    } catch (error) {
      this.logger.error(`Typing connection error (${client.id}): ${(error as Error).message}`);
      client.emit('error', { code: 'AUTH_FAILED', message: 'Authentication failed' });
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket): void {
    const userId = client.data?.userId;
    const currentMatchId = this.userMatchMap.get(userId);

    if (currentMatchId) {
      this.removePlayerFromMatch(currentMatchId, userId);
    }

    this.logger.log(`Typing client disconnected: ${client.id} (user: ${userId || 'unknown'})`);
  }

  @SubscribeMessage('join_match')
  async handleJoinMatch(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { matchId: string },
  ): Promise<void> {
    try {
      const { matchId } = payload;
      const userId = client.data.userId;
      const user = client.data.user;

      if (!matchId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'matchId is required' });
        return;
      }

      const match = await this.prisma.multiplayerMatch.findUnique({
        where: { id: matchId },
        include: {
          players: {
            where: { userId },
          },
        },
      });

      if (!match) {
        client.emit('error', { code: 'MATCH_NOT_FOUND', message: 'Match not found' });
        return;
      }

      if (match.players.length === 0) {
        client.emit('error', { code: 'FORBIDDEN', message: 'You are not a participant of this match' });
        return;
      }

      const roomName = `match:${matchId}`;
      await client.join(roomName);

      if (!this.matchParticipants.has(matchId)) {
        this.matchParticipants.set(matchId, new Map());
      }

      const playerInfo: MatchPlayerInfo = {
        socketId: client.id,
        userId,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl ?? undefined,
        isReady: false,
      };

      this.matchParticipants.get(matchId)!.set(userId, playerInfo);
      this.userMatchMap.set(userId, matchId);

      this.server.to(roomName).emit('player_joined', {
        matchId,
        player: {
          userId,
          username: user.username,
          displayName: user.displayName,
          avatarUrl: user.avatarUrl,
        },
        playerCount: this.matchParticipants.get(matchId)!.size,
        joinedAt: new Date().toISOString(),
      });

      this.logger.log(`User ${user.username} joined match ${matchId}`);
    } catch (error) {
      this.logger.error(`join_match error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to join match' });
    }
  }

  @SubscribeMessage('leave_match')
  async handleLeaveMatch(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { matchId: string },
  ): Promise<void> {
    try {
      const { matchId } = payload;
      const userId = client.data.userId;

      if (!matchId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'matchId is required' });
        return;
      }

      this.removePlayerFromMatch(matchId, userId);
      await client.leave(`match:${matchId}`);

      this.logger.log(`User ${client.data.user?.username} left match ${matchId}`);
    } catch (error) {
      this.logger.error(`leave_match error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to leave match' });
    }
  }

  @SubscribeMessage('typing_progress')
  async handleTypingProgress(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: TypingProgressPayload,
  ): Promise<void> {
    try {
      const { matchId, wpm, accuracy, progress } = payload;
      const userId = client.data.userId;
      const user = client.data.user;

      if (!matchId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'matchId is required' });
        return;
      }

      const roomName = `match:${matchId}`;

      client.to(roomName).emit('player_progress', {
        matchId,
        userId,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        wpm,
        accuracy,
        progress,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      this.logger.error(`typing_progress error: ${(error as Error).message}`);
    }
  }

  @SubscribeMessage('match_start')
  async handleMatchStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { matchId: string; countdown?: number; text?: string },
  ): Promise<void> {
    try {
      const { matchId, countdown, text } = payload;
      const userId = client.data.userId;

      if (!matchId) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'matchId is required' });
        return;
      }

      const match = await this.prisma.multiplayerMatch.findUnique({
        where: { id: matchId },
        include: {
          players: { orderBy: { joinedAt: 'asc' }, take: 1 },
        },
      });

      if (!match) {
        client.emit('error', { code: 'MATCH_NOT_FOUND', message: 'Match not found' });
        return;
      }

      const host = match.players[0];
      if (!host || host.userId !== userId) {
        client.emit('error', { code: 'FORBIDDEN', message: 'Only the host can start the match' });
        return;
      }

      if (match.status !== 'WAITING') {
        client.emit('error', { code: 'INVALID_STATE', message: 'Match has already started or finished' });
        return;
      }

      await this.prisma.multiplayerMatch.update({
        where: { id: matchId },
        data: { status: 'IN_PROGRESS', startedAt: new Date() },
      });

      const roomName = `match:${matchId}`;

      this.server.to(roomName).emit('match_started', {
        matchId,
        startedAt: new Date().toISOString(),
        countdown: countdown ?? 3,
        text: text ?? match.text,
        duration: match.duration,
      });

      this.logger.log(`Match ${matchId} started by user ${userId}`);
    } catch (error) {
      this.logger.error(`match_start error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to start match' });
    }
  }

  @SubscribeMessage('match_end')
  async handleMatchEnd(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: MatchEndPayload,
  ): Promise<void> {
    try {
      const { matchId, results } = payload;

      if (!matchId || !results) {
        client.emit('error', { code: 'INVALID_PAYLOAD', message: 'matchId and results are required' });
        return;
      }

      const roomName = `match:${matchId}`;

      this.server.to(roomName).emit('match_ended', {
        matchId,
        results,
        finishedAt: new Date().toISOString(),
      });

      this.cleanupMatch(matchId);

      this.logger.log(`Match ${matchId} ended`);
    } catch (error) {
      this.logger.error(`match_end error: ${(error as Error).message}`);
      client.emit('error', { code: 'INTERNAL_ERROR', message: 'Failed to end match' });
    }
  }

  private removePlayerFromMatch(matchId: string, userId: string): void {
    const participants = this.matchParticipants.get(matchId);
    if (!participants) return;

    participants.delete(userId);
    this.userMatchMap.delete(userId);

    if (participants.size === 0) {
      this.matchParticipants.delete(matchId);
    }

    const roomName = `match:${matchId}`;
    this.server.to(roomName).emit('player_left', {
      matchId,
      userId,
      playerCount: participants.size,
      leftAt: new Date().toISOString(),
    });
  }

  private cleanupMatch(matchId: string): void {
    const participants = this.matchParticipants.get(matchId);
    if (participants) {
      for (const [userId] of participants) {
        this.userMatchMap.delete(userId);
      }
    }
    this.matchParticipants.delete(matchId);
  }

  private extractToken(client: Socket): string | null {
    if (client.handshake.auth?.token) {
      return client.handshake.auth.token;
    }
    if (client.handshake.query?.token) {
      return client.handshake.query.token as string;
    }
    const authHeader = client.handshake.headers?.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice(7);
    }
    return null;
  }
}
