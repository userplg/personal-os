import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styled, { css } from 'styled-components';

type Variant = 'primary' | 'gym' | 'tinted' | 'plain' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'md' | 'lg';
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <Base type={type} $variant={variant} $size={size} $fullWidth={fullWidth} {...props}>
      {children}
    </Base>
  );
}

const Base = styled.button<{ $variant: Variant; $size: 'md' | 'lg'; $fullWidth: boolean }>`
  ${({ theme, $variant, $size, $fullWidth }) => css`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.space[2]};
    width: ${$fullWidth ? '100%' : 'auto'};
    min-height: ${$size === 'lg' ? '56px' : '46px'};
    padding: 0 ${theme.space[5]};
    border: 0;
    border-radius: ${$size === 'lg' ? theme.radii.lg : theme.radii.md};
    font-size: ${$size === 'lg' ? theme.font.callout : theme.font.subheadline};
    font-weight: 700;
    transition:
      opacity ${theme.motion.fast} ${theme.motion.ease},
      transform ${theme.motion.fast} ${theme.motion.ease};

    &:active:not(:disabled) {
      opacity: 0.8;
      transform: scale(0.98);
    }

    &:disabled {
      opacity: 0.4;
      cursor: default;
    }

    ${
      $variant === 'primary' &&
      css`
        background: ${theme.gradients.accent};
        color: #fff;
        box-shadow: ${theme.shadows.glowAccent};
      `
    }

    ${
      $variant === 'gym' &&
      css`
        background: ${theme.gradients.gym};
        color: #fff;
        box-shadow: ${theme.shadows.glowGym};
      `
    }

    ${
      $variant === 'tinted' &&
      css`
        background: ${theme.colors.accentSoft};
        color: ${theme.colors.accent};
      `
    }

    ${
      $variant === 'plain' &&
      css`
        background: transparent;
        color: ${theme.colors.accent};
      `
    }

    ${
      $variant === 'danger' &&
      css`
        background: ${theme.colors.dangerSoft};
        color: ${theme.colors.danger};
      `
    }
  `}
`;
