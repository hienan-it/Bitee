package io.github.hienan502.bitee.room;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoomMemberRepository extends JpaRepository<RoomMember, Long> {

    List<RoomMember> findByRoomOrderByIdAsc(Room room);

    Optional<RoomMember> findBySessionToken(String sessionToken);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update RoomMember m set m.finishedAt = :at where m.id = :memberId and m.finishedAt is null")
    int markFinished(@Param("memberId") long memberId, @Param("at") Instant at);

    @Query("select count(m) from RoomMember m where m.room.id = :roomId and m.finishedAt is null")
    long countUnfinished(@Param("roomId") long roomId);
}
