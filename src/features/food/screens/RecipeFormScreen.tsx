import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { db, type Course } from '@/core/db';
import { newId as newKey } from '@/core/lib/ids';
import { parseDecimal, parseWholeNumber } from '@/core/lib/numbers';
import { reportError } from '@/core/monitoring';
import {
  ListRow,
  ListSection,
  NavButton,
  Screen,
  SegmentedControl,
  Stepper,
  TextAreaField,
  TextFieldRow,
} from '@/ui';
import { IngredientEditor, type IngredientDraft } from '../components/IngredientEditor';
import { useIngredientNames, useRecipeDetail } from '../data/hooks';
import {
  createRecipe,
  RecipeValidationError,
  updateRecipe,
  type RecipeDetail,
  type RecipeInput,
} from '../data/recipes';
import { joinNameAndNote, splitNameAndNote } from '../domain';

/** Create a recipe (`/food/recipes/new`) or edit one (`/food/recipes/:recipeId/edit`). */
export function RecipeFormScreen() {
  const { recipeId } = useParams();
  const existing = useRecipeDetail(recipeId);

  if (recipeId && existing === undefined) return null;
  if (recipeId && existing === null) return <Navigate to="/food/recipes" replace />;
  return <RecipeForm existing={existing ?? null} key={existing?.recipe.id ?? 'new'} />;
}

function RecipeForm({ existing }: { existing: RecipeDetail | null }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fromPicker = params.get('fromPicker') === '1';
  const suggestions = useIngredientNames();

  const [title, setTitle] = useState(existing?.recipe.title ?? '');
  const [course, setCourse] = useState<Course>(
    existing?.recipe.course ?? (params.get('course') === 'dessert' ? 'dessert' : 'main'),
  );
  const [servings, setServings] = useState(existing?.recipe.servings ?? 1);
  const [prep, setPrep] = useState(existing?.recipe.prepMinutes?.toString() ?? '');
  const [cook, setCook] = useState(existing?.recipe.cookMinutes?.toString() ?? '');
  const [rows, setRows] = useState<IngredientDraft[]>(() =>
    existing && existing.ingredients.length > 0
      ? existing.ingredients.map(({ line, ingredient }) => ({
          key: newKey(),
          quantity: line.quantity?.toString() ?? '',
          unit: line.unit && line.unit !== 'pcs' ? line.unit : '',
          text: joinNameAndNote(ingredient.name, line.note),
        }))
      : [{ key: newKey(), quantity: '', unit: '', text: '' }],
  );
  const [method, setMethod] = useState(existing?.recipe.steps.join('\n') ?? '');
  const [notes, setNotes] = useState(existing?.recipe.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const canSave = title.trim().length > 0 && !saving;

  function toInput(): RecipeInput {
    return {
      title,
      course,
      servings,
      prepMinutes: parseWholeNumber(prep),
      cookMinutes: parseWholeNumber(cook),
      steps: method.split('\n'),
      notes,
      ingredients: rows
        .filter((row) => row.text.trim())
        .map((row) => {
          const { name, note } = splitNameAndNote(row.text);
          return { name, note, quantity: parseDecimal(row.quantity), unit: row.unit || null };
        }),
    };
  }

  async function save(event?: FormEvent) {
    event?.preventDefault();
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      if (existing) {
        await updateRecipe(db, existing.recipe.id, toInput());
        void navigate(-1);
      } else {
        const created = await createRecipe(db, toInput());
        // From the meal picker, go back to it so the new recipe can be picked.
        if (fromPicker) void navigate(-1);
        else void navigate(`/food/recipes/${created.id}`, { replace: true });
      }
    } catch (caught) {
      if (caught instanceof RecipeValidationError) setError(caught.message);
      else {
        reportError(caught);
        setError('Could not save the recipe. Please try again.');
      }
      setSaving(false);
    }
  }

  return (
    <Screen
      title={existing ? 'Edit recipe' : 'New recipe'}
      largeTitle={false}
      leading={<NavButton onClick={() => void navigate(-1)}>Cancel</NavButton>}
      actions={
        <NavButton bold disabled={!canSave} onClick={() => void save()}>
          Save
        </NavButton>
      }
    >
      <form onSubmit={(event) => void save(event)}>
        <ListSection footer={error ?? undefined}>
          <TextFieldRow
            label="Name"
            placeholder="e.g. Chicken curry"
            value={title}
            autoFocus={!existing}
            autoCapitalize="sentences"
            maxLength={100}
            onChange={(event) => setTitle(event.target.value)}
          />
          <ListRow
            label="Course"
            control={
              <SegmentedControl
                ariaLabel="Course"
                options={[
                  { value: 'main', label: 'Main' },
                  { value: 'dessert', label: 'Dessert' },
                ]}
                value={course}
                onChange={setCourse}
              />
            }
          />
          <ListRow
            label="Makes"
            subtitle="Servings the amounts below are for"
            control={<Stepper label="Servings" value={servings} onChange={setServings} max={50} />}
          />
          <TextFieldRow
            label="Prep (min)"
            inputMode="numeric"
            placeholder="Optional"
            value={prep}
            onChange={(event) => setPrep(event.target.value.replace(/\D/g, ''))}
          />
          <TextFieldRow
            label="Cook (min)"
            inputMode="numeric"
            placeholder="Optional"
            value={cook}
            onChange={(event) => setCook(event.target.value.replace(/\D/g, ''))}
          />
        </ListSection>

        <ListSection
          header="Ingredients"
          footer='Leave the amount empty for things like "salt, to taste". Text after a comma is a note.'
        >
          <IngredientEditor
            rows={rows}
            onChange={setRows}
            suggestions={suggestions}
            newKey={newKey}
          />
        </ListSection>

        <ListSection>
          <TextAreaField
            label="Method"
            hint="One step per line"
            placeholder={'Fry the onion until soft\nAdd the chicken and brown it'}
            rows={6}
            value={method}
            onChange={(event) => setMethod(event.target.value)}
          />
          <TextAreaField
            label="Notes"
            hint="Optional"
            placeholder="Freezes well, keeps 3 days in the fridge…"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </ListSection>
      </form>
    </Screen>
  );
}
