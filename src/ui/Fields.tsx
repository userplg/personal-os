import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import styled, { css } from 'styled-components';
import { ChevronRightIcon, SearchIcon } from './icons';

interface TextFieldRowProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

/** A labelled text input inside a list section. */
export function TextFieldRow({ label, id, ...props }: TextFieldRowProps) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <FieldRow>
      <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
      <Input id={inputId} {...props} />
    </FieldRow>
  );
}

interface SelectRowProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  children: ReactNode;
}

/** A labelled native picker inside a list section (opens the iOS wheel picker). */
export function SelectRow({ label, id, children, ...props }: SelectRowProps) {
  const selectId = id ?? `select-${label.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <FieldRow>
      <FieldLabel htmlFor={selectId}>{label}</FieldLabel>
      <Select id={selectId} {...props}>
        {children}
      </Select>
      <SelectChevron>
        <ChevronRightIcon size={14} />
      </SelectChevron>
    </FieldRow>
  );
}

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchField({ value, onChange, placeholder = 'Search' }: SearchFieldProps) {
  return (
    <SearchWrapper>
      <SearchIcon size={18} />
      <SearchInput
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
    </SearchWrapper>
  );
}

const FieldRow = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    align-items: center;
    gap: ${theme.space[3]};
    min-height: ${theme.layout.rowMinHeight};
    padding: 0 ${theme.space[4]};

    &:not(:last-child)::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: ${theme.space[4]};
      height: 0.5px;
      background: ${theme.colors.separator};
    }
  `}
`;

const FieldLabel = styled.label`
  flex-shrink: 0;
  min-width: 104px;
  font-weight: 500;
`;

const fieldControl = css`
  ${({ theme }) => css`
    flex: 1;
    min-width: 0;
    min-height: ${theme.layout.rowMinHeight};
    padding: 0;
    border: 0;
    background: transparent;
    text-align: right;
    outline: none;
  `}
`;

const Input = styled.input`
  ${fieldControl}

  &::placeholder {
    color: ${({ theme }) => theme.colors.textTertiary};
  }
`;

const Select = styled.select`
  ${fieldControl}
  appearance: none;
  color: ${({ theme }) => theme.colors.textSecondary};
  text-align-last: right;
  cursor: pointer;

  option {
    background: ${({ theme }) => theme.colors.surfaceRaised};
    color: ${({ theme }) => theme.colors.text};
  }
`;

const SelectChevron = styled.span`
  display: flex;
  color: ${({ theme }) => theme.colors.textTertiary};
  pointer-events: none;
`;

const SearchWrapper = styled.label`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    gap: ${theme.space[2]};
    height: 44px;
    margin-bottom: ${theme.space[5]};
    padding: 0 ${theme.space[3]};
    border: 0.5px solid ${theme.colors.border};
    border-radius: ${theme.radii.md};
    background: ${theme.colors.surface};
    color: ${theme.colors.textSecondary};

    &:focus-within {
      border-color: ${theme.colors.accent};
    }
  `}
`;

const SearchInput = styled.input`
  ${({ theme }) => css`
    flex: 1;
    min-width: 0;
    border: 0;
    background: transparent;
    color: ${theme.colors.text};
    outline: none;

    &::placeholder {
      color: ${theme.colors.textTertiary};
    }

    &::-webkit-search-cancel-button {
      -webkit-appearance: none;
    }
  `}
`;
