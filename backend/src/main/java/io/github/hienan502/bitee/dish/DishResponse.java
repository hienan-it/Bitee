package io.github.hienan502.bitee.dish;

import java.util.Comparator;
import java.util.List;

/**
 * @param imageCredit where the image comes from; {@code null} while the dish uses a placeholder
 */
public record DishResponse(
        long id,
        String name,
        String description,
        String imageUrl,
        ImageCredit imageCredit,
        Region region,
        int priceLevel,
        List<TagResponse> tags) {

    /**
     * Attribution shown with the image (ADR 011).
     *
     * @param author as given by the source; may be {@code null} for public-domain images
     * @param license short name, e.g. {@code CC BY-SA 4.0} or {@code CC0}
     * @param licenseUrl link to the licence text; may be {@code null} for public domain
     * @param sourceUrl page the image was taken from
     */
    public record ImageCredit(String author, String license, String licenseUrl, String sourceUrl) {
    }

    static DishResponse from(Dish dish) {
        List<TagResponse> tags = dish.getTags().stream()
                .sorted(Comparator.comparing(Tag::getId))
                .map(TagResponse::from)
                .toList();
        ImageCredit credit = dish.getImageLicense() == null ? null
                : new ImageCredit(dish.getImageAuthor(), dish.getImageLicense(), dish.getImageLicenseUrl(),
                        dish.getImageSourceUrl());
        return new DishResponse(dish.getId(), dish.getName(), dish.getDescription(),
                dish.getImageUrl(), credit, dish.getRegion(), dish.getPriceLevel(), tags);
    }
}
