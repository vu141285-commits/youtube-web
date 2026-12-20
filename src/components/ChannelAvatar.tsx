const AVATAR_PALETTE = [
  '#E53935',
  '#D81B60',
  '#8E24AA',
  '#5E35B1',
  '#3949AB',
  '#1E88E5',
  '#00897B',
  '#43A047',
  '#FB8C00',
  '#6D4C41',
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function ChannelAvatar({
  name,
  size = 36,
  className = '',
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const clean = name.trim() || 'YT';
  const color = AVATAR_PALETTE[hashName(clean) % AVATAR_PALETTE.length];
  const initial = clean
    .replace(/[^A-Za-zÀ-ỹ0-9 ]/g, '')
    .trim()
    .charAt(0)
    .toUpperCase() || 'Y';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        fontSize: Math.max(11, Math.round(size * 0.42)),
      }}
    >
      {initial}
    </span>
  );
}
