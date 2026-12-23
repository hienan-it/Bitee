package io.github.hienan502.bitee.room;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "room_member")
public class RoomMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "room_id", nullable = false, updatable = false)
    private Room room;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "session_token", nullable = false, updatable = false)
    private String sessionToken;

    @Column(name = "joined_at", nullable = false, updatable = false)
    private Instant joinedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    protected RoomMember() {
        // for JPA
    }

    RoomMember(Room room, String displayName, String sessionToken, Instant joinedAt) {
        this.room = room;
        this.displayName = displayName;
        this.sessionToken = sessionToken;
        this.joinedAt = joinedAt;
    }

    public Long getId() {
        return id;
    }

    public Room getRoom() {
        return room;
    }

    public String getDisplayName() {
        return displayName;
    }

    public String getSessionToken() {
        return sessionToken;
    }

    public Instant getJoinedAt() {
        return joinedAt;
    }

    public Instant getFinishedAt() {
        return finishedAt;
    }
}
