import type { ReactNode } from 'react';
import styled, { css } from 'styled-components';
import { CheckIcon, XIcon } from '@/ui';

interface CheckRowProps {
  label: string;
  /** Amount on the right, e.g. "500 g". */
  amount?: string;
  /** Second line, e.g. which recipes need it. */
  subtitle?: ReactNode;
  checked: boolean;
  onToggle: () => void;
  /** Shows a remove button (hand-added items). */
  onRemove?: () => void;
}

/** A shopping-list line you tick off; ticked lines fade and are struck through. */
export function CheckRow({ label, amount, subtitle, checked, onToggle, onRemove }: CheckRowProps) {
  return (
    <Row $checked={checked}>
      <ToggleArea
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={amount ? `${label}, ${amount}` : label}
        onClick={onToggle}
      >
        <Circle $checked={checked}>{checked && <CheckIcon size={14} />}</Circle>
        <Text>
          <Label>{label}</Label>
          {subtitle && <Subtitle>{subtitle}</Subtitle>}
        </Text>
        {amount && <Amount>{amount}</Amount>}
      </ToggleArea>
      {onRemove && (
        <RemoveButton type="button" aria-label={`Remove ${label}`} onClick={onRemove}>
          <XIcon size={16} />
        </RemoveButton>
      )}
    </Row>
  );
}

const Row = styled.div<{ $checked: boolean }>`
  ${({ theme, $checked }) => css`
    position: relative;
    display: flex;
    align-items: center;
    opacity: ${$checked ? 0.5 : 1};
    transition: opacity ${theme.motion.medium} ${theme.motion.ease};

    &:not(:last-child)::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: 52px;
      height: 0.5px;
      background: ${theme.colors.separator};
    }
  `}
`;

const ToggleArea = styled.button`
  ${({ theme }) => css`
    display: flex;
    flex: 1;
    align-items: center;
    gap: ${theme.space[3]};
    min-width: 0;
    min-height: ${theme.layout.rowMinHeight};
    padding: 10px ${theme.space[4]};
    border: 0;
    background: transparent;
    text-align: left;

    &:active {
      background: ${theme.colors.fill};
    }
  `}
`;

const Circle = styled.span<{ $checked: boolean }>`
  ${({ theme, $checked }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 2px solid ${$checked ? theme.colors.success : theme.colors.fillStrong};
    border-radius: ${theme.radii.full};
    background: ${$checked ? theme.colors.success : 'transparent'};
    color: #06281a;
  `}
`;

const Text = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

const Label = styled.span`
  font-weight: 500;
  overflow-wrap: anywhere;

  [aria-checked='true'] & {
    text-decoration: line-through;
  }
`;

const Subtitle = styled.span`
  ${({ theme }) => css`
    overflow: hidden;
    font-size: ${theme.font.footnote};
    color: ${theme.colors.textSecondary};
    white-space: nowrap;
    text-overflow: ellipsis;
  `}
`;

const Amount = styled.span`
  ${({ theme }) => css`
    flex-shrink: 0;
    font-size: ${theme.font.subheadline};
    font-weight: 600;
    color: ${theme.colors.textSecondary};
    font-variant-numeric: tabular-nums;
  `}
`;

const RemoveButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-right: ${theme.space[2]};
    border: 0;
    background: transparent;
    color: ${theme.colors.textTertiary};
  `}
`;
