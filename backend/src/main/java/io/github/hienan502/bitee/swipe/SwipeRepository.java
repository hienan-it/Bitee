package io.github.hienan502.bitee.swipe;

import java.time.Instant;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SwipeRepository extends JpaRepository<Swipe, Long> {

    /**
     * Records a swipe unless this member already swiped this dish in this room (SPEC §4).
     * {@code ON CONFLICT DO NOTHING} instead of catching the unique violation, because a failed
     * statement aborts the whole Postgres transaction.
     *
     * @return 1 if inserted, 0 if it was a duplicate
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = """
            insert into swipe (room_id, member_id, dish_id, liked, created_at)
            values (:roomId, :memberId, :dishId, :liked, :createdAt)
            on conflict (room_id, member_id, dish_id) do nothing
            """, nativeQuery = true)
    int insertIfAbsent(@Param("roomId") long roomId, @Param("memberId") long memberId,
            @Param("dishId") long dishId, @Param("liked") boolean liked, @Param("createdAt") Instant createdAt);

    boolean existsByRoomIdAndMemberIdAndDishId(long roomId, long memberId, long dishId);

    long countByRoomIdAndDishIdAndLikedTrue(long roomId, long dishId);

    long countByMemberId(long memberId);
}
