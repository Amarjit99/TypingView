import { Controller, Get, Post, Body, Param, Query, UseGuards, Res, NotFoundException } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { CertificatesService } from './certificates.service';
import { CertificatePdfService } from './certificate-pdf.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CertificateLevel } from '@typingmaster/types';

@ApiTags('Certificates')
@Controller('certificates')
export class CertificatesController {
  constructor(
    private readonly certificatesService: CertificatesService,
    private readonly certificatePdfService: CertificatePdfService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List my certificates' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(@CurrentUser('id') userId: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.certificatesService.findAll(userId, page ? +page : 1, limit ? +limit : 20);
  }

  @Get('eligibility')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check certificate eligibility' })
  checkEligibility(@CurrentUser('id') userId: string) {
    return this.certificatesService.checkEligibility(userId);
  }

  @Get('level/:level')
  @ApiOperation({ summary: 'Get certificates by level' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getByLevel(@Param('level') level: CertificateLevel, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.certificatesService.getByLevel(level, page ? +page : 1, limit ? +limit : 20);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get certificate details' })
  findOne(@Param('id') id: string) {
    return this.certificatesService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a certificate' })
  create(
    @CurrentUser('id') userId: string,
    @Body('title') title: string,
    @Body('description') description: string,
    @Body('level') level: CertificateLevel,
    @Body('metadata') metadata: Record<string, unknown>,
  ) {
    return this.certificatesService.create(userId, title, description, level, metadata);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download certificate as PDF' })
  async download(@Param('id') id: string, @Res() res: Response) {
    const certificate = await this.certificatesService.findOne(id);
    if (certificate.isRevoked) {
      throw new NotFoundException('Certificate has been revoked');
    }

    const metadata = (certificate.metadata ?? {}) as Record<string, any>;

    const pdf = await this.certificatePdfService.generateCertificate({
      userName: certificate.user?.displayName ?? certificate.user?.username ?? 'User',
      courseName: certificate.title,
      completionDate: certificate.issuedAt,
      finalWpm: metadata.finalWpm ?? 0,
      finalAccuracy: metadata.finalAccuracy ?? 0,
      certificateId: certificate.id,
      hoursSpent: metadata.hoursSpent ?? 0,
      lessonsCompleted: metadata.lessonsCompleted ?? 0,
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="certificate-${id}.pdf"`,
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  @Post(':id/revoke')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke a certificate' })
  revoke(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.certificatesService.revoke(id, userId);
  }
}
