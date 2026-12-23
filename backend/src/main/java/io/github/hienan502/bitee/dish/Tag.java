package io.github.hienan502.bitee.dish;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A filter tag such as "Cay" or "Món nước". Read-only: tags are seeded by Flyway. */
@Entity
@Table(name = "tag")
public class Tag {

    @Id
    private Long id;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TagType type;

    protected Tag() {
        // for JPA
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public TagType getType() {
        return type;
    }
}
