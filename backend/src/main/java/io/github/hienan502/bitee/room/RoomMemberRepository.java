package io.github.hienan502.bitee.room;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomMemberRepository extends JpaRepository<RoomMember, Long> {

    List<RoomMember> findByRoomOrderByIdAsc(Room room);
}
