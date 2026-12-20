import { useState } from 'react';
import { Zap } from 'lucide-react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-9 h-9',
  md: 'w-11 h-11',
  lg: 'w-20 h-20',
  xl: 'w-44 h-44 sm:w-52 sm:h-52',
};

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${SIZE_MAP[size]} rounded-xl bg-gradient-to-br from-[#FF7900] to-[#B84A00] flex items-center justify-center shrink-0 ${className}`}
        aria-label="ORAGE BOOST Logo"
      >
        <Zap className="w-1/2 h-1/2 text-[#0A0A0A]" strokeWidth={2.5} />
      </div>
    );
  }

  return (
    <img
      src="/assets/aistudio/image_9479c680.png"
      alt="ORAGE BOOST"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_MAP[size]} rounded-xl object-cover shrink-0 select-none ${className}`}
    />
  );
}
