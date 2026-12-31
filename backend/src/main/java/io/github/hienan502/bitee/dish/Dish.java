package io.github.hienan502.bitee.dish;

import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;

/** A dish card. Read-only: dishes are seeded by Flyway migrations. */
@Entity
@Table(name = "dish")
public class Dish {

    @Id
    private Long id;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(name = "image_url", nullable = false)
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Region region;

    @Column(name = "price_level", nullable = false)
    private short priceLevel;

    @Column(name = "image_author")
    private String imageAuthor;

    @Column(name = "image_license")
    private String imageLicense;

    @Column(name = "image_license_url")
    private String imageLicenseUrl;

    @Column(name = "image_source_url")
    private String imageSourceUrl;

    @Column(name = "is_active", nullable = false)
    private boolean active;

    /** Something to go out for. Whether it can be cooked depends on having a recipe (ADR 015). */
    @Column(name = "eat_out", nullable = false)
    private boolean eatOut;

    @ManyToMany
    @JoinTable(
            name = "dish_tag",
            joinColumns = @JoinColumn(name = "dish_id"),
            inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<Tag> tags = new HashSet<>();

    protected Dish() {
        // for JPA
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getImageAuthor() {
        return imageAuthor;
    }

    public String getImageLicense() {
        return imageLicense;
    }

    public String getImageLicenseUrl() {
        return imageLicenseUrl;
    }

    public String getImageSourceUrl() {
        return imageSourceUrl;
    }

    public Region getRegion() {
        return region;
    }

    public short getPriceLevel() {
        return priceLevel;
    }

    public boolean isActive() {
        return active;
    }

    public boolean isEatOut() {
        return eatOut;
    }

    public Set<Tag> getTags() {
        return tags;
    }
}
