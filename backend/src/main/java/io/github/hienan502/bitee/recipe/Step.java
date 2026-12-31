package io.github.hienan502.bitee.recipe;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class Step {

    @Column(nullable = false)
    private short position;

    private String title;

    @Column(nullable = false)
    private String instruction;

    protected Step() {
        // for JPA
    }

    public String getTitle() {
        return title;
    }

    public String getInstruction() {
        return instruction;
    }
}
