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
    sm: { symbol: 'h-6 w-auto', wordmark: 'h-5', text: 'text-sm' },
    md: { symbol: 'h-8 w-auto', wordmark: 'h-7', text: 'text-base' },
    lg: { symbol: 'h-10 w-auto', wordmark: 'h-9', text: 'text-lg' },
    xl: { symbol: 'h-14 w-auto', wordmark: 'h-12', text: 'text-xl' },
  };

  const currentSize = sizeMap[size];

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {/* Standalone Stylized U Logo Emblem */}
      {variant !== 'wordmark-only' && (
        <div className="relative flex items-center justify-center shrink-0">
          <img
            src="/uploom-symbol.png"
            alt="UpLoom Emblem"
            className={`${currentSize.symbol} object-contain transition-transform duration-300 hover:scale-105`}
            loading="eager"
            onError={(e) => {
              // Vector SVG fallback if PNG is ever unreachable
              const target = e.currentTarget;
              target.style.display = 'none';
            }}
          />
        </div>
      )}

      {/* UpLoom Wordmark */}
      {variant !== 'symbol-only' && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center">
            <img
              src="/uploom-wordmark.png"
              alt="UpLoom"
              className={`${currentSize.wordmark} max-w-[120px] sm:max-w-none w-auto object-contain ${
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
