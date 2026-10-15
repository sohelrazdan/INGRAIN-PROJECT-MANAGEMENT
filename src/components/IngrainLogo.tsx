import React from 'react';

interface IngrainLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'light' | 'dark';
  showSubtitle?: boolean;
}

export const IngrainLogo: React.FC<IngrainLogoProps> = ({
  className = '',
  size = 'md',
  variant = 'light',
  showSubtitle = true,
}) => {
  const textColor = variant === 'dark' ? 'text-white' : 'text-[#34383B]';
  const subTextColor = variant === 'dark' ? 'text-gray-300' : 'text-[#646A6E]';

  const heights = {
    sm: 'h-8',
    md: 'h-11',
    lg: 'h-16',
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-3xl',
  };

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Official INGRAIN geometric architectural emblem */}
      <div className={`relative flex items-center justify-center shrink-0 ${heights[size]} aspect-square`}>
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full drop-shadow-sm"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Architectural structural grid base */}
          <rect x="8" y="8" width="84" height="84" rx="8" fill="#34383B" />
          {/* Isometric faceted geometric shapes embodying structure & urban design */}
          <path
            d="M20 28L50 14L80 28V72L50 86L20 72V28Z"
            stroke="#FF7900"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Internal structural crossbeams representing INGRAIN architecture & engineering */}
          <path
            d="M50 14V86M20 28L80 72M80 28L20 72"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeOpacity="0.85"
            strokeLinecap="round"
          />
          {/* Central orange focal core */}
          <circle cx="50" cy="50" r="10" fill="#FF7900" />
          <circle cx="50" cy="50" r="4" fill="#FFFFFF" />
        </svg>
      </div>

      {/* Brand Wordmark */}
      <div className="flex flex-col justify-center leading-tight">
        <div className="flex items-baseline">
          <span className={`font-black tracking-widest ${textSizes[size]} ${textColor} font-sans uppercase`}>
            IN
          </span>
          <span className={`font-black tracking-widest ${textSizes[size]} text-[#FF7900] font-sans uppercase`}>
            GRAIN
          </span>
        </div>
        {showSubtitle && (
          <span className={`text-[9px] sm:text-[10px] tracking-[0.25em] font-medium uppercase ${subTextColor}`}>
            Architects • Planners
          </span>
        )}
      </div>
    </div>
  );
};
