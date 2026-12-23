package io.github.hienan502.bitee.room;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "room")
public class Room {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, updatable = false)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RoomStatus status;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, updatable = false)
    private RoomFilters filters;

    @Column(name = "shuffle_seed", nullable = false, updatable = false)
    private long shuffleSeed;

    @Column(name = "matched_dish_id")
    private Long matchedDishId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;

    protected Room() {
        // for JPA
    }

    Room(String code, RoomFilters filters, long shuffleSeed, Instant createdAt, Instant expiresAt) {
        this.code = code;
        this.status = RoomStatus.OPEN;
        this.filters = filters;
        this.shuffleSeed = shuffleSeed;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public RoomStatus getStatus() {
        return status;
    }

    public RoomFilters getFilters() {
        return filters;
    }

    public long getShuffleSeed() {
        return shuffleSeed;
    }

    public Long getMatchedDishId() {
        return matchedDishId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }
}
