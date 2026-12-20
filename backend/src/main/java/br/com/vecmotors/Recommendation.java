package br.com.vecmotors;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
class Recommendation {
  private final JdbcTemplate db;

  Recommendation(JdbcTemplate db) {
    this.db = db;
  }

  record Budget(
      @NotNull @Positive BigDecimal budget,
      @NotNull @PositiveOrZero BigDecimal down,
      @NotNull @Min(0) @Max(5) BigDecimal rate,
      @Min(1) @Max(96) int months,
      @NotNull @PositiveOrZero BigDecimal running,
      String preference) {}

  record Match(UUID id, BigDecimal monthly, int score, String reason) {}

  @PostMapping("/api/match")
  List<Match> match(@Valid @RequestBody Budget b) {
    return db
        .query(
            "select id,price,body from listings where status='ACTIVE' order by id",
            (rs, i) -> {
              var price = rs.getBigDecimal("price");
              var f =
                  new Finance(
                      price,
                      b.down.min(price),
                      b.rate,
                      b.months,
                      BigDecimal.ZERO,
                      BigDecimal.ONE,
                      BigDecimal.ZERO,
                      BigDecimal.ZERO,
                      BigDecimal.ZERO,
                      b.running,
                      BigDecimal.ZERO);
              var cost = f.calculate().monthly();
              boolean preferred =
                  b.preference == null
                      || b.preference.isBlank()
                      || rs.getString("body").equalsIgnoreCase(b.preference);
              int savings =
                  b.budget
                      .subtract(cost)
                      .multiply(BigDecimal.valueOf(40))
                      .divide(b.budget, 0, RoundingMode.DOWN)
                      .intValue();
              return new Match(
                  rs.getObject("id", UUID.class),
                  cost,
                  40 + savings + (preferred ? 20 : 0),
                  "Dentro do limite +40 · Folga +"
                      + savings
                      + " · Perfil de carroceria +"
                      + (preferred ? 20 : 0));
            })
        .stream()
        .filter(m -> m.monthly.compareTo(b.budget) <= 0)
        .sorted(Comparator.comparingInt(Match::score).reversed())
        .toList();
  }
}
