package io.github.hienan502.bitee.dish;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.Test;

class DishFilterTest {

    // Tag ids used below: MEAL 1 = breakfast, 2 = lunch; TASTE 5 = spicy, 6 = sour; STYLE 9 = soup.
    private static final Set<Long> SPICY_BREAKFAST_SOUP = Set.of(1L, 5L, 9L);

    @Test
    void emptyFilterMatchesEverything() {
        assertThat(DishFilter.NONE.matches(Region.NATIONWIDE, Set.of())).isTrue();
        assertThat(DishFilter.NONE.matches(Region.NORTH, SPICY_BREAKFAST_SOUP)).isTrue();
    }

    @Test
    void tagsOfTheSameTypeAreOred() {
        DishFilter breakfastOrLunch = filter(Map.of(TagType.MEAL, Set.of(1L, 2L)), Set.of());

        assertThat(breakfastOrLunch.matches(Region.NORTH, Set.of(1L))).isTrue();
        assertThat(breakfastOrLunch.matches(Region.NORTH, Set.of(2L))).isTrue();
        assertThat(breakfastOrLunch.matches(Region.NORTH, Set.of(5L))).isFalse();
    }

    @Test
    void tagTypesAreAnded() {
        DishFilter breakfastAndSpicy = filter(
                Map.of(TagType.MEAL, Set.of(1L), TagType.TASTE, Set.of(5L)), Set.of());

        assertThat(breakfastAndSpicy.matches(Region.NORTH, SPICY_BREAKFAST_SOUP)).isTrue();
        assertThat(breakfastAndSpicy.matches(Region.NORTH, Set.of(1L, 9L))).isFalse();
        assertThat(breakfastAndSpicy.matches(Region.NORTH, Set.of(5L))).isFalse();
    }

    @Test
    void orWithinTypeAndAcrossTypesCombine() {
        DishFilter filter = filter(
                Map.of(TagType.MEAL, Set.of(1L, 2L), TagType.TASTE, Set.of(5L, 6L)), Set.of());

        assertThat(filter.matches(Region.SOUTH, Set.of(2L, 6L))).isTrue();
        assertThat(filter.matches(Region.SOUTH, Set.of(1L, 2L))).isFalse();
    }

    @Test
    void regionsAreOred() {
        DishFilter northOrSouth = filter(Map.of(), Set.of(Region.NORTH, Region.SOUTH));

        assertThat(northOrSouth.matches(Region.NORTH, Set.of())).isTrue();
        assertThat(northOrSouth.matches(Region.SOUTH, Set.of())).isTrue();
        assertThat(northOrSouth.matches(Region.CENTRAL, Set.of())).isFalse();
    }

    @Test
    void nationwideDishesMatchOnlyWhenNationwideIsChosen() {
        assertThat(filter(Map.of(), Set.of(Region.NORTH)).matches(Region.NATIONWIDE, Set.of()))
                .isFalse();
        assertThat(filter(Map.of(), Set.of(Region.NATIONWIDE)).matches(Region.NATIONWIDE, Set.of()))
                .isTrue();
    }

    @Test
    void regionAndTagsMustBothMatch() {
        DishFilter northSpicy = filter(Map.of(TagType.TASTE, Set.of(5L)), Set.of(Region.NORTH));

        assertThat(northSpicy.matches(Region.NORTH, SPICY_BREAKFAST_SOUP)).isTrue();
        assertThat(northSpicy.matches(Region.CENTRAL, SPICY_BREAKFAST_SOUP)).isFalse();
        assertThat(northSpicy.matches(Region.NORTH, Set.of(1L))).isFalse();
    }

    @Test
    void rejectsATagTypeWithNoTags() {
        assertThatIllegalArgumentException()
                .isThrownBy(() -> filter(Map.of(TagType.MEAL, Set.of()), Set.of()));
    }

    private static DishFilter filter(Map<TagType, Set<Long>> tags, Set<Region> regions) {
        return new DishFilter(tags, regions);
    }
}
