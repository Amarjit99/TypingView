import { Module } from '@nestjs/common';
import { BossController } from './controllers/boss.controller';
import { DailyRewardController } from './controllers/daily-reward.controller';
import { DailyChallengeController } from './controllers/daily-challenge.controller';
import { MiniGameController } from './controllers/mini-game.controller';
import { BattlePassController } from './controllers/battle-pass.controller';
import { LeagueController } from './controllers/league.controller';
import { SocialController } from './controllers/social.controller';
import { GameSettingsController } from './controllers/game-settings.controller';
import { StoryAdventureController } from './controllers/story-adventure.controller';
import { StoryCreatorController } from './controllers/story-creator.controller';
import { TradeController } from './controllers/trade.controller';
import { ReferralController } from './controllers/referral.controller';
import { TournamentController } from './controllers/tournament.controller';
import { GuildController } from './controllers/guild.controller';
import { ProfileCustomizationController } from './controllers/profile-customization.controller';
import { TournamentService } from './services/tournament.service';
import { ProfileCustomizationService } from './services/profile-customization.service';
import { BossService } from './services/boss.service';
import { DailyRewardService } from './services/daily-reward.service';
import { DailyChallengeService } from './services/daily-challenge.service';
import { MiniGameService } from './services/mini-game.service';
import { BattlePassService } from './services/battle-pass.service';
import { LeagueService } from './services/league.service';
import { FriendChallengeService } from './services/friend-challenge.service';
import { GiftService } from './services/gift.service';
import { GameSettingsService } from './services/game-settings.service';
import { StoryAdventureService } from './services/story-adventure.service';
import { StoryCreatorService } from './services/story-creator.service';
import { TradeService } from './services/trade.service';
import { ReferralService } from './services/referral.service';
import { GuildService } from './services/guild.service';

@Module({
  controllers: [BossController, DailyRewardController, DailyChallengeController, MiniGameController, BattlePassController, LeagueController, SocialController, GameSettingsController, StoryAdventureController, StoryCreatorController, TradeController, TournamentController, GuildController, ProfileCustomizationController],
  providers: [BossService, DailyRewardService, DailyChallengeService, MiniGameService, BattlePassService, LeagueService, FriendChallengeService, GiftService, GameSettingsService, StoryAdventureService, StoryCreatorService, TradeService, TournamentService, GuildService, ProfileCustomizationService],
  exports: [BossService, DailyRewardService, DailyChallengeService, MiniGameService, BattlePassService, LeagueService, FriendChallengeService, GiftService, GameSettingsService, StoryAdventureService, StoryCreatorService, TradeService, TournamentService, GuildService, ProfileCustomizationService],
})
export class GameModule {}