package io.github.hienan502.bitee.swipe;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * One member's decision on one card. Rows are written with {@code INSERT ... ON CONFLICT DO NOTHING}
 * ({@link SwipeRepository#insertIfAbsent}), so this mapping is read-only.
 */
@Entity
@Table(name = "swipe")
public class Swipe {

    @Id
    private Long id;

    @Column(name = "room_id", nullable = false)
    private long roomId;

    @Column(name = "member_id", nullable = false)
    private long memberId;

    @Column(name = "dish_id", nullable = false)
    private long dishId;

    @Column(nullable = false)
    private boolean liked;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Swipe() {
        // for JPA
    }

    public Long getId() {
        return id;
    }

    public long getRoomId() {
        return roomId;
    }

    public long getMemberId() {
        return memberId;
    }

    public long getDishId() {
        return dishId;
    }

    public boolean isLiked() {
        return liked;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
