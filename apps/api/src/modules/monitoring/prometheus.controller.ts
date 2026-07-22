import { Controller, Get, Res } from '@nestjs/common';
import { PrometheusController as BasePrometheusController } from '@willsoto/nestjs-prometheus';
import { Response } from 'express';
import { register } from 'prom-client';

@Controller('metrics')
export class PrometheusController extends BasePrometheusController {
  @Get()
  async index(@Res() response: Response): Promise<void> {
    const metrics = await register.metrics();
    response.setHeader('Content-Type', register.contentType);
    response.end(metrics);
  }
}
