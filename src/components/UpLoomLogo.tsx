import React from 'react';

interface UpLoomLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  variant?: 'full' | 'symbol-only' | 'wordmark-only';
  inverted?: boolean;
}

export const UpLoomLogo: React.FC<UpLoomLogoProps> = ({
  className = '',
  size = 'md',
  showTagline = false,
  variant = 'full',
  inverted = false,
}) => {
  const sizeMap = {
    sm: { full: 'h-6 w-auto', symbol: 'h-6 w-auto', wordmark: 'h-5 w-auto' },
    md: { full: 'h-8 sm:h-9 w-auto', symbol: 'h-8 w-auto', wordmark: 'h-7 w-auto' },
    lg: { full: 'h-10 sm:h-11 w-auto', symbol: 'h-10 w-auto', wordmark: 'h-9 w-auto' },
    xl: { full: 'h-14 w-auto', symbol: 'h-14 w-auto', wordmark: 'h-12 w-auto' },
  };

  const currentSize = sizeMap[size];

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      {variant === 'full' ? (
        <div className="flex flex-col min-w-0">
          <img
            src={inverted ? '/uploom-main-logo-white.png' : '/uploom-main-logo.png'}
            alt="UpLoom"
            className={`${currentSize.full} object-contain transition-transform duration-200 hover:scale-[1.02]`}
            loading="eager"
          />
          {showTagline && (
            <span
              className={`font-mono text-[9px] tracking-wider uppercase font-medium ${
                inverted ? 'text-gray-300' : 'text-gray-500'
              } mt-0.5 truncate`}
            >
              Weaving smart solutions
            </span>
          )}
        </div>
      ) : variant === 'symbol-only' ? (
        <img
          src={inverted ? '/uploom-symbol-white.png' : '/uploom-symbol.png'}
          alt="UpLoom Emblem"
          className={`${currentSize.symbol} object-contain`}
          loading="eager"
        />
      ) : (
        <img
          src={inverted ? '/uploom-wordmark-white.png' : '/uploom-wordmark.png'}
          alt="UpLoom"
          className={`${currentSize.wordmark} object-contain`}
          loading="eager"
        />
      )}
    </div>
  );
};
