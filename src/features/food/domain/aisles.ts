/**
 * Supermarket sections and a best-guess mapping from ingredient names, so the
 * shopping list is grouped without the user choosing a section for every item.
 */

export type Aisle =
  | 'produce'
  | 'meat_fish'
  | 'dairy_eggs'
  | 'bakery'
  | 'pantry'
  | 'spices'
  | 'frozen'
  | 'drinks'
  | 'other';

/** Shopping-list order (roughly how a UK supermarket is laid out). */
export const AISLE_ORDER: Aisle[] = [
  'produce',
  'meat_fish',
  'dairy_eggs',
  'bakery',
  'pantry',
  'spices',
  'frozen',
  'drinks',
  'other',
];

export const AISLE_LABELS: Record<Aisle, string> = {
  produce: 'Fruit & veg',
  meat_fish: 'Meat & fish',
  dairy_eggs: 'Dairy & eggs',
  bakery: 'Bakery',
  pantry: 'Cupboard',
  spices: 'Herbs & spices',
  frozen: 'Frozen',
  drinks: 'Drinks',
  other: 'Other',
};

/**
 * Checked in order; the first rule with a matching word wins. Specific phrases
 * come before general words ("coconut milk" is cupboard, "milk" is dairy;
 * "red pepper" is veg, "pepper" is a spice).
 */
const RULES: [Aisle, string[]][] = [
  ['frozen', ['frozen', 'ice cream', 'sorbet']],
  [
    'produce',
    [
      'bell pepper',
      'red pepper',
      'green pepper',
      'yellow pepper',
      'fresh chilli',
      'green bean',
      'runner bean',
      'butternut squash',
    ],
  ],
  [
    'pantry',
    [
      'stock',
      'broth',
      'coconut milk',
      'tinned',
      'canned',
      'chopped tomatoes',
      'passata',
      'tomato puree',
      'rice',
      'pasta',
      'spaghetti',
      'penne',
      'noodle',
      'flour',
      'sugar',
      'oil',
      'vinegar',
      'sauce',
      'honey',
      'syrup',
      'oats',
      'bean',
      'lentil',
      'chickpea',
      'quinoa',
      'couscous',
      'cocoa',
      'chocolate',
      'vanilla',
      'baking powder',
      'bicarbonate',
      'yeast',
      'nut',
      'almond',
      'peanut butter',
      'jam',
      'stock cube',
      'breadcrumb',
      'cereal',
      'biscuit',
      'raisin',
      'sultana',
      'gelatine',
      'cornflour',
    ],
  ],
  [
    'spices',
    [
      'salt',
      'pepper',
      'peppercorn',
      'cumin',
      'paprika',
      'oregano',
      'cinnamon',
      'turmeric',
      'garam masala',
      'curry powder',
      'chilli flakes',
      'chilli powder',
      'nutmeg',
      'spice',
      'seasoning',
      'bay leaf',
      'dried',
      'clove',
      'cardamom',
      'coriander seed',
      'mixed herbs',
    ],
  ],
  [
    'meat_fish',
    [
      'chicken',
      'beef',
      'pork',
      'lamb',
      'turkey',
      'mince',
      'bacon',
      'sausage',
      'ham',
      'chorizo',
      'steak',
      'salmon',
      'tuna',
      'cod',
      'haddock',
      'fish',
      'prawn',
      'shrimp',
      'mackerel',
      'duck',
    ],
  ],
  [
    'dairy_eggs',
    [
      'milk',
      'cheese',
      'cheddar',
      'mozzarella',
      'parmesan',
      'feta',
      'halloumi',
      'butter',
      'yoghurt',
      'yogurt',
      'cream',
      'creme fraiche',
      'crème fraîche',
      'egg',
      'custard',
      'mascarpone',
      'ricotta',
    ],
  ],
  ['bakery', ['bread', 'wrap', 'tortilla', 'bagel', 'pitta', 'bun', 'roll', 'croissant', 'naan']],
  ['drinks', ['juice', 'water', 'coffee', 'tea', 'wine', 'beer', 'lemonade', 'orange squash']],
  [
    'produce',
    [
      'onion',
      'shallot',
      'garlic',
      'ginger',
      'tomato',
      'potato',
      'sweet potato',
      'carrot',
      'celery',
      'courgette',
      'aubergine',
      'broccoli',
      'cauliflower',
      'cabbage',
      'spinach',
      'kale',
      'lettuce',
      'rocket',
      'cucumber',
      'mushroom',
      'leek',
      'pea',
      'sweetcorn',
      'avocado',
      'lemon',
      'lime',
      'orange',
      'apple',
      'banana',
      'berry',
      'strawberry',
      'raspberry',
      'blueberry',
      'grape',
      'mango',
      'pear',
      'peach',
      'pineapple',
      'chilli',
      'coriander',
      'parsley',
      'basil',
      'mint',
      'thyme',
      'rosemary',
      'spring onion',
      'herb',
      'squash',
      'pumpkin',
      'beetroot',
      'asparagus',
      'green bean',
      'salad',
    ],
  ],
];

function normalise(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Matches whole words, allowing a plural ending ("onions", "tomatoes", "berries"). */
function containsWord(name: string, keyword: string): boolean {
  const stem = keyword.endsWith('y')
    ? `${escapeRegExp(keyword.slice(0, -1))}(?:y|ies)`
    : escapeRegExp(keyword);
  return new RegExp(`(?:^|[^a-zà-ÿ])${stem}(?:s|es)?(?:$|[^a-zà-ÿ])`).test(name);
}

/** Best-guess supermarket section for an ingredient name. */
export function guessAisle(name: string): Aisle {
  const normalised = normalise(name);
  for (const [aisle, keywords] of RULES) {
    if (keywords.some((keyword) => containsWord(normalised, keyword))) return aisle;
  }
  return 'other';
}
