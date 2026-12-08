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
      {/* Soft multi-color ambient light pools */}
      <div
        className="absolute rounded-full blur-[64px]"
        style={{
          width: '280px',
          height: '280px',
          left: '-40px',
          top: '20px',
          backgroundColor: POP_PALETTE.emerald,
          opacity: isDark ? 0.42 : 0.38,
        }}
      />
      <div
        className="absolute rounded-full blur-[68px]"
        style={{
          width: '270px',
          height: '270px',
          right: '-30px',
          top: '80px',
          backgroundColor: POP_PALETTE.cobalt,
          opacity: isDark ? 0.45 : 0.34,
        }}
      />
      <div
        className="absolute rounded-full blur-[62px]"
        style={{
          width: '240px',
          height: '240px',
          right: '-20px',
          top: '48%',
          backgroundColor: POP_PALETTE.vermilion,
          opacity: isDark ? 0.34 : 0.28,
        }}
      />
      <div
        className="absolute rounded-full blur-[68px]"
        style={{
          width: '260px',
          height: '260px',
          left: '-30px',
          bottom: '80px',
          backgroundColor: POP_PALETTE.purple,
          opacity: isDark ? 0.36 : 0.26,
        }}
      />
      <div
        className="absolute rounded-full blur-[58px]"
        style={{
          width: '220px',
          height: '220px',
          left: '50%',
          bottom: '-20px',
          backgroundColor: POP_PALETTE.lime,
          opacity: isDark ? 0.24 : 0.35,
        }}
      />

      {/* Crisp geometric color-block squares refracting beneath diagonal glass */}
      <div
        className="absolute rounded-[4px]"
        style={{
          width: '82px',
          height: '82px',
          right: '24px',
          top: '115px',
          backgroundColor: POP_PALETTE.vermilion,
          opacity: isDark ? 0.38 : 0.34,
        }}
      />
      <div
        className="absolute rounded-[4px]"
        style={{
          width: '96px',
          height: '64px',
          left: '22px',
          top: '45%',
          backgroundColor: POP_PALETTE.cobalt,
          opacity: isDark ? 0.42 : 0.34,
        }}
      />
      <div
        className="absolute rounded-[4px]"
        style={{
          width: '92px',
          height: '92px',
          right: '28px',
          bottom: '18%',
          backgroundColor: POP_PALETTE.lime,
          opacity: isDark ? 0.28 : 0.38,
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
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-white/30 bg-[#0B0D14]">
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
