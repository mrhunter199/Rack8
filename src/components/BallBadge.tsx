import React from 'react';
import type { BallType } from '../types';

interface IconProps {
  size?: number;
  className?: string;
}

export const EightBallIcon: React.FC<IconProps> = ({ size = 28, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <circle cx="16" cy="16" r="15" fill="#18201D" stroke="#36443F" strokeWidth="1.25" />
    <circle cx="16" cy="16" r="7.2" fill="#FFFFFF" />
    <text
      x="16"
      y="19.7"
      textAnchor="middle"
      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      fontWeight="800"
      fontSize="10.8"
      fill="#18201D"
    >
      8
    </text>
  </svg>
);

export const SolidsBallIcon: React.FC<IconProps & { number?: number }> = ({
  size = 24,
  number = 3,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    <circle
      cx="16"
      cy="16"
      r="14.75"
      fill={number === 1 ? '#D99B1E' : '#C82829'}
      stroke={number === 1 ? '#B07B11' : '#A31D1E'}
      strokeWidth="1"
    />
    <circle cx="16" cy="16" r="6.8" fill="#FFFFFF" />
    <text
      x="16"
      y="19.4"
      textAnchor="middle"
      fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
      fontWeight="800"
      fontSize="9.6"
      fill="#18201D"
    >
      {number}
    </text>
  </svg>
);

export const StripesBallIcon: React.FC<IconProps & { number?: number }> = ({
  size = 24,
  number = 11,
  className = '',
}) => {
  const clipId = React.useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="16" cy="16" r="14.75" />
        </clipPath>
      </defs>
      <circle cx="16" cy="16" r="14.75" fill="#FFFFFF" stroke="#C7C2B4" strokeWidth="1" />
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="7.5" width="32" height="17" fill="#D97706" />
      </g>
      <circle cx="16" cy="16" r="14.75" fill="none" stroke="#B8B2A3" strokeWidth="1" />
      <circle cx="16" cy="16" r="6.8" fill="#FFFFFF" />
      <text
        x="16"
        y="19.2"
        textAnchor="middle"
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        fontWeight="800"
        fontSize="8.6"
        fill="#18201D"
      >
        {number}
      </text>
    </svg>
  );
};

interface BallLabelProps {
  ballType: BallType;
  label: string;
  size?: number;
  className?: string;
}

export const BallLabel: React.FC<BallLabelProps> = ({
  ballType,
  label,
  size = 18,
  className = '',
}) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${className}`}>
    {ballType === 'solids' ? (
      <SolidsBallIcon size={size} number={3} />
    ) : (
      <StripesBallIcon size={size} number={11} />
    )}
    <span>{label}</span>
  </span>
);
