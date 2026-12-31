# ADR 015: Recipe data model

## Status
Accepted (P7-1, 2026-12-31). Shaped by the owner's first three recipes: a braised pork main, a clam soup and a stir-fried vegetable.

## Decision
- **A recipe belongs to one dish** (`recipe.dish_id` is the primary key). A dish can be cooked exactly when it has a recipe, so there is no separate "cook" flag to keep in sync.
- **`dish.eat_out`** (default true) says whether the dish is also something to go out for. So: eat out only = no recipe; cook only = recipe and `eat_out = false`; both = recipe and `eat_out = true`.
- **Role** (`MAIN`, `SOUP`, `VEGETABLE`, `ONE_DISH`) is on the recipe: it only matters for a home meal.
- **Servings and time are ranges** (2–3 people, 75–90 minutes), with an optional note for what the time leaves out ("chưa tính thời gian ngâm ngao").
- **Ingredient amounts are text** ("1,5 muỗng canh", "một ít"). Nothing is calculated from them.
- **Steps** have an optional title and an instruction. Ingredients and steps are ordered rows, not one text block, so the screen can lay them out.
- **Source is required**, with an optional link.
- **API**: `GET /api/v1/dishes/{dishId}/recipe`; `404 RECIPE_NOT_FOUND` when there is none. Recipes are not part of the dish cards, which would make every deck heavier.

## Not chosen
- JSON column for the whole recipe: no validation in SQL, and typing mistakes in the seed would only show up on screen.
- Structured amounts (number + unit): needed only for scaling servings or a shopping list, neither of which is planned for v1.2.0.
- Storing "goes well with": left to P7-5, which decides the pairing rules.

## Consequences
- SQL cannot check that a dish which is not `eat_out` has a recipe, or that a recipe has ingredients and steps. `SeedDataTest` checks both.
- Adding a serving calculator later means parsing or re-entering the amounts.
