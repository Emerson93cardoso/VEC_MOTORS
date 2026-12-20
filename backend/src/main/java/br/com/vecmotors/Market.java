package br.com.vecmotors;

import jakarta.validation.*;
import jakarta.validation.constraints.*;
import java.io.*;
import java.math.*;
import java.security.Principal;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.stereotype.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class Market {
  private final JdbcTemplate db;
  private final BCryptPasswordEncoder encoder;

  public Market(JdbcTemplate db, BCryptPasswordEncoder encoder) {
    this.db = db;
    this.encoder = encoder;
  }

  @ExceptionHandler({
    IllegalArgumentException.class,
    org.springframework.dao.DuplicateKeyException.class
  })
  ProblemDetail invalid() {
    return ProblemDetail.forStatusAndDetail(
        HttpStatus.BAD_REQUEST, "Confira os dados ou tente outra opção.");
  }

  UUID user(Principal p) {
    return db.queryForObject("select id from users where email=?", UUID.class, p.getName());
  }

  void check(boolean ok) {
    if (!ok) throw new ResponseStatusException(HttpStatus.CONFLICT);
  }

  @GetMapping("/session")
  Map<String, Object> session(Principal p, CsrfToken csrf) {
    var data = new HashMap<String, Object>();
    data.put("token", csrf.getToken());
    if (p != null)
      data.putAll(db.queryForMap("select id,email,admin from users where email=?", p.getName()));
    return data;
  }

  record Signup(
      @NotBlank @Email @Size(max = 150) String email,
      @NotBlank @Size(min = 10, max = 64) String password) {}

  @PostMapping("/register")
  void register(@Valid @RequestBody Signup s) {
    db.update(
        "insert into users(email,password) values(?,?)",
        s.email.toLowerCase(Locale.ROOT),
        encoder.encode(s.password));
  }

  @PostMapping("/finance")
  Finance.Report finance(@Valid @RequestBody Finance f) {
    return f.calculate();
  }

  static final String SELECT =
      "select l.*, (select id from images where listing=l.id order by id limit 1) photo, (select string_agg(id::text,',' order by id) from images where listing=l.id) gallery from"
          + " listings l ";

  @GetMapping("/catalog")
  Object catalog() {
    return db.queryForList(SELECT + "where status='ACTIVE' order by created desc,model,id");
  }

  @GetMapping("/history/{id}")
  Object history(@PathVariable UUID id) {
    return db.queryForList(
        "select h.* from history h join listings l on l.id=h.listing where listing=? and"
            + " status='ACTIVE' order by h.created",
        id);
  }

  @GetMapping("/admin")
  Object pending() {
    return db.queryForList(SELECT + "where status='PENDING_REVIEW'");
  }

  @GetMapping("/mine")
  Object mine(Principal p) {
    var u = user(p);
    return Map.of(
        "cars",
        db.queryForList(SELECT + "where owner=? order by created desc", u),
        "favorites",
        db.queryForList("select listing from favorites where account=?", UUID.class, u),
        "offers",
        db.queryForList(
            "select o.*,l.model,l.owner from offers o join listings l on o.listing=l.id where"
                + " buyer=? or owner=? order by o.created desc",
            u,
            u),
        "messages",
        db.queryForList(
            "select message from notifications where account=? order by created desc",
            String.class,
            u));
  }

  record Ad(
      @NotBlank @Size(max = 100) String model,
      @Min(1900) @Max(2030) int year,
      @PositiveOrZero int km,
      @NotBlank String city,
      @NotBlank String body,
      @NotBlank String fuel,
      @NotBlank String gearbox,
      @Size(max = 3000) String description,
      @NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal price) {}

  @PostMapping("/cars")
  @Transactional
  public UUID create(Principal p, @Valid @RequestBody Ad a) {
    var id = UUID.randomUUID();
    db.update(
        "insert into"
            + " listings(id,owner,model,year,km,city,body,fuel,gearbox,description,price,status)"
            + " values(?,?,?,?,?,?,?,?,?,?,?,'DRAFT')",
        id,
        user(p),
        a.model,
        a.year,
        a.km,
        a.city,
        a.body,
        a.fuel,
        a.gearbox,
        a.description,
        a.price);
    db.update("insert into history values(?,?,now())", id, a.price);
    return id;
  }

  @PostMapping("/submit/{id}")
  void submit(Principal p, @PathVariable UUID id) {
    check(
        db.update(
                "update listings set status='PENDING_REVIEW' where owner=? and id=? and status in"
                    + " ('DRAFT','PAUSED')",
                user(p),
                id)
            == 1);
  }

  @PostMapping("/pause/{id}")
  void pause(Principal p, @PathVariable UUID id) {
    check(
        db.update(
                "update listings set status='PAUSED' where owner=? and id=? and status='ACTIVE'",
                user(p),
                id)
            == 1);
  }

  @PostMapping("/admin/{id}")
  void approve(@PathVariable UUID id, @RequestParam boolean accept) {
    check(
        db.update(
                "update listings set status=? where id=? and status='PENDING_REVIEW'",
                accept ? "ACTIVE" : "REJECTED",
                id)
            == 1);
  }

  @PostMapping("/photos/{id}")
  @Transactional
  public void upload(Principal p, @PathVariable UUID id, @RequestParam MultipartFile file)
      throws IOException {
    check(
        p != null
            && !db.queryForList(
                    "select id from listings where owner=? and id=? and status='DRAFT' for update",
                    user(p),
                    id)
                .isEmpty());
    check(db.queryForObject("select count(*) from images where listing=?", Integer.class, id) < 15);
    try (var in = ImageIO.createImageInputStream(file.getInputStream())) {
      var readers = ImageIO.getImageReaders(in);
      check(readers.hasNext());
      var reader = readers.next();
      try {
        reader.setInput(in);
        check(
            reader.getFormatName().equalsIgnoreCase("jpeg")
                && (long) reader.getWidth(0) * reader.getHeight(0) <= 16000000);
        var out = new ByteArrayOutputStream();
        ImageIO.write(reader.read(0), "jpg", out);
        db.update("insert into images(listing,data) values(?,?)", id, out.toByteArray());
      } finally {
        reader.dispose();
      }
    }
  }

  @GetMapping(value = "/photos/{id}", produces = "image/jpeg")
  byte[] photo(@PathVariable UUID id, Principal p) {
    return db
        .queryForList(
            "select data from images join listings on listings.id=listing where images.id=? and"
                + " (status='ACTIVE' or owner=? or exists(select 1 from users where email=? and"
                + " admin))",
            byte[].class,
            id,
            p == null ? null : user(p),
            p == null ? "" : p.getName())
        .stream()
        .findFirst()
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  @PostMapping("/favorite/{id}")
  void favorite(Principal p, @PathVariable UUID id, @RequestParam boolean add) {
    if (add)
      db.update(
          "insert into favorites select ?,id from listings where id=? and status='ACTIVE' on"
              + " conflict do nothing",
          user(p),
          id);
    else db.update("delete from favorites where account=? and listing=?", user(p), id);
  }

  record Value(@NotNull @Positive @Digits(integer = 10, fraction = 2) BigDecimal amount) {}

  @PostMapping("/alert/{id}")
  void alert(Principal p, @PathVariable UUID id, @Valid @RequestBody Value v) {
    db.update(
        "insert into alerts select ?,id,? from listings where id=? and status='ACTIVE' on"
            + " conflict(account,listing) do update set target=excluded.target",
        user(p),
        v.amount,
        id);
  }

  @PostMapping("/price/{id}")
  @Transactional
  public void price(Principal p, @PathVariable UUID id, @Valid @RequestBody Value v) {
    check(
        db.update(
                "update listings set price=? where id=? and owner=? and status='ACTIVE' and"
                    + " price<>?",
                v.amount,
                id,
                user(p),
                v.amount)
            == 1);
    db.update("insert into history values(?,?,now())", id, v.amount);
    db.update(
        "insert into notifications select account,model||' por R$ '||price,now() from alerts join"
            + " listings on listing=id where listing=? and price<=target",
        id);
  }

  @PostMapping("/offer/{id}")
  @Transactional
  public void offer(
      Principal p, @PathVariable UUID id, @RequestParam UUID key, @Valid @RequestBody Value v) {
    var u = user(p);
    check(
        !db.queryForList(
                "select id from listings where owner<>? and id=? and status='ACTIVE' for update",
                u,
                id)
            .isEmpty());
    db.update(
        "insert into offers(id,listing,buyer,amount) values(?,?,?,?) on conflict do nothing",
        key,
        id,
        u,
        v.amount);
    check(
        !db.queryForList(
                "select id from offers where id=? and listing=? and buyer=? and amount=?",
                key,
                id,
                u,
                v.amount)
            .isEmpty());
  }

  @PostMapping("/decide/{id}")
  @Transactional
  public void decide(Principal p, @PathVariable UUID id, @RequestParam boolean accept) {
    var cars =
        db.queryForList(
            "select l.id from listings l join offers o on l.id=o.listing where o.id=? and owner=?"
                + " and l.status='ACTIVE' for update of l",
            UUID.class,
            id,
            user(p));
    check(!cars.isEmpty());
    var car = cars.getFirst();
    check(
        db.update(
                "update offers set status=? where id=? and status='PENDING'",
                accept ? "ACCEPTED" : "REJECTED",
                id)
            == 1);
    if (accept) {
      db.update("update listings set status='RESERVED' where id=?", car);
      db.update("update offers set status='REJECTED' where listing=? and status='PENDING'", car);
    }
  }
}
