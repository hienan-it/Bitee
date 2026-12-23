package io.github.hienan502.bitee.dish;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class DishController {

    private final DishService dishService;

    public DishController(DishService dishService) {
        this.dishService = dishService;
    }

    /**
     * {@code GET /dishes?tags=1,5&region=NORTH&region=SOUTH}. Both parameters are optional,
     * accept comma-separated or repeated values, and combine as described in {@link DishFilter}.
     */
    @GetMapping("/dishes")
    public List<DishResponse> listDishes(
            @RequestParam(name = "tags", required = false) List<Long> tags,
            @RequestParam(name = "region", required = false) List<Region> regions) {
        return dishService.findDishes(
                tags == null ? List.of() : tags,
                regions == null ? List.of() : regions);
    }

    /** {@code GET /tags}: every tag type in display order (MEAL, TASTE, STYLE) with its tags. */
    @GetMapping("/tags")
    public List<TagGroupResponse> listTags() {
        return dishService.findTagGroups();
    }
}
