import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Chat')
@Controller('chat')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('messages')
  @ApiOperation({ summary: 'Send a message' })
  sendMessage(
    @CurrentUser('id') userId: string,
    @Body('content') content: string,
    @Body('receiverId') receiverId?: string,
    @Body('roomId') roomId?: string,
    @Body('type') type?: string,
  ) {
    return this.chatService.sendMessage(userId, content, receiverId, roomId, type);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'Get conversations' })
  getConversations(@CurrentUser('id') userId: string) {
    return this.chatService.getConversations(userId);
  }

  @Get('conversations/:otherUserId')
  @ApiOperation({ summary: 'Get direct conversation with user' })
  getDirectConversation(@CurrentUser('id') userId: string, @Param('otherUserId') otherUserId: string) {
    return this.chatService.getDirectConversation(userId, otherUserId);
  }

  @Get('rooms/:roomId/messages')
  @ApiOperation({ summary: 'Get messages in a room' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getMessages(
    @CurrentUser('id') userId: string,
    @Param('roomId') roomId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.getMessages(roomId, userId, page ? +page : 1, limit ? +limit : 50);
  }

  @Put('rooms/:roomId/read')
  @ApiOperation({ summary: 'Mark messages as read' })
  markAsRead(@CurrentUser('id') userId: string, @Param('roomId') roomId: string) {
    return this.chatService.markAsRead(roomId, userId);
  }

  @Put('messages/:id')
  @ApiOperation({ summary: 'Edit a message' })
  editMessage(
    @CurrentUser('id') userId: string,
    @Param('id') messageId: string,
    @Body('content') content: string,
  ) {
    return this.chatService.editMessage(userId, messageId, content);
  }

  @Delete('messages/:id')
  @ApiOperation({ summary: 'Delete a message' })
  deleteMessage(@CurrentUser('id') userId: string, @Param('id') messageId: string) {
    return this.chatService.deleteMessage(userId, messageId);
  }

  @Post('messages/:id/read')
  @ApiOperation({ summary: 'Mark message as read' })
  markMessageAsRead(@CurrentUser('id') userId: string, @Param('id') messageId: string) {
    return this.chatService.markMessageAsRead(userId, messageId);
  }

  @Post('friends/requests')
  @ApiOperation({ summary: 'Send friend request' })
  sendFriendRequest(@CurrentUser('id') userId: string, @Body('receiverId') receiverId: string) {
    return this.chatService.sendFriendRequest(userId, receiverId);
  }

  @Put('friends/requests/:requestId/accept')
  @ApiOperation({ summary: 'Accept friend request' })
  acceptFriendRequest(@CurrentUser('id') userId: string, @Param('requestId') requestId: string) {
    return this.chatService.acceptFriendRequest(userId, requestId);
  }

  @Delete('friends/requests/:requestId')
  @ApiOperation({ summary: 'Reject friend request' })
  rejectFriendRequest(@CurrentUser('id') userId: string, @Param('requestId') requestId: string) {
    return this.chatService.rejectFriendRequest(userId, requestId);
  }

  @Get('friends')
  @ApiOperation({ summary: 'Get friends list' })
  getFriends(@CurrentUser('id') userId: string) {
    return this.chatService.getFriends(userId);
  }

  @Get('friends/requests')
  @ApiOperation({ summary: 'Get friend requests' })
  getFriendRequests(@CurrentUser('id') userId: string) {
    return this.chatService.getFriendRequests(userId);
  }

  @Delete('friends/:friendId')
  @ApiOperation({ summary: 'Remove friend' })
  removeFriend(@CurrentUser('id') userId: string, @Param('friendId') friendId: string) {
    return this.chatService.removeFriend(userId, friendId);
  }

  @Post('block/:userId')
  @ApiOperation({ summary: 'Block a user' })
  blockUser(@CurrentUser('id') userId: string, @Param('userId') blockedUserId: string) {
    return this.chatService.blockUser(userId, blockedUserId);
  }
}
