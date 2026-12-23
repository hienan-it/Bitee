package io.github.hienan502.bitee.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.stream.LongStream;

import org.junit.jupiter.api.Test;

class DeckTest {

    private static final List<Long> THIRTY = LongStream.rangeClosed(1, 30).boxed().toList();

    @Test
    void sameSeedGivesTheSameOrder() {
        assertThat(Deck.build(THIRTY, 42L)).isEqualTo(Deck.build(THIRTY, 42L));
    }

    @Test
    void orderIsPinnedForAGivenSeed() {
        // java.util.Random is specified to give the same sequence for a seed on every JVM,
        // so a stored seed keeps meaning the same deck across releases.
        assertThat(Deck.build(List.of(1L, 2L, 3L, 4L, 5L), 42L)).containsExactly(2L, 3L, 4L, 5L, 1L);
    }

    @Test
    void differentSeedsGiveDifferentOrders() {
        assertThat(Deck.build(THIRTY, 1L)).isNotEqualTo(Deck.build(THIRTY, 2L));
    }

    @Test
    void keepsEveryCardWhenUnderTheCap() {
        assertThat(Deck.build(THIRTY, 7L)).containsExactlyInAnyOrderElementsOf(THIRTY);
    }

    @Test
    void cutsTheDeckToTheCap() {
        List<Long> hundred = LongStream.rangeClosed(1, 100).boxed().toList();

        List<Long> deck = Deck.build(hundred, 7L);

        assertThat(deck).hasSize(Deck.MAX_CARDS).doesNotHaveDuplicates();
        assertThat(hundred).containsAll(deck);
    }

    @Test
    void doesNotModifyTheInput() {
        List<Long> input = new java.util.ArrayList<>(THIRTY);

        Deck.build(input, 3L);

        assertThat(input).isEqualTo(THIRTY);
    }

    @Test
    void emptyInputGivesAnEmptyDeck() {
        assertThat(Deck.build(List.of(), 3L)).isEmpty();
    }
}
