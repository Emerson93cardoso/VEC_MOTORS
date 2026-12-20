package br.com.vecmotors;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class FinanceTest {
  BigDecimal n(int i) {
    return BigDecimal.valueOf(i);
  }

  Finance.Report simulate(int down, int rate, int months) {
    return new Finance(
            n(1000), n(down), n(rate), months, n(100), n(10), n(5), n(120), n(240), n(10), n(10))
        .calculate();
  }

  @Test
  void payment() {
    var f = simulate(0, 1, 2);
    assertEquals("507.51", f.installment().toString());
    assertEquals("607.51", f.monthly().toString());
    assertEquals(0, f.schedule().getLast().balance().signum());
  }

  @Test
  void cash() {
    assertTrue(simulate(1000, 0, 12).schedule().isEmpty());
  }

  @Test
  void rounding() {
    assertEquals("333.34", simulate(0, 0, 3).schedule().getLast().payment().toString());
  }

  @Test
  void invalid() {
    assertThrows(IllegalArgumentException.class, () -> simulate(1001, 0, 1));
    assertThrows(IllegalArgumentException.class, () -> simulate(0, 1, 0));
  }
}
