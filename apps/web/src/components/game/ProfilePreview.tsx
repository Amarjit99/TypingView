'use client';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getInitials } from '@/lib/utils';
import { Sword, Zap, Target, Skull } from 'lucide-react';

interface BannerItem {
  id: string;
  name: string;
  gradient: string | null;
  imageUrl: string | null;
}

interface FrameItem {
  id: string;
  name: string;
  borderColor: string | null;
  borderStyle: string;
  glowColor: string | null;
}

interface ProfilePreviewProps {
  username?: string;
  displayName?: string;
  avatarUrl?: string | null;
  level?: number;
  characterClass?: string;
  banner: BannerItem | null;
  frame: FrameItem | null;
  className?: string;
}

const classIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  KEYBOARD_KNIGHT: Sword,
  SPEED_SORCERER: Zap,
  ACCURACY_ARCHER: Target,
  COMBO_NINJA: Skull,
};

const classLabels: Record<string, string> = {
  KEYBOARD_KNIGHT: 'Keyboard Knight',
  SPEED_SORCERER: 'Speed Sorcerer',
  ACCURACY_ARCHER: 'Accuracy Archer',
  COMBO_NINJA: 'Combo Ninja',
};

export function ProfilePreview({
  username,
  displayName,
  avatarUrl,
  level = 1,
  characterClass = 'KEYBOARD_KNIGHT',
  banner,
  frame,
  className = '',
}: ProfilePreviewProps) {
  const ClsIcon = classIcons[characterClass] || Sword;
  const clsLabel = classLabels[characterClass] || 'Keyboard Knight';

  const frameStyle: React.CSSProperties = {};
  if (frame) {
    if (frame.borderColor) {
      frameStyle.borderColor = frame.borderColor;
    }
    if (frame.borderStyle === 'glowing') {
      frameStyle.boxShadow = `0 0 20px ${frame.glowColor || frame.borderColor || '#00d4ff'}`;
    }
    if (frame.borderStyle === 'dashed') {
      frameStyle.borderStyle = 'dashed';
    } else if (frame.borderStyle === 'double') {
      frameStyle.borderStyle = 'double';
    } else if (frame.borderStyle !== 'glowing') {
      frameStyle.borderStyle = 'solid';
    }
    if (frame.glowColor && frame.borderStyle !== 'glowing') {
      frameStyle.boxShadow = `0 0 12px ${frame.glowColor}`;
    }
  }

  const bannerStyle: React.CSSProperties = {};
  if (banner) {
    if (banner.gradient) {
      bannerStyle.background = banner.gradient;
    } else {
      bannerStyle.background = 'linear-gradient(135deg, #1a1a2e, #16213e)';
    }
  } else {
    bannerStyle.background = 'linear-gradient(135deg, #1a1a2e, #16213e)';
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl ${className}`}
      style={bannerStyle}
    >
      <div className="flex items-center gap-4 p-5">
        <div className="relative shrink-0" style={frameStyle}>
          <Avatar
            className="h-16 w-16 border-2"
            style={{
              borderColor: frame?.borderColor || 'rgba(255,255,255,0.1)',
            }}
          >
            <AvatarImage src={avatarUrl || undefined} alt={displayName || username || 'User'} />
            <AvatarFallback className="text-lg font-bold bg-gradient-to-br from-[#00d4ff] to-[#7c3aed] text-white">
              {getInitials(displayName || username || 'U')}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-br from-[#ffd700] to-[#ff8c00] flex items-center justify-center text-[9px] font-bold text-black shadow-lg">
            {level}
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold truncate text-white drop-shadow-lg">
            {displayName || username || 'User'}
          </p>
          <p className="text-xs text-white/70 truncate">@{username || 'username'}</p>
          <Badge variant="outline" className="mt-1.5 bg-black/20 border-white/20 text-[10px] text-white gap-1">
            <ClsIcon className="h-3 w-3" />
            {clsLabel}
          </Badge>
        </div>
      </div>
    </div>
  );
}
