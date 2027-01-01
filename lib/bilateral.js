// Exercises where weight is entered PER SIDE (two dumbbells, dual cable stacks).
// Volume math counts both sides (x2); the number the user types/sees stays per side.
const YES = /dumbbell|dual cable|cable cross|cable fly|cable flye|crossover/i
const NO = /single|one[- ]?arm|one[- ]?leg|unilateral|goblet|pullover|kettlebell/i
export const isBilateral = name => !!name && YES.test(name) && !NO.test(name)
export const bm = name => (isBilateral(name) ? 2 : 1)
