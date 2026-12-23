package io.github.hienan502.bitee.swipe;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import io.github.hienan502.bitee.AbstractIntegrationTest;
import io.github.hienan502.bitee.dish.DishResponse;
import io.github.hienan502.bitee.room.CreateRoomResponse;
import io.github.hienan502.bitee.room.RoomFilters;
import io.github.hienan502.bitee.room.RoomResponse;
import io.github.hienan502.bitee.room.RoomService;
import io.github.hienan502.bitee.room.RoomStatus;

/**
 * Fires likes at the same room at the same time (CLAUDE.md "Things that must stay correct").
 * Solo version: one member, many cards; group rooms get their own test in P3-4.
 */
class ConcurrentSwipeTest extends AbstractIntegrationTest {

    private static final int THREADS = 8;

    @Autowired
    private SwipeService swipeService;

    @Autowired
    private RoomService roomService;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void concurrentLikesOnDifferentCardsMatchExactlyOnce() throws Exception {
        CreateRoomResponse room = roomService.createSoloRoom(null, RoomFilters.NONE);
        List<Long> cards = roomService.getDeck(room.code()).stream().map(DishResponse::id).limit(THREADS).toList();

        List<Outcome> outcomes = runAtOnce(cards.stream()
                .<Callable<Outcome>>map(dish -> () -> attempt(room, dish))
                .toList());

        assertThat(outcomes).filteredOn(o -> o == Outcome.MATCHED_BY_ME).hasSize(1);
        assertThat(outcomes).filteredOn(o -> o == Outcome.CLOSED).hasSize(THREADS - 1);
        RoomResponse after = roomService.getRoom(room.code());
        assertThat(after.status()).isEqualTo(RoomStatus.MATCHED);
        assertThat(cards).contains(after.matchedDish().id());
        assertThat(swipeRows(room.code())).isEqualTo(1);
    }

    @Test
    void concurrentDuplicatesOfOneSwipeAreRecordedOnce() throws Exception {
        CreateRoomResponse room = roomService.createSoloRoom(null, RoomFilters.NONE);
        long dish = roomService.getDeck(room.code()).getFirst().id();

        List<RoomResponse> results = runAtOnce(java.util.stream.IntStream.range(0, THREADS)
                .<Callable<RoomResponse>>mapToObj(i -> () ->
                        swipeService.swipe(room.code(), room.memberToken(), dish, true))
                .toList());

        assertThat(results).allSatisfy(r -> assertThat(r.status()).isEqualTo(RoomStatus.MATCHED));
        assertThat(swipeRows(room.code())).isEqualTo(1);
    }

    private Outcome attempt(CreateRoomResponse room, long dish) {
        try {
            RoomResponse after = swipeService.swipe(room.code(), room.memberToken(), dish, true);
            return after.matchedDish().id() == dish ? Outcome.MATCHED_BY_ME : Outcome.OTHER;
        } catch (RoomClosedException e) {
            return Outcome.CLOSED;
        }
    }

    private static <T> List<T> runAtOnce(List<Callable<T>> tasks) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService pool = Executors.newFixedThreadPool(tasks.size())) {
            List<Future<T>> futures = new ArrayList<>();
            for (Callable<T> task : tasks) {
                futures.add(pool.submit(() -> {
                    start.await();
                    return task.call();
                }));
            }
            start.countDown();
            List<T> results = new ArrayList<>();
            for (Future<T> future : futures) {
                results.add(future.get());
            }
            return results;
        }
    }

    private int swipeRows(String code) {
        return jdbc.queryForObject(
                "SELECT count(*) FROM swipe s JOIN room r ON r.id = s.room_id WHERE r.code = ?", Integer.class, code);
    }

    private enum Outcome { MATCHED_BY_ME, CLOSED, OTHER }
}
