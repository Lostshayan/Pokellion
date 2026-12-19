'use client';

import React, { useState } from 'react';
import { getAnimatedSpriteUrl, getArtworkUrl } from '@/lib/pokemon-db';

interface PokemonSpriteProps {
  id: number;
  name: string;
  className?: string;
  style?: React.CSSProperties;
  /** Official artwork PNGs match the painted watercolor route style by default. */
  animated?: boolean;
}

export function PokemonSprite({
  id,
  name,
  className = '',
  style,
  animated = false,
}: PokemonSpriteProps) {
  const [fallback, setFallback] = useState(false);
  const src =
    animated && !fallback ? getAnimatedSpriteUrl(id) : getArtworkUrl(id);

  return (
    <img
      src={src}
      alt={name}
      onError={() => {
        if (!fallback) setFallback(true);
      }}
      className={className}
      style={style}
    />
  );
}
