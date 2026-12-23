package io.github.hienan502.bitee.room;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashSet;
import java.util.Set;

import org.junit.jupiter.api.Test;

class RoomCodeGeneratorTest {

    private final RoomCodeGenerator generator = new RoomCodeGenerator();

    @Test
    void codesAreSixUnambiguousUrlSafeCharacters() {
        for (int i = 0; i < 1_000; i++) {
            assertThat(generator.next()).matches("[A-HJ-NP-Z2-9]{6}");
        }
    }

    @Test
    void codesVary() {
        Set<String> seen = new HashSet<>();
        for (int i = 0; i < 1_000; i++) {
            seen.add(generator.next());
        }
        // 32^6 ≈ 1e9 codes: a handful of collisions in 1,000 would already mean a broken generator.
        assertThat(seen).hasSizeGreaterThan(990);
    }
}
