import { useState } from 'react';

export function Avatar({ name, src, size = 40 }: { name: string; src?: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src && !broken) {
    return (
      <img
        key={src}
        src={src}
        alt={name}
        style={{ width: size, height: size }}
        className="rounded-full object-cover border-2 border-lavender-light bg-lavender-light"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full bg-lavender-light text-lavender-dark font-bold flex items-center justify-center border-2 border-white shadow-sm"
    >
      <span style={{ fontSize: size * 0.34 }}>{initials || '💜'}</span>
    </div>
  );
}
