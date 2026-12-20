package br.com.vecmotors;

import org.springframework.boot.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("demo")
record Demo(JdbcTemplate db, BCryptPasswordEncoder encoder) implements ApplicationRunner {
  public void run(ApplicationArguments args) {
    var pass = encoder.encode(System.getenv("DEMO_PASSWORD"));
    for (var email :
        new String[] {"admin@example.test", "seller@example.test", "buyer@example.test"})
      db.update(
          "insert into users(email,password,admin) values(?,?,?) on conflict do nothing",
          email,
          pass,
          email.startsWith("admin"));
    if (db.queryForObject("select count(*) from listings", Integer.class) > 0) return;
    String[] models = {
      "Honda Civic",
      "Jeep Compass",
      "Chevrolet Onix",
      "Toyota Corolla",
      "Honda HR-V",
      "BYD Dolphin",
      "BMW 320i",
      "Volkswagen T-Cross",
      "Hyundai HB20",
      "Toyota Hilux"
    };
    for (int i = 0; i < 30; i++) {
      int price =
          new int[] {115, 145, 65, 132, 119, 121, 228, 106, 74, 209}[i % 10] * 1000 + i / 10 * 2400;
      db.update(
          "insert into"
              + " listings(owner,model,year,km,city,body,fuel,gearbox,description,price,reference,status)"
              + " select id,?,?,?,?,?,?,?,?,?,?,'ACTIVE' from users where"
              + " email='seller@example.test'",
          models[i % 10],
          2022 + i / 10,
          12000 + i * 1430,
          new String[] {"São Paulo, SP", "Curitiba, PR", "Campinas, SP", "Santos, SP"}[i % 4],
          i % 10 == 9 ? "Picape" : new String[] {"Sedan", "SUV", "Hatch"}[(i % 10) % 3],
          i % 10 == 5 ? "Elétrico" : i % 10 == 9 ? "Diesel" : i % 10 == 6 ? "Gasolina" : "Flex",
          "Automático",
          "Anúncio fictício para demonstração.",
          price,
          price + 5000 - (i % 4) * 2000);
    }
  }
}
