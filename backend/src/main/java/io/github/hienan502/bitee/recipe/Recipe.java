package io.github.hienan502.bitee.recipe;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/** How to cook a dish (ADR 015). Read-only: recipes are seeded by Flyway migrations. */
@Entity
@Table(name = "recipe")
public class Recipe {

    @Id
    @Column(name = "dish_id")
    private Long dishId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DishRole role;

    @Column(name = "servings_min", nullable = false)
    private short servingsMin;

    @Column(name = "servings_max", nullable = false)
    private short servingsMax;

    @Column(name = "minutes_min", nullable = false)
    private short minutesMin;

    @Column(name = "minutes_max", nullable = false)
    private short minutesMax;

    @Column(name = "time_note")
    private String timeNote;

    private String note;

    @Column(nullable = false)
    private String source;

    @Column(name = "source_url")
    private String sourceUrl;

    @ElementCollection
    @CollectionTable(name = "recipe_ingredient", joinColumns = @JoinColumn(name = "dish_id"))
    @OrderBy("position")
    private List<Ingredient> ingredients = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "recipe_step", joinColumns = @JoinColumn(name = "dish_id"))
    @OrderBy("position")
    private List<Step> steps = new ArrayList<>();

    protected Recipe() {
        // for JPA
    }

    public Long getDishId() {
        return dishId;
    }

    public DishRole getRole() {
        return role;
    }

    public short getServingsMin() {
        return servingsMin;
    }

    public short getServingsMax() {
        return servingsMax;
    }

    public short getMinutesMin() {
        return minutesMin;
    }

    public short getMinutesMax() {
        return minutesMax;
    }

    public String getTimeNote() {
        return timeNote;
    }

    public String getNote() {
        return note;
    }

    public String getSource() {
        return source;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public List<Ingredient> getIngredients() {
        return ingredients;
    }

    public List<Step> getSteps() {
        return steps;
    }
}
