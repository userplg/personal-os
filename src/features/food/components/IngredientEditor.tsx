import { useId } from 'react';
import styled, { css } from 'styled-components';
import type { Unit } from '@/core/db';
import { PlusIcon, XIcon } from '@/ui';
import { UNIT_OPTIONS } from '../labels';

/** One editable ingredient line, kept as text while editing. */
export interface IngredientDraft {
  /** Local key for React; not stored. */
  key: string;
  quantity: string;
  unit: Unit | '';
  /** "Chicken breast, diced" (name, then an optional note after a comma). */
  text: string;
}

interface IngredientEditorProps {
  rows: IngredientDraft[];
  onChange: (rows: IngredientDraft[]) => void;
  /** Existing ingredient names, offered as suggestions. */
  suggestions: readonly string[];
  newKey: () => string;
}

/** Editable list of ingredient lines: amount · unit · ingredient (with suggestions). */
export function IngredientEditor({ rows, onChange, suggestions, newKey }: IngredientEditorProps) {
  const listId = useId();

  function update(key: string, patch: Partial<IngredientDraft>) {
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  return (
    <div>
      <datalist id={listId}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {rows.map((row, index) => (
        <Row key={row.key}>
          <Amount
            aria-label={`Amount for ingredient ${index + 1}`}
            inputMode="decimal"
            placeholder="Qty"
            value={row.quantity}
            onChange={(event) => update(row.key, { quantity: event.target.value })}
          />
          <UnitSelect
            aria-label={`Unit for ingredient ${index + 1}`}
            value={row.unit}
            onChange={(event) => update(row.key, { unit: event.target.value as Unit | '' })}
          >
            {UNIT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </UnitSelect>
          <Name
            aria-label={`Ingredient ${index + 1}`}
            list={listId}
            placeholder="e.g. Chicken breast, diced"
            autoCapitalize="sentences"
            value={row.text}
            onChange={(event) => update(row.key, { text: event.target.value })}
          />
          <RemoveButton
            type="button"
            aria-label={`Remove ingredient ${index + 1}`}
            onClick={() => onChange(rows.filter((r) => r.key !== row.key))}
          >
            <XIcon size={16} />
          </RemoveButton>
        </Row>
      ))}
      <AddButton
        type="button"
        onClick={() => onChange([...rows, { key: newKey(), quantity: '', unit: '', text: '' }])}
      >
        <PlusIcon size={16} /> Add ingredient
      </AddButton>
    </div>
  );
}

const Row = styled.div`
  ${({ theme }) => css`
    position: relative;
    display: grid;
    grid-template-columns: 62px 68px minmax(0, 1fr) 36px;
    align-items: center;
    gap: ${theme.space[2]};
    padding: ${theme.space[2]} ${theme.space[2]} ${theme.space[2]} ${theme.space[3]};

    &::after {
      content: '';
      position: absolute;
      right: 0;
      bottom: 0;
      left: ${theme.space[3]};
      height: 0.5px;
      background: ${theme.colors.separator};
    }
  `}
`;

const fieldBase = css`
  ${({ theme }) => css`
    min-width: 0;
    height: 40px;
    padding: 0 ${theme.space[2]};
    border: 0;
    border-radius: ${theme.radii.sm};
    background: ${theme.colors.fill};
    outline: none;

    &:focus {
      box-shadow: inset 0 0 0 2px ${theme.colors.accent};
    }

    &::placeholder {
      color: ${theme.colors.textTertiary};
    }
  `}
`;

const Amount = styled.input`
  ${fieldBase}
  text-align: center;
  font-variant-numeric: tabular-nums;
`;

const UnitSelect = styled.select`
  ${fieldBase}
  text-align: center;
  text-align-last: center;

  option {
    background: ${({ theme }) => theme.colors.surfaceRaised};
  }
`;

const Name = styled.input`
  ${fieldBase}
`;

const RemoveButton = styled.button`
  ${({ theme }) => css`
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border: 0;
    border-radius: ${theme.radii.full};
    background: transparent;
    color: ${theme.colors.textTertiary};
  `}
`;

const AddButton = styled.button`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: ${theme.space[1]};
    width: 100%;
    min-height: ${theme.layout.rowMinHeight};
    border: 0;
    background: transparent;
    color: ${theme.colors.accent};
    font-size: ${theme.font.subheadline};
    font-weight: 600;
  `}
`;
