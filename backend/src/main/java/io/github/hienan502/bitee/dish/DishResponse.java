package io.github.hienan502.bitee.dish;

import java.util.Comparator;
import java.util.List;

public record DishResponse(
        long id,
        String name,
        String description,
        String imageUrl,
        Region region,
        int priceLevel,
        List<TagResponse> tags) {

    static DishResponse from(Dish dish) {
        List<TagResponse> tags = dish.getTags().stream()
                .sorted(Comparator.comparing(Tag::getId))
                .map(TagResponse::from)
                .toList();
        return new DishResponse(dish.getId(), dish.getName(), dish.getDescription(),
                dish.getImageUrl(), dish.getRegion(), dish.getPriceLevel(), tags);
    }
}
