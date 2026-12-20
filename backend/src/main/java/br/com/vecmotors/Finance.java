package br.com.vecmotors;

import jakarta.validation.constraints.*;
import java.math.*;
import java.util.*;

public record Finance(
    @NotNull @Positive BigDecimal price,
    @NotNull @PositiveOrZero BigDecimal down,
    @NotNull @Min(0) @Max(100) BigDecimal rate,
    @Min(1) @Max(120) int months,
    @NotNull @PositiveOrZero BigDecimal distance,
    @NotNull @Positive BigDecimal efficiency,
    @NotNull @PositiveOrZero BigDecimal fuel,
    @NotNull @PositiveOrZero BigDecimal insurance,
    @NotNull @PositiveOrZero BigDecimal tax,
    @NotNull @PositiveOrZero BigDecimal maintenance,
    @NotNull @PositiveOrZero BigDecimal extra) {
  public record Payment(int month, BigDecimal interest, BigDecimal payment, BigDecimal balance) {}

  public record Report(
      BigDecimal principal,
      BigDecimal installment,
      BigDecimal interest,
      BigDecimal total,
      BigDecimal running,
      BigDecimal monthly,
      List<Payment> schedule) {}

  static BigDecimal money(BigDecimal x) {
    return x.setScale(2, RoundingMode.HALF_UP);
  }

  public Report calculate() {
    if (down.compareTo(price) > 0
        || months < 1
        || months > 120
        || rate.signum() < 0
        || efficiency.signum() <= 0) throw new IllegalArgumentException();
    var ctx = MathContext.DECIMAL128;
    var principal = money(price.subtract(down));
    var r = rate.movePointLeft(2);
    var factor = BigDecimal.ONE.add(r).pow(months, ctx);
    var installment =
        money(
            r.signum() == 0
                ? principal.divide(BigDecimal.valueOf(months), ctx)
                : principal
                    .multiply(r)
                    .multiply(factor)
                    .divide(factor.subtract(BigDecimal.ONE), ctx));
    var balance = principal;
    var interest = BigDecimal.ZERO;
    List<Payment> schedule = new ArrayList<>();
    for (int i = 1; i <= months && balance.signum() > 0; i++) {
      var charge = money(balance.multiply(r));
      interest = interest.add(charge);
      var due = balance.add(charge);
      var payment = i == months ? due : installment.min(due);
      balance = due.subtract(payment);
      schedule.add(new Payment(i, charge, payment, balance));
    }
    var running =
        money(
            distance
                .multiply(fuel)
                .divide(efficiency, ctx)
                .add(insurance.add(tax).divide(BigDecimal.valueOf(12), ctx))
                .add(maintenance)
                .add(extra));
    return new Report(
        principal,
        installment,
        interest,
        price.add(interest),
        running,
        running.add(installment),
        schedule);
  }
}
