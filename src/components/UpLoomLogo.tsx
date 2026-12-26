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
    sm: { symbol: 'h-6 w-auto', wordmark: 'h-5 w-auto' },
    md: { symbol: 'h-8 w-auto', wordmark: 'h-7 w-auto' },
    lg: { symbol: 'h-10 w-auto', wordmark: 'h-9 w-auto' },
    xl: { symbol: 'h-14 w-auto', wordmark: 'h-12 w-auto' },
  };

  const currentSize = sizeMap[size];

  return (
    <div className={`inline-flex items-center gap-2.5 select-none shrink-0 ${className}`}>
      {/* Standalone Stylized U Logo Emblem */}
      {variant !== 'wordmark-only' && (
        <div className="relative flex items-center justify-center shrink-0">
          <img
            src="/uploom-symbol.png"
            alt="UpLoom Emblem"
            className={`${currentSize.symbol} object-contain transition-transform duration-300 hover:scale-105`}
            loading="eager"
          />
        </div>
      )}

      {/* UpLoom Wordmark */}
      {variant !== 'symbol-only' && (
        <div className="flex flex-col shrink-0">
          <div className="flex items-center shrink-0">
            <img
              src="/uploom-wordmark.png"
              alt="UpLoom"
              className={`${currentSize.wordmark} max-w-[140px] sm:max-w-none w-auto shrink-0 object-contain ${
                inverted ? 'brightness-0 invert' : ''
              }`}
              loading="eager"
            />
          </div>
          {showTagline && (
            <span
              className={`font-mono text-[9px] tracking-wider uppercase font-medium ${
                inverted ? 'text-gray-300' : 'text-gray-500'
              } -mt-0.5 truncate`}
            >
              Weaving smart solutions
            </span>
          )}
        </div>
      )}
    </div>
  );
};
