import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiAnalysisController } from './controllers/ai-analysis.controller';
import { AiAnalysisService } from './services/ai-analysis.service';

@Module({
  controllers: [AiController, AiAnalysisController],
  providers: [AiService, AiAnalysisService],
  exports: [AiService, AiAnalysisService],
})
export class AiModule {}
