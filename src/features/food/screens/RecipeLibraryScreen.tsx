import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { COURSES } from '@/core/db';
import {
  BookIcon,
  Button,
  EmptyState,
  ListRow,
  ListSection,
  NavButton,
  PlusIcon,
  Screen,
  SearchField,
} from '@/ui';
import { useRecipes } from '../data/hooks';
import { formatMinutes } from '../domain';
import { COURSE_PLURALS } from '../labels';

export function RecipeLibraryScreen() {
  const navigate = useNavigate();
  const recipes = useRecipes();
  const [query, setQuery] = useState('');

  const groups = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matching = (recipes ?? []).filter((recipe) =>
      words.every((word) => recipe.title.toLowerCase().includes(word)),
    );
    return COURSES.map((course) => ({
      course,
      items: matching.filter((recipe) => recipe.course === course),
    })).filter((group) => group.items.length > 0);
  }, [recipes, query]);

  return (
    <Screen
      title="Recipes"
      backTo="/food"
      backLabel="Food"
      actions={
        <NavButton ariaLabel="New recipe" onClick={() => void navigate('/food/recipes/new')}>
          <PlusIcon size={22} />
        </NavButton>
      }
    >
      {recipes?.length === 0 ? (
        <EmptyState
          icon={<BookIcon size={34} />}
          title="Your recipe book is empty"
          message="Add the meals you cook. Their ingredients will build your shopping list."
          action={<Button onClick={() => void navigate('/food/recipes/new')}>Add a recipe</Button>}
        />
      ) : (
        <>
          <SearchField value={query} onChange={setQuery} placeholder="Search recipes" />
          {groups.map((group) => (
            <ListSection
              key={group.course}
              header={COURSE_PLURALS[group.course]}
              headerDetail={group.items.length}
            >
              {group.items.map((recipe) => (
                <ListRow
                  key={recipe.id}
                  label={recipe.title}
                  subtitle={[
                    `Serves ${recipe.servings}`,
                    formatMinutes((recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0)),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  to={`/food/recipes/${recipe.id}`}
                />
              ))}
            </ListSection>
          ))}
        </>
      )}
    </Screen>
  );
}
