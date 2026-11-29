import type { DanceBranch } from '@/core/db';

export interface SeedMove {
  /** Fixed id, so the starter tree can be added again safely after an update. */
  id: string;
  name: string;
  branch: DanceBranch;
  description: string;
  prerequisiteIds: string[];
}

const id = (slug: string) => `bd-${slug}`;

/**
 * The starter skill tree. Edit freely in the app: rename, re-link, remove or add
 * moves. Order within a branch is the order below.
 */
export const SEED_MOVES: readonly SeedMove[] = [
  // Toprock
  {
    id: id('indian-step'),
    name: 'Indian step',
    branch: 'toprock',
    description:
      'The foundation toprock: cross a foot in front, step back, switch sides on the beat.',
    prerequisiteIds: [],
  },
  {
    id: id('cross-step'),
    name: 'Cross step',
    branch: 'toprock',
    description: 'Cross one foot over the other, then open back out. Keep it bouncy.',
    prerequisiteIds: [id('indian-step')],
  },
  {
    id: id('salsa-step'),
    name: 'Salsa step',
    branch: 'toprock',
    description: 'Step back and to the side, twisting the hips, alternating sides.',
    prerequisiteIds: [id('indian-step')],
  },
  {
    id: id('kick-step'),
    name: 'Kick step',
    branch: 'toprock',
    description: 'A sharp kick forward before the step, to accent the music.',
    prerequisiteIds: [id('cross-step')],
  },
  {
    id: id('charlie-rock'),
    name: 'Charlie rock',
    branch: 'toprock',
    description: 'Rock forward and back with crossing feet and a relaxed upper body.',
    prerequisiteIds: [id('indian-step')],
  },
  {
    id: id('bronx-step'),
    name: 'Bronx step',
    branch: 'toprock',
    description: 'Side-to-side step with a dip and a lean into each side.',
    prerequisiteIds: [id('salsa-step')],
  },
  {
    id: id('toprock-flow'),
    name: 'Toprock flow',
    branch: 'toprock',
    description: 'String three toprock steps together on the music without pausing.',
    prerequisiteIds: [id('cross-step'), id('salsa-step'), id('kick-step')],
  },

  // Go-downs
  {
    id: id('knee-drop'),
    name: 'Knee drop',
    branch: 'godowns',
    description: 'Go from toprock to the floor through one knee, under control.',
    prerequisiteIds: [id('indian-step')],
  },
  {
    id: id('sweep-drop'),
    name: 'Sweep drop',
    branch: 'godowns',
    description: 'Sweep a leg round as you go down and land straight into footwork.',
    prerequisiteIds: [id('knee-drop')],
  },
  {
    id: id('corkscrew'),
    name: 'Corkscrew',
    branch: 'godowns',
    description: 'Cross the legs and spin down to the floor in one turning motion.',
    prerequisiteIds: [id('knee-drop'), id('cross-step')],
  },

  // Footwork
  {
    id: id('six-step'),
    name: 'Six-step',
    branch: 'footwork',
    description: 'The core footwork: six steps around your hands in a full circle.',
    prerequisiteIds: [],
  },
  {
    id: id('ccs'),
    name: 'CCs',
    branch: 'footwork',
    description: 'Switch legs back and forth from a crouch. Builds rhythm on the floor.',
    prerequisiteIds: [id('six-step')],
  },
  {
    id: id('three-step'),
    name: 'Three-step',
    branch: 'footwork',
    description: 'A tighter, faster circle in three steps.',
    prerequisiteIds: [id('six-step')],
  },
  {
    id: id('two-step'),
    name: 'Two-step',
    branch: 'footwork',
    description: 'A minimal two-step rotation: quick and sharp.',
    prerequisiteIds: [id('three-step')],
  },
  {
    id: id('coffee-grinder'),
    name: 'Coffee grinder',
    branch: 'footwork',
    description: 'Sweep one straight leg under your body in a full circle while crouched.',
    prerequisiteIds: [id('six-step')],
  },
  {
    id: id('kick-outs'),
    name: 'Kick-outs',
    branch: 'footwork',
    description: 'Kick both legs out from a crouch and snap them back in on the beat.',
    prerequisiteIds: [id('six-step')],
  },
  {
    id: id('footwork-flow'),
    name: 'Footwork flow',
    branch: 'footwork',
    description: 'Link three footwork moves without stopping.',
    prerequisiteIds: [id('three-step'), id('ccs'), id('coffee-grinder')],
  },

  // Freezes
  {
    id: id('baby-freeze'),
    name: 'Baby freeze',
    branch: 'freezes',
    description: 'Balance on your hands and the side of your head, knee resting on the elbow.',
    prerequisiteIds: [],
  },
  {
    id: id('turtle-freeze'),
    name: 'Turtle freeze',
    branch: 'freezes',
    description: 'Balance on both hands with elbows in your stomach, body flat.',
    prerequisiteIds: [id('baby-freeze')],
  },
  {
    id: id('chair-freeze'),
    name: 'Chair freeze',
    branch: 'freezes',
    description: 'One hand down, elbow in the hip, legs crossed like sitting on a chair.',
    prerequisiteIds: [id('baby-freeze')],
  },
  {
    id: id('air-baby'),
    name: 'Air baby',
    branch: 'freezes',
    description: 'A baby freeze with your head off the floor, balanced on one elbow.',
    prerequisiteIds: [id('baby-freeze'), id('turtle-freeze')],
  },
  {
    id: id('headstand'),
    name: 'Headstand',
    branch: 'freezes',
    description: 'A steady headstand on your head and hands: the base for head moves.',
    prerequisiteIds: [],
  },
  {
    id: id('shoulder-freeze'),
    name: 'Shoulder freeze',
    branch: 'freezes',
    description: 'Freeze on one shoulder and the side of your head, legs in the air.',
    prerequisiteIds: [id('headstand')],
  },
  {
    id: id('handstand'),
    name: 'Handstand',
    branch: 'freezes',
    description: 'Hold a handstand. Needed for air freezes and a lot of power.',
    prerequisiteIds: [id('headstand')],
  },
  {
    id: id('hollowback'),
    name: 'Hollowback',
    branch: 'freezes',
    description: 'A handstand with an arched back and legs dropped behind you.',
    prerequisiteIds: [id('handstand')],
  },
  {
    id: id('airchair'),
    name: 'Airchair',
    branch: 'freezes',
    description: 'Hold yourself up on one hand, elbow in the hip, legs in the air.',
    prerequisiteIds: [id('chair-freeze'), id('handstand')],
  },

  // Power
  {
    id: id('backspin'),
    name: 'Backspin',
    branch: 'power',
    description: 'Spin on your upper back with your knees tucked.',
    prerequisiteIds: [],
  },
  {
    id: id('turtles'),
    name: 'Turtles',
    branch: 'power',
    description: 'Walk your hands round in a turtle freeze to rotate your body.',
    prerequisiteIds: [id('turtle-freeze')],
  },
  {
    id: id('baby-mills'),
    name: 'Baby mills',
    branch: 'power',
    description: 'Roll through the baby freeze again and again: the step towards windmills.',
    prerequisiteIds: [id('backspin'), id('baby-freeze')],
  },
  {
    id: id('windmill'),
    name: 'Windmill',
    branch: 'power',
    description: 'Roll continuously across your upper back and chest, legs in a wide V.',
    prerequisiteIds: [id('baby-mills')],
  },
  {
    id: id('swipe'),
    name: 'Swipe',
    branch: 'power',
    description: 'Throw your body round from a bridge, swinging the legs over.',
    prerequisiteIds: [id('handstand')],
  },
  {
    id: id('headspin'),
    name: 'Headspin',
    branch: 'power',
    description: 'Spin on your head. Drill it with a beanie and push-off taps first.',
    prerequisiteIds: [id('headstand')],
  },
  {
    id: id('flare'),
    name: 'Flare',
    branch: 'power',
    description: 'Circle the legs in a wide V under and around your body, switching hands.',
    prerequisiteIds: [id('turtles'), id('handstand')],
  },
  {
    id: id('air-flare'),
    name: 'Air flare',
    branch: 'power',
    description: 'Rotate through the air from hand to hand with your body near vertical.',
    prerequisiteIds: [id('flare'), id('windmill')],
  },
];
