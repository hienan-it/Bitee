package io.github.hienan502.bitee.dish;

import java.util.Arrays;
import java.util.Collection;
import java.util.Objects;
import java.util.List;
import java.util.Set;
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
        DishFilter filter = DishFilter.of(resolveTags(tagIds),
                regions.stream().filter(Objects::nonNull).toList());
        // The catalogue is ~100 rows, so filtering in memory is simpler than a dynamic query (ADR 005).
        return dishes.findActiveWithTags().stream()
                .filter(filter::matches)
                .map(DishResponse::from)
                .toList();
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
