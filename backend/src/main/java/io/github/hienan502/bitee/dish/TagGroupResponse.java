package io.github.hienan502.bitee.dish;

import java.util.List;

/** One group of the filter UI: all tags of one type. */
public record TagGroupResponse(TagType type, List<TagResponse> tags) {
}
