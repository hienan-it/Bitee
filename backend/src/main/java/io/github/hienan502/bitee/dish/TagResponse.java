package io.github.hienan502.bitee.dish;

public record TagResponse(long id, String name, TagType type) {

    static TagResponse from(Tag tag) {
        return new TagResponse(tag.getId(), tag.getName(), tag.getType());
    }
}
