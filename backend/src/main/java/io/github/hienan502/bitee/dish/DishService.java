package io.github.hienan502.bitee.dish;

import java.util.Arrays;
import java.util.Collection;
import java.util.Objects;
import java.util.List;
import java.util.Set;
import java.util.function.Predicate;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DishService {

    private final DishRepository dishes;
    private final TagRepository tags;

    public DishService(DishRepository dishes, TagRepository tags) {
        this.dishes = dishes;
        this.tags = tags;
    }

    /**
     * Active dishes matching the given tag ids and regions, ordered by id.
     *
     * @throws UnknownTagException if a tag id does not exist
     */
    @Transactional(readOnly = true)
    public List<DishResponse> findDishes(Collection<Long> tagIds, Collection<Region> regions) {
        return find(tagIds, regions, dish -> true);
    }

    /** Like {@link #findDishes}, without the dishes that are only cooked at home (ADR 015). */
    @Transactional(readOnly = true)
    public List<DishResponse> findEatOutDishes(Collection<Long> tagIds, Collection<Region> regions) {
        return find(tagIds, regions, Dish::isEatOut);
    }

    private List<DishResponse> find(Collection<Long> tagIds, Collection<Region> regions, Predicate<Dish> mode) {
        DishFilter filter = DishFilter.of(resolveTags(tagIds),
                regions.stream().filter(Objects::nonNull).toList());
        // The catalogue is ~100 rows, so filtering in memory is simpler than a dynamic query (ADR 005).
        return dishes.findActiveWithTags().stream()
                .filter(mode)
                .filter(filter::matches)
                .map(DishResponse::from)
                .toList();
    }

    /** One dish by id, active or not: a room keeps its Match even if the dish is retired later. */
    @Transactional(readOnly = true)
    public DishResponse getDish(long id) {
        return dishes.findById(id).map(DishResponse::from).orElseThrow(() -> new UnknownDishException(id));
    }

    /** @throws UnknownDishException if the dish does not exist or is not active */
    @Transactional(readOnly = true)
    public void requireActive(long id) {
        if (!dishes.existsByIdAndActiveTrue(id)) {
            throw new UnknownDishException(id);
        }
    }

    @Transactional(readOnly = true)
    public List<TagGroupResponse> findTagGroups() {
        List<Tag> all = tags.findAllByOrderByIdAsc();
        return Arrays.stream(TagType.values())
                .map(type -> new TagGroupResponse(type, all.stream()
                        .filter(tag -> tag.getType() == type)
                        .map(TagResponse::from)
                        .toList()))
                .toList();
    }

    private List<Tag> resolveTags(Collection<Long> tagIds) {
        // Blank items ("tags=1,,2") are ignored rather than rejected.
        Set<Long> wanted = tagIds.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        List<Tag> found = tags.findAllById(wanted);
        if (found.size() != wanted.size()) {
            Set<Long> foundIds = found.stream().map(Tag::getId).collect(Collectors.toSet());
            throw new UnknownTagException(wanted.stream().filter(id -> !foundIds.contains(id)).sorted().toList());
        }
        return found;
    }
}
