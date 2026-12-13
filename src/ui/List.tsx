import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styled, { css } from 'styled-components';
import { ChevronRightIcon } from './icons';

interface ListSectionProps {
  header?: ReactNode;
  /** Right side of the header, e.g. a count. */
  headerDetail?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

/** A rounded group of rows, like iOS Settings. */
export function ListSection({ header, headerDetail, footer, children }: ListSectionProps) {
  return (
    <Section>
      {(header || headerDetail) && (
        <SectionHeader>
          <h2>{header}</h2>
          {headerDetail && <span>{headerDetail}</span>}
        </SectionHeader>
      )}
      <Group>{children}</Group>
      {footer && <Footer>{footer}</Footer>}
    </Section>
  );
}

type Tone = 'default' | 'accent' | 'danger';

interface ListRowProps {
  label: ReactNode;
  /** Second line under the label. */
  subtitle?: ReactNode;
  /** Icon or badge on the left. */
  leading?: ReactNode;
  /** Secondary text shown on the right. */
  detail?: ReactNode;
  /** A control (e.g. a segmented control) shown on the right instead of `detail`. */
  control?: ReactNode;
  /** Makes the row a navigation link (shows a chevron). */
  to?: string;
  onClick?: () => void;
  chevron?: boolean;
  tone?: Tone;
  disabled?: boolean;
}

export function ListRow({
  label,
  subtitle,
  leading,
  detail,
  control,
  to,
  onClick,
  chevron,
  tone = 'default',
  disabled,
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <Text>
        <Label $tone={tone}>{label}</Label>
        {subtitle && <Subtitle>{subtitle}</Subtitle>}
      </Text>
      {control ?? (detail !== undefined && <Detail>{detail}</Detail>)}
      {(chevron || to) && (
        <Chevron>
          <ChevronRightIcon size={14} />
        </Chevron>
      )}
    </>
  );

  if (to) {
    return (
      <Row as={Link} to={to} $interactive>
        {content}
      </Row>
    );
  }
  if (onClick) {
    return (
      <Row as="button" type="button" $interactive onClick={onClick} disabled={disabled}>
        {content}
      </Row>
    );
  }
  return <Row>{content}</Row>;
}

const Section = styled.section`
  margin-bottom: ${({ theme }) => theme.space[8]};
`;

const SectionHeader = styled.div`
  ${({ theme }) => css`
    font-family: ${theme.font.display};
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: ${theme.space[2]};
    margin-bottom: ${theme.space[2]};
    padding: 0 ${theme.space[1]};

    h2 {
      margin: 0;
      font-size: ${theme.font.footnote};
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: ${theme.colors.textSecondary};
    }

    span {
      font-size: ${theme.font.footnote};
      color: ${theme.colors.textTertiary};
    }
  `}
`;

const Group = styled.div`
  ${({ theme }) => css`
    overflow: hidden;
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.lg};
    background: ${theme.colors.surface};
    box-shadow: ${theme.shadows.card};
  `}
`;

const Footer = styled.div`
  ${({ theme }) => css`
    margin: ${theme.space[2]} 0 0;
    padding: 0 ${theme.space[1]};
    font-size: ${theme.font.footnote};
    line-height: 1.4;
    color: ${theme.colors.textSecondary};
  `}
`;

const Row = styled.div<{ $interactive?: boolean }>`
  ${({ theme, $interactive }) => css`
    position: relative;
    display: flex;
    align-items: center;
    gap: ${theme.space[3]};
    width: 100%;
    min-height: ${theme.layout.rowMinHeight};
    padding: 11px ${theme.space[4]};
    border: 0;
    background: transparent;
    color: inherit;
    font-size: ${theme.font.body};
    text-align: left;
    text-decoration: none;

    /* Hairline separator, hidden on the last row. */
    &:not(:last-child)::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: ${theme.space[4]};
      height: 0.5px;
      background: ${theme.colors.separator};
    }

    ${
      $interactive &&
      css`
        transition: background-color ${theme.motion.fast} ${theme.motion.ease};

        &:active:not(:disabled) {
          background: ${theme.colors.fill};
        }
      `
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }
  `}
`;

const Text = styled.span`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
`;

const Label = styled.span<{ $tone: Tone }>`
  ${({ theme, $tone }) => css`
    overflow-wrap: anywhere;
    font-weight: ${$tone === 'default' ? 500 : 600};
    color: ${
      $tone === 'accent'
        ? theme.colors.accent
        : $tone === 'danger'
          ? theme.colors.danger
          : theme.colors.text
    };
  `}
`;

const Subtitle = styled.span`
  ${({ theme }) => css`
    font-size: ${theme.font.subheadline};
    color: ${theme.colors.textSecondary};
  `}
`;

const Detail = styled.span`
  ${({ theme }) => css`
    flex-shrink: 0;
    font-size: ${theme.font.subheadline};
    color: ${theme.colors.textSecondary};
    text-align: right;
    font-variant-numeric: tabular-nums;
  `}
`;

const Chevron = styled.span`
  display: flex;
  flex-shrink: 0;
  color: ${({ theme }) => theme.colors.textTertiary};
`;
