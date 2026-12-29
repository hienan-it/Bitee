package io.github.hienan502.bitee.room;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface RoomRepository extends JpaRepository<Room, Long> {

    Optional<Room> findByCode(String code);

    boolean existsByCode(String code);

    /** Locks the room row until the transaction ends, so swipes in one room run one at a time (ADR 007). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Room r where r.code = :code")
    Optional<Room> findByCodeForUpdate(@Param("code") String code);

    /** {@code OPEN | EXHAUSTED → MATCHED}. Returns 1 only for the call that made the Match; a room matches at most once. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Room r set r.status = io.github.hienan502.bitee.room.RoomStatus.MATCHED, r.matchedDishId = :dishId
            where r.id = :roomId and r.status in (io.github.hienan502.bitee.room.RoomStatus.OPEN,
                io.github.hienan502.bitee.room.RoomStatus.EXHAUSTED)
            """)
    int markMatched(@Param("roomId") long roomId, @Param("dishId") long dishId);

    /** {@code OPEN → EXHAUSTED}; no effect on a room that already left {@code OPEN}. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update Room r set r.status = io.github.hienan502.bitee.room.RoomStatus.EXHAUSTED
            where r.id = :roomId and r.status = io.github.hienan502.bitee.room.RoomStatus.OPEN
            """)
    int markExhausted(@Param("roomId") long roomId);

    /** Swipes per member of the room. Native SQL so the room package does not depend on {@code swipe}. */
    @Query(value = """
            select member_id as memberId, count(*) as swipes
            from swipe where room_id = :roomId group by member_id
            """, nativeQuery = true)
    List<MemberSwipes> countSwipesPerMember(@Param("roomId") long roomId);

    /** The 3 most-liked dishes; ties go to the dish liked first (SPEC §4). */
    @Query(value = """
            select dish_id as dishId, count(*) as likes
            from swipe where room_id = :roomId and liked
            group by dish_id
            order by count(*) desc, min(id) asc
            limit 3
            """, nativeQuery = true)
    List<DishLikes> findTopLiked(@Param("roomId") long roomId);

    interface MemberSwipes {
        long getMemberId();

        long getSwipes();
    }

    interface DishLikes {
        long getDishId();

        long getLikes();
    }
}
