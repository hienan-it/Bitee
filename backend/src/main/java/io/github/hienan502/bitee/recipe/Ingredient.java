package io.github.hienan502.bitee.recipe;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** One ingredient line. The amount is text ("1,5 muỗng canh", "một ít"): nothing is calculated from it. */
@Embeddable
public class Ingredient {

    @Column(nullable = false)
    private short position;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String amount;

    private String note;

    protected Ingredient() {
        // for JPA
    }

    public String getName() {
        return name;
    }

    public String getAmount() {
        return amount;
    }

    public String getNote() {
        return note;
    }
}
