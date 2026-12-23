package io.github.hienan502.bitee.room;

import java.security.SecureRandom;

import org.springframework.stereotype.Component;

/**
 * Random 6-character room codes (SPEC §2). Upper-case letters and digits without the
 * look-alikes 0/O and 1/I, so a code read aloud or typed from a screen stays unambiguous.
 */
@Component
public class RoomCodeGenerator {

    static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    static final int LENGTH = 6;

    private final SecureRandom random = new SecureRandom();

    public String next() {
        StringBuilder code = new StringBuilder(LENGTH);
        for (int i = 0; i < LENGTH; i++) {
            code.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return code.toString();
    }
}
