import styled, { css } from 'styled-components';

/** Secondary line under a title (date, muscle group…). */
export const MetaLine = styled.p`
  ${({ theme }) => css`
    margin: ${theme.space[1]} 0 ${theme.space[5]};
    font-size: ${theme.font.subheadline};
    color: ${theme.colors.textSecondary};
    font-variant-numeric: tabular-nums;
  `}
`;

export const ScreenFooter = styled.div`
  display: flex;
  justify-content: center;
  margin-top: ${({ theme }) => theme.space[4]};
`;

export const RecordList = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[2]};
  margin-top: ${({ theme }) => theme.space[1]};
`;

/** A gold "PR" chip. */
export const RecordChip = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    gap: ${theme.space[1]};
    padding: 4px 10px;
    border-radius: ${theme.radii.full};
    background: ${theme.colors.warningSoft};
    color: ${theme.colors.warning};
    font-size: ${theme.font.caption};
    font-weight: 700;
  `}
`;
