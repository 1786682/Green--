import React from 'react';
import { POP_PALETTE } from '../types/expense';

export const AmbientClashBackground: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden transition-colors duration-300 ${
        isDark ? 'bg-[#07080D]' : 'bg-[#EDF1F7]'
      }`}
    >
      {/* Calm ambient light pools for 135-degree glass refraction */}
      <div
        className="absolute rounded-full blur-[80px]"
        style={{
          width: '320px',
          height: '320px',
          left: '-80px',
          top: '-40px',
          backgroundColor: POP_PALETTE.emerald,
          opacity: isDark ? 0.24 : 0.22,
        }}
      />
      <div
        className="absolute rounded-full blur-[88px]"
        style={{
          width: '300px',
          height: '300px',
          right: '-80px',
          top: '60px',
          backgroundColor: POP_PALETTE.cobalt,
          opacity: isDark ? 0.26 : 0.20,
        }}
      />
      <div
        className="absolute rounded-full blur-[88px]"
        style={{
          width: '280px',
          height: '280px',
          left: '-70px',
          bottom: '40px',
          backgroundColor: POP_PALETTE.purple,
          opacity: isDark ? 0.20 : 0.16,
        }}
      />
      <div
        className="absolute rounded-full blur-[80px]"
        style={{
          width: '260px',
          height: '260px',
          right: '-60px',
          bottom: '-20px',
          backgroundColor: POP_PALETTE.lime,
          opacity: isDark ? 0.14 : 0.20,
        }}
      />

      {/* Crisp 14px Square Pixel Grid Overlay */}
      <div
        className={`absolute inset-0 ${
          isDark ? 'pixel-grid-dark' : 'pixel-grid-light'
        }`}
      />
    </div>
  );
};

export const PixelCornerBracket: React.FC<{
  color: string;
  position: 'top-left' | 'bottom-right';
}> = ({ color, position }) => {
  const isTopLeft = position === 'top-left';
  return (
    <svg
      width="8"
      height="8"
      viewBox="0 0 8 8"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute ${
        isTopLeft ? 'left-0 top-0' : 'bottom-0 right-0'
      }`}
    >
      {isTopLeft ? (
        <path
          d="M0 8 L0 0 L8 0"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="square"
        />
      ) : (
        <path
          d="M8 0 L8 8 L0 8"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="square"
        />
      )}
    </svg>
  );
};

export const PopCubeLogo: React.FC = () => {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-white/25 bg-[#0B0D14]">
      <div className="grid grid-cols-2 gap-[2px]">
        <div className="h-[9px] w-[9px]" style={{ backgroundColor: POP_PALETTE.lime }} />
        <div className="h-[9px] w-[9px]" style={{ backgroundColor: POP_PALETTE.cobalt }} />
        <div className="h-[9px] w-[9px]" style={{ backgroundColor: POP_PALETTE.vermilion }} />
        <div className="h-[9px] w-[9px]" style={{ backgroundColor: POP_PALETTE.yellow }} />
      </div>
    </div>
  );
};

export const DiagonalGlassCard: React.FC<{
  isDark: boolean;
  className?: string;
  highlightBorder?: string;
  children: React.ReactNode;
}> = ({ isDark, className = '', highlightBorder, children }) => {
  return (
    <div
      className={`${
        isDark ? 'diagonal-glass-dark' : 'diagonal-glass-light'
      } ${className}`}
      style={
        highlightBorder
          ? {
              borderColor: highlightBorder,
              borderWidth: '1.5px',
            }
          : undefined
      }
    >
      {children}
    </div>
  );
};
