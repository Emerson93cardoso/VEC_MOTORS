package br.com.vecmotors;

import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class Security {
  @Bean
  BCryptPasswordEncoder encoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  UserDetailsService accounts(JdbcTemplate db) {
    return email ->
        db
            .query(
                "select * from users where email=?",
                (rs, n) ->
                    User.withUsername(rs.getString("email"))
                        .password(rs.getString("password"))
                        .roles(rs.getBoolean("admin") ? "ADMIN" : "USER")
                        .build(),
                email)
            .stream()
            .findFirst()
            .orElseThrow(() -> new UsernameNotFoundException("Invalid account"));
  }

  @Bean
  SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(
            a ->
                a.requestMatchers(
                        "/api/match",
                        "/api/session",
                        "/api/register",
                        "/api/catalog",
                        "/api/photos/*",
                        "/api/finance",
                        "/api/history/*",
                        "/actuator/health")
                    .permitAll()
                    .requestMatchers("/api/admin/**")
                    .hasRole("ADMIN")
                    .anyRequest()
                    .authenticated())
        .formLogin(
            f ->
                f.loginProcessingUrl("/api/login")
                    .successHandler((q, r, u) -> r.setStatus(204))
                    .failureHandler((q, r, e) -> r.setStatus(401))
                    .permitAll())
        .logout(l -> l.logoutUrl("/api/logout").logoutSuccessHandler((q, r, u) -> r.setStatus(204)))
        .exceptionHandling(e -> e.authenticationEntryPoint((q, r, x) -> r.setStatus(401)))
        .build();
  }
}
