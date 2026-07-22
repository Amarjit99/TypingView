import { Injectable, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { PRISMA_CLIENT } from '../../common/modules/prisma.module';
import { PrismaClient } from '@typingmaster/database';
import { ChatGateway } from '../../gateways/chat.gateway';

@Injectable()
export class ChatService {
  constructor(
    @Inject(PRISMA_CLIENT) private prisma: PrismaClient,
    @Inject(forwardRef(() => ChatGateway)) private chatGateway: ChatGateway,
  ) {}

  async sendMessage(senderId: string, content: string, receiverId?: string, roomId?: string, type = 'text') {
    if (!receiverId && !roomId) {
      throw new BadRequestException('Either receiverId or roomId must be provided');
    }

    if (receiverId) {
      const [sender, receiver] = await Promise.all([
        this.prisma.user.findUnique({ where: { id: senderId } }),
        this.prisma.user.findUnique({ where: { id: receiverId } }),
      ]);
      if (!sender || !receiver) throw new NotFoundException('User not found');

      let room = await this.prisma.chatRoom.findFirst({
        where: {
          type: 'direct',
          participants: {
            every: { userId: { in: [senderId, receiverId] } },
          },
          AND: [
            { participants: { some: { userId: senderId } } },
            { participants: { some: { userId: receiverId } } },
          ],
        },
      });

      if (!room) {
        room = await this.prisma.chatRoom.create({
          data: {
            type: 'direct',
            participants: {
              create: [
                { userId: senderId },
                { userId: receiverId },
              ],
            },
          },
        });
      }
      roomId = room.id;
    }

    const message = await this.prisma.chatMessage.create({
      data: {
        senderId,
        receiverId,
        roomId,
        content,
        type,
      },
      include: {
        sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    await this.prisma.chatRoom.update({
      where: { id: roomId },
      data: { updatedAt: new Date() },
    });

    return message;
  }

  async getConversations(userId: string) {
    const rooms = await this.prisma.chatRoom.findMany({
      where: {
        participants: { some: { userId } },
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: {
            sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return rooms.map((room) => {
      const lastMessage = room.messages[0] ?? null;
      const unreadCount = 0;
      return {
        id: room.id,
        name: room.name,
        type: room.type,
        participants: room.participants.map((p) => ({
          userId: p.userId,
          username: p.user.username,
          displayName: p.user.displayName,
          avatarUrl: p.user.avatarUrl,
          lastReadAt: p.lastReadAt,
          isOnline: this.chatGateway.isUserOnline(p.userId),
        })),
        lastMessage,
        unreadCount,
        createdAt: room.createdAt,
        updatedAt: room.updatedAt,
      };
    });
  }

  async getMessages(roomId: string, userId: string, page = 1, limit = 50) {
    const participant = await this.prisma.chatParticipant.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });
    if (!participant) throw new NotFoundException('Conversation not found');

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.chatMessage.findMany({
        where: { roomId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      }),
      this.prisma.chatMessage.count({ where: { roomId } }),
    ]);

    return { items: items.reverse(), total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async markAsRead(roomId: string, userId: string) {
    const participant = await this.prisma.chatParticipant.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });
    if (!participant) throw new NotFoundException('Conversation not found');

    await this.prisma.chatParticipant.update({
      where: { roomId_userId: { roomId, userId } },
      data: { lastReadAt: new Date() },
    });

    await this.prisma.chatMessage.updateMany({
      where: { roomId, receiverId: userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return { message: 'Messages marked as read' };
  }

  async editMessage(userId: string, messageId: string, content: string) {
    const message = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      include: {
        room: { select: { type: true } },
        sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    if (!message) throw new NotFoundException('Message not found');
    if (message.senderId !== userId) throw new BadRequestException('You can only edit your own messages');
    if (message.deletedAt) throw new BadRequestException('Cannot edit a deleted message');
    if (!content?.trim()) throw new BadRequestException('Message content cannot be empty');

    const updated = await this.prisma.chatMessage.update({
      where: { id: messageId },
      data: {
        content,
        editedFrom: message.content,
        editedAt: new Date(),
        isEdited: true,
      },
      include: {
        sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      },
    });

    return updated;
  }

  async deleteMessage(userId: string, messageId: string) {
    const message = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      include: {
        room: {
          select: {
            type: true,
            participants: {
              where: { userId },
              select: { userId: true },
            },
          },
        },
      },
    });

    if (!message) throw new NotFoundException('Message not found');

    const isOwner = message.senderId === userId;
    const isAdmin = message.room?.participants.length > 0;

    if (!isOwner && !isAdmin) {
      throw new BadRequestException('You can only delete your own messages');
    }

    await this.prisma.chatMessage.update({
      where: { id: messageId },
      data: {
        content: '[deleted]',
        deletedAt: new Date(),
      },
    });

    return { message: 'Message deleted' };
  }

  async markMessageAsRead(userId: string, messageId: string) {
    const msg = await this.prisma.chatMessage.findUnique({
      where: { id: messageId },
      select: { id: true, readBy: true, roomId: true },
    });

    if (!msg) throw new NotFoundException('Message not found');

    const readBy = (msg.readBy as string[]) ?? [];
    if (!readBy.includes(userId)) {
      readBy.push(userId);
    }

    await this.prisma.chatMessage.update({
      where: { id: messageId },
      data: {
        readBy,
        isRead: true,
        readAt: new Date(),
      },
    });

    return { message: 'Message marked as read' };
  }

  async getDirectConversation(userId: string, otherUserId: string) {
    const room = await this.prisma.chatRoom.findFirst({
      where: {
        type: 'direct',
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: otherUserId } } },
        ],
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
          },
        },
      },
    });

    if (!room) return null;
    return room;
  }

  async sendFriendRequest(senderId: string, receiverId: string) {
    if (senderId === receiverId) throw new BadRequestException('Cannot send friend request to yourself');

    const [sender, receiver] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: senderId } }),
      this.prisma.user.findUnique({ where: { id: receiverId } }),
    ]);
    if (!sender || !receiver) throw new NotFoundException('User not found');

    const existing = await this.prisma.friendRequest.findUnique({
      where: { senderId_receiverId: { senderId, receiverId } },
    });
    if (existing) throw new BadRequestException('Friend request already sent');

    const existingReverse = await this.prisma.friendRequest.findUnique({
      where: { senderId_receiverId: { senderId: receiverId, receiverId: senderId } },
    });
    if (existingReverse) {
      await this.acceptFriendRequest(receiverId, senderId);
      return { message: 'Friend request accepted', friendship: 'established' };
    }

    const friendship = await this.prisma.friend.findUnique({
      where: { userId_friendId: { userId: senderId, friendId: receiverId } },
    });
    if (friendship) throw new BadRequestException('Already friends');

    await this.prisma.friendRequest.create({
      data: { senderId, receiverId },
    });

    return { message: 'Friend request sent' };
  }

  async acceptFriendRequest(userId: string, requestId: string) {
    const request = await this.prisma.friendRequest.findFirst({
      where: { id: requestId, receiverId: userId, status: 'PENDING' },
    });
    if (!request) throw new NotFoundException('Friend request not found');

    await this.prisma.$transaction([
      this.prisma.friendRequest.update({
        where: { id: requestId },
        data: { status: 'ACCEPTED' },
      }),
      this.prisma.friend.create({
        data: { userId: request.senderId, friendId: request.receiverId, status: 'ACCEPTED' },
      }),
      this.prisma.friend.create({
        data: { userId: request.receiverId, friendId: request.senderId, status: 'ACCEPTED' },
      }),
    ]);

    return { message: 'Friend request accepted' };
  }

  async rejectFriendRequest(userId: string, requestId: string) {
    const request = await this.prisma.friendRequest.findFirst({
      where: { id: requestId, receiverId: userId, status: 'PENDING' },
    });
    if (!request) throw new NotFoundException('Friend request not found');

    await this.prisma.friendRequest.update({
      where: { id: requestId },
      data: { status: 'REJECTED' },
    });

    return { message: 'Friend request rejected' };
  }

  async getFriends(userId: string) {
    const friends = await this.prisma.friend.findMany({
      where: { userId, status: 'ACCEPTED' },
      include: {
        friend: {
          select: { id: true, username: true, displayName: true, avatarUrl: true, lastLoginAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return friends.map((f) => ({
      id: f.id,
      userId: f.friendId,
      username: f.friend.username,
      displayName: f.friend.displayName,
      avatarUrl: f.friend.avatarUrl,
      isOnline: this.chatGateway.isUserOnline(f.friendId),
      lastActiveAt: f.friend.lastLoginAt,
      createdAt: f.createdAt,
    }));
  }

  async getFriendRequests(userId: string) {
    const sent = await this.prisma.friendRequest.findMany({
      where: { senderId: userId },
      orderBy: { createdAt: 'desc' },
      include: { receiver: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });

    const received = await this.prisma.friendRequest.findMany({
      where: { receiverId: userId },
      orderBy: { createdAt: 'desc' },
      include: { sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    });

    return { sent, received };
  }

  async removeFriend(userId: string, friendId: string) {
    const friendship = await this.prisma.friend.findUnique({
      where: { userId_friendId: { userId, friendId } },
    });
    if (!friendship) throw new NotFoundException('Friendship not found');

    await this.prisma.$transaction([
      this.prisma.friend.delete({ where: { userId_friendId: { userId, friendId } } }),
      this.prisma.friend.delete({ where: { userId_friendId: { userId: friendId, friendId: userId } } }),
    ]);

    return { message: 'Friend removed' };
  }

  async blockUser(userId: string, blockedUserId: string) {
    const friendship = await this.prisma.friend.findUnique({
      where: { userId_friendId: { userId, friendId: blockedUserId } },
    });

    if (friendship) {
      await this.prisma.$transaction([
        this.prisma.friend.delete({ where: { userId_friendId: { userId, friendId: blockedUserId } } }),
        this.prisma.friend.delete({ where: { userId_friendId: { userId: blockedUserId, friendId: userId } } }),
      ]);
    }

    await this.prisma.friend.upsert({
      where: { userId_friendId: { userId, friendId: blockedUserId } },
      create: { userId, friendId: blockedUserId, status: 'BLOCKED' },
      update: { status: 'BLOCKED' },
    });

    return { message: 'User blocked' };
  }
}
