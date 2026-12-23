package io.github.hienan502.bitee.room;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

/**
 * Builds a room's deck (SPEC §3): the matching dishes ordered by id, shuffled with
 * {@code new Random(seed)}, cut to {@link #MAX_CARDS}. Same input and seed give the same
 * order on every call, which is how every member of a room sees the same cards.
 */
public final class Deck {

    public static final int MAX_CARDS = 40;

    private Deck() {
    }

    /**
     * @param cardsInIdOrder matching dishes, already ordered by id; not modified
     */
    public static <T> List<T> build(List<T> cardsInIdOrder, long seed) {
        List<T> cards = new ArrayList<>(cardsInIdOrder);
        Collections.shuffle(cards, new Random(seed));
        return List.copyOf(cards.subList(0, Math.min(cards.size(), MAX_CARDS)));
    }
}
