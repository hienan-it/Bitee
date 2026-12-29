package io.github.hienan502.bitee.dish;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface DishRepository extends JpaRepository<Dish, Long> {

    /** Active dishes with their tags loaded in the same query, ordered by id (SPEC §3). */
    @Query("select distinct d from Dish d left join fetch d.tags where d.active = true order by d.id")
    List<Dish> findActiveWithTags();

    boolean existsByIdAndActiveTrue(long id);
}
