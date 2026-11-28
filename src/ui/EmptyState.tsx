import type { ReactNode } from 'react';
import styled, { css } from 'styled-components';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  message?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <Wrapper>
      {icon && <Icon>{icon}</Icon>}
      <Title>{title}</Title>
      {message && <Message>{message}</Message>}
      {action && <Action>{action}</Action>}
    </Wrapper>
  );
}

const Wrapper = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: ${theme.space[8]} ${theme.space[6]};
    text-align: center;
  `}
`;

const Icon = styled.div`
  ${({ theme }) => css`
    display: grid;
    place-items: center;
    width: 72px;
    height: 72px;
    margin-bottom: ${theme.space[4]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.surface};
    color: ${theme.colors.accent};
  `}
`;

const Title = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-size: ${theme.font.title3};
    font-weight: 700;
  `}
`;

const Message = styled.p`
  ${({ theme }) => css`
    max-width: 32ch;
    margin: ${theme.space[2]} 0 0;
    font-size: ${theme.font.subheadline};
    line-height: 1.45;
    color: ${theme.colors.textSecondary};
  `}
`;

const Action = styled.div`
  margin-top: ${({ theme }) => theme.space[5]};
`;
