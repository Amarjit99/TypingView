import { PrismaClient } from '@typingmaster/database';

const prisma = new PrismaClient();

interface RewardDef {
  tier: number;
  type: string;
  name: string;
  amount?: number;
  refId?: string;
  rarity?: string;
}

function generateFreeRewards(): RewardDef[] {
  const rewards: RewardDef[] = [];
  const skinNames = [
    'Steel Keys', 'Carbon Frame', 'Blue Spark', 'Frosted Glass', 'Midnight Oil',
    'Rusty Springs', 'Ivory Touch', 'Shadow Keys', 'Ocean Breeze', 'Crimson Tide',
  ];

  for (let tier = 1; tier <= 50; tier++) {
    if (tier % 10 === 0) {
      const skinIndex = Math.floor(tier / 10) - 1;
      rewards.push({
        tier,
        type: 'SKIN',
        name: skinNames[skinIndex] || `Skin Tier ${tier}`,
        rarity: tier === 50 ? 'LEGENDARY' : tier >= 30 ? 'EPIC' : 'RARE',
      });
    } else if (tier % 5 === 0) {
      rewards.push({
        tier,
        type: 'XP',
        name: 'XP Boost',
        amount: 200,
      });
    } else if (tier % 3 === 0) {
      rewards.push({
        tier,
        type: 'GOLD',
        name: 'Gold Pack',
        amount: 50 + tier * 5,
      });
    } else {
      rewards.push({
        tier,
        type: 'GOLD',
        name: 'Gold Coins',
        amount: 25 + tier * 2,
      });
    }
  }
  return rewards;
}

function generatePremiumRewards(): RewardDef[] {
  const rewards: RewardDef[] = [];
  const skinNames = [
    'Neon Glow', 'Dragon Scale', 'Phoenix Wing', 'Cyber Punk', 'Royal Gold',
    'Ice Crystal', 'Lava Flow', 'Storm Cloud', 'Star Dust', 'Dark Matter',
  ];
  const powerUpNames = [
    'Time Freeze x2', 'Double XP x2', 'Shield x2', 'Score Multiplier x2', 'Heal x2',
    'Combo Boost x2', 'Ghost Mode x2', 'Slow Motion x2', 'Critical Hit x2', 'Ultimate x2',
  ];

  for (let tier = 1; tier <= 50; tier++) {
    if (tier === 50) {
      rewards.push({
        tier,
        type: 'SKIN',
        name: 'Legendary: Dragon Keyboard',
        rarity: 'LEGENDARY',
      });
    } else if (tier % 10 === 0) {
      const skinIndex = Math.floor(tier / 10) - 1;
      rewards.push({
        tier,
        type: 'SKIN',
        name: skinNames[skinIndex] || `Premium Skin ${tier}`,
        rarity: 'EPIC',
      });
    } else if (tier % 7 === 0) {
      const puIndex = Math.floor(tier / 7) - 1;
      rewards.push({
        tier,
        type: 'POWER_UP',
        name: powerUpNames[puIndex] || `Power-up ${tier}`,
        amount: 2,
        rarity: 'RARE',
      });
    } else if (tier % 5 === 0) {
      rewards.push({
        tier,
        type: 'GEMS',
        name: 'Gem Cache',
        amount: 30 + tier,
        rarity: 'RARE',
      });
    } else if (tier % 3 === 0) {
      rewards.push({
        tier,
        type: 'GEMS',
        name: 'Gem Pouch',
        amount: 15 + tier,
        rarity: 'UNCOMMON',
      });
    } else {
      rewards.push({
        tier,
        type: 'GOLD',
        name: 'Premium Gold',
        amount: 75 + tier * 5,
        rarity: 'UNCOMMON',
      });
    }
  }
  return rewards;
}

async function seed() {
  console.log('Seeding battle pass...');

  const existing = await prisma.battlePassSeason.findFirst({
    where: { name: 'Keyboard Warriors' },
  });

  if (existing) {
    console.log('Battle pass season already exists, skipping.');
    return;
  }

  const now = new Date();
  const endDate = new Date(now);
  endDate.setDate(endDate.getDate() + 30);

  const season = await prisma.battlePassSeason.create({
    data: {
      name: 'Keyboard Warriors',
      description: 'Season 1: Rise through the ranks! Complete typing challenges to earn XP, unlock tiers, and claim exclusive rewards. Purchase the Premium Pass for even more legendary loot!',
      startDate: now,
      endDate,
      isActive: true,
      tierCount: 50,
      priceGems: 500,
      freeRewards: generateFreeRewards(),
      premiumRewards: generatePremiumRewards(),
    },
  });

  console.log(`Created battle pass season: ${season.name} (${season.id})`);
  console.log(`  Free rewards: ${(season.freeRewards as any[]).length} tiers`);
  console.log(`  Premium rewards: ${(season.premiumRewards as any[]).length} tiers`);
  console.log(`  Ends: ${endDate.toISOString()}`);
}

seed()
  .catch((e) => {
    console.error('Battle pass seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
