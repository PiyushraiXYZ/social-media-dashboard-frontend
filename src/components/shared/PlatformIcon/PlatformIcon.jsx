import { Facebook, Instagram, Linkedin } from 'lucide-react';

const map = { facebook: Facebook, instagram: Instagram, linkedin: Linkedin };

export function PlatformIcon({ platform, size = 14, className = '' }) {
  const normalizedPlatform = String(platform || '').trim().toLowerCase();
  const Icon = map[normalizedPlatform] || Facebook;
  return <Icon size={size} className={className} />;
}
