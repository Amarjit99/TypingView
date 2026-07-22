import {
  Controller, Get, Post, Put, Param, Query, Body, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { SupportService } from './support.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Support')
@ApiBearerAuth()
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post('support/tickets')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Create a support ticket' })
  createTicket(
    @CurrentUser('id') userId: string,
    @Body() data: { subject: string; description: string; category: string; priority?: string },
  ) {
    return this.supportService.createTicket({ ...data, userId });
  }

  @Get('support/tickets')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'List current user tickets' })
  getUserTickets(@CurrentUser('id') userId: string) {
    return this.supportService.getUserTickets(userId);
  }

  @Get('support/tickets/:id')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Get ticket details with messages' })
  getTicketById(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.supportService.getTicketById(userId, id);
  }

  @Post('support/tickets/:id/messages')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Add a message to a ticket' })
  addMessage(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body() data: { message: string; attachments?: any[] },
  ) {
    return this.supportService.addMessage(userId, id, data);
  }

  @Put('support/tickets/:id/close')
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: 'Close a ticket' })
  closeTicket(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.supportService.closeTicket(userId, id);
  }

  @Get('admin/support/tickets')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'SUPPORT')
  @ApiOperation({ summary: 'List all tickets (admin)' })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'priority', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  adminListTickets(
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.supportService.adminListTickets({ status, priority, page, limit });
  }

  @Put('admin/support/tickets/:id/assign')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'SUPPORT')
  @ApiOperation({ summary: 'Assign a ticket (admin)' })
  assignTicket(@Param('id') id: string, @Body() body: { assignedTo: string }) {
    return this.supportService.assignTicket(id, body.assignedTo);
  }

  @Put('admin/support/tickets/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'SUPPORT')
  @ApiOperation({ summary: 'Update ticket status (admin)' })
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.supportService.updateStatus(id, body.status);
  }
}
