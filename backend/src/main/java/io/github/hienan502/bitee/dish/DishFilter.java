package io.github.hienan502.bitee.dish;

import java.util.Collection;
import java.util.EnumMap;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Decides whether a dish matches the chosen tags and regions (ADR 005).
 *
 * <ul>
 *   <li>Tags of the same type are OR-ed: "Bữa sáng" or "Bữa trưa".</li>
 *   <li>Tag types are AND-ed: (a chosen MEAL tag) and (a chosen TASTE tag).</li>
 *   <li>Regions are OR-ed. {@code NATIONWIDE} is a region like the others: a dish from
 *       {@code NATIONWIDE} matches only when {@code NATIONWIDE} is chosen.</li>
 *   <li>No tags or no regions chosen means no restriction on that part.</li>
 * </ul>
 *
 * Kept free of JPA so it can be reused for room decks (P1-2) and unit-tested on its own.
 */
public record DishFilter(Map<TagType, Set<Long>> tagIdsByType, Set<Region> regions) {

    public static final DishFilter NONE = new DishFilter(Map.of(), Set.of());

    public DishFilter {
        if (tagIdsByType.values().stream().anyMatch(Set::isEmpty)) {
            // An empty group would match nothing, which is never what "no tags of this type" means.
            throw new IllegalArgumentException("Tag type with no tag ids");
        }
        tagIdsByType = tagIdsByType.entrySet().stream()
                .collect(Collectors.toUnmodifiableMap(Map.Entry::getKey, e -> Set.copyOf(e.getValue())));
        regions = Set.copyOf(regions);
    }

    /** Builds a filter from already-resolved tags (their types decide the grouping). */
    public static DishFilter of(Collection<Tag> tags, Collection<Region> regions) {
        Map<TagType, Set<Long>> byType = tags.stream().collect(Collectors.groupingBy(
                Tag::getType,
                () -> new EnumMap<>(TagType.class),
                Collectors.mapping(Tag::getId, Collectors.toSet())));
        return new DishFilter(byType, Set.copyOf(regions));
    }

    public boolean matches(Region dishRegion, Set<Long> dishTagIds) {
        if (!regions.isEmpty() && !regions.contains(dishRegion)) {
            return false;
        }
        return tagIdsByType.values().stream()
                .allMatch(wanted -> wanted.stream().anyMatch(dishTagIds::contains));
    }

    public boolean matches(Dish dish) {
        Set<Long> tagIds = dish.getTags().stream().map(Tag::getId).collect(Collectors.toSet());
        return matches(dish.getRegion(), tagIds);
    }
}
