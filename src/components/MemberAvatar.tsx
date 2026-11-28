'use client';

import { useEffect, useState } from 'react';
import { getMemberPreposition, PALETTES, resolveThemeAccent } from '@/lib/themes';
import type { PublicMember } from '@/lib/types';

interface MemberAvatarProps {
  member: PublicMember;
  sizeClass?: string;
  textSizeClass?: string;
  ringColor?: string;
}

export function MemberAvatar({
  member,
  sizeClass = 'h-12 w-12',
  textSizeClass = 'text-xl',
  ringColor,
}: MemberAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [member.avatarUrl]);

  const palette = PALETTES[member.theme.palette] ?? PALETTES['noite-astral'];
  const accent = resolveThemeAccent(member.theme);

  const showImage = Boolean(member.avatarUrl) && !imgFailed;

  return (
    <div
      className={`${sizeClass} relative shrink-0 overflow-hidden rounded-2xl flex items-center justify-center font-bold select-none shadow-sm`}
      style={{
        background: showImage
          ? palette.surfaceMutedBg
          : `linear-gradient(135deg, ${accent.hex}33 0%, ${accent.hex}88 100%)`,
        border: `2px solid ${ringColor ?? accent.hex}`,
        color: palette.textPrimary,
      }}
    >
      {showImage ? (
        <img
          src={member.avatarUrl}
          alt={`Avatar ${getMemberPreposition(member.id)} ${member.name}`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className={textSizeClass} aria-hidden="true">
          {member.avatarEmoji || member.name.charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}
