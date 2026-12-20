"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import {
  Heart,
  ArrowUpRight,
  Search,
  Moon,
  Sun,
  Plus,
  Scale,
  X,
  MapPin,
} from "lucide-react";
type Car = {
  id: string;
  model: string;
  body: string;
  km: number;
  year: number;
  price: number;
  reference: number;
  city: string;
  fuel: string;
  gearbox: string;
  description: string;
  photo?: string;
  gallery?: string;
  status: string;
};
type Account = { id?: string; token: string; admin: boolean; email: string };
type Desk = {
  cars: Car[];
  favorites: string[];
  offers: {
    id: string;
    owner: string;
    model: string;
    amount: number;
    status: string;
  }[];
  messages: string[];
};
type Report = {
  installment: number;
  interest: number;
  total: number;
  running: number;
  monthly: number;
  schedule: {
    month: number;
    interest: number;
    payment: number;
    balance: number;
  }[];
};
const cash = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const blank: Desk = { cars: [], favorites: [], offers: [], messages: [] };
const label: Record<string, string> = {
  PENDING: "Em análise",
  ACTIVE: "Ativo",
  RESERVED: "Reservado",
  PENDING_REVIEW: "Em revisão",
  DRAFT: "Rascunho",
  REJECTED: "Recusado",
  ACCEPTED: "Aceito",
  PAUSED: "Pausado",
};
function Gallery({ car }: { car: Car }) {
  const [index, setIndex] = useState(0);
  const pictures = car.gallery?.split(",") || [];
  return (
    <>
      <Picture c={{ ...car, photo: pictures[index] || car.photo }} />
      {pictures.length > 1 && (
        <div className="row">
          {pictures.map((id, i) => (
            <button
              type="button"
              key={id}
              className={index === i ? "primary" : ""}
              onClick={() => setIndex(i)}
              aria-pressed={i === index}
            >
              Foto {i + 1}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
function Picture({ c }: { c: Car }) {
  if (c.photo)
    return (
      <img className="photo" alt={c.model} src={"/api/photos/" + c.photo} />
    );
  const high = c.body === "SUV" || c.body === "Picape",
    short = c.body === "Hatch";
  const color = ["#374c67", "#a1432e", "#596168", "#1c696b", "#808da2"][
    c.model.charCodeAt(0) % 5
  ];
  return (
    <svg
      className="photo"
      viewBox="0 0 400 210"
      aria-label={"Ilustração de " + c.body}
      role="img"
    >
      <ellipse cx="202" cy="166" rx="166" ry="9" fill="#243853" opacity=".17" />
      <g transform={high ? "translate(0 -10) scale(1 1.05)" : ""}>
        <path
          fill={color}
          d={
            "M30 141L42 111L109 95 Q154 " +
            (high ? 43 : 54) +
            " 186 " +
            (high ? 43 : 54) +
            " H" +
            (short || high ? 314 : 243) +
            " L329 92L362 102L370 149L340 157H44Z"
          }
        />
        <path
          fill="#132133"
          stroke="#cbd5e1"
          strokeWidth="3"
          d={
            "M127 94L168 " +
            (high ? 54 : 64) +
            " H" +
            (high || short ? 302 : 241) +
            " L304 91Z"
          }
        />
        <path stroke={color} strokeWidth="8" d="M211 49L214 99M269 50L274 95" />
        <path fill="#fff" opacity=".18" d="M50 113L350 99L90 132Z" />
        <path
          stroke="#c5ccd3"
          strokeWidth="3"
          d="M135 145H270M182 105h14M251 105h14"
        />
        <path fill="white" d="M43 114L88 109L70 121H40Z" />
        <path fill="#ff644d" d="M361 105h-30l33 15Z" />
        {[94, 305].map((x) => (
          <g key={x}>
            <circle cx={x} cy="147" r="30" fill="#101926" />
            <circle
              cx={x}
              cy="147"
              r="18"
              fill="#98a5b6"
              stroke="#eee"
              strokeWidth="3"
            />
            <circle cx={x} cy="147" r="9" fill="#384656" />
          </g>
        ))}
      </g>
      <text x="16" y="195" fontSize="11" fill="#50627a">
        Ilustração • {c.body}
      </text>
    </svg>
  );
}
export default function Market({ initial }: { initial: Car[] }) {
  const [cars, setCars] = useState(initial),
    [account, setAccount] = useState<Account>(),
    [desk, setDesk] = useState(blank),
    [queue, setQueue] = useState<Car[]>([]),
    [selected, select] = useState<Car>(),
    [view, show] = useState(""),
    [msg, say] = useState(""),
    [dark, theme] = useState(false),
    [ids, compare] = useState<string[]>([]),
    [filters, filter] = useState<Record<string, string>>({}),
    [count, more] = useState(9),
    [report, calculate] = useState<Report>(),
    [history, prices] = useState<{ price: number }[]>([]),
    [favOnly, favs] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = useRef(false);
  const chosen = cars.filter((c) => ids.includes(c.id));
  async function api(path: string, data?: unknown, token = account?.token) {
    const form = data instanceof URLSearchParams || data instanceof FormData;
    const res = await fetch(
      "/api/" + path,
      data === undefined
        ? { cache: "no-store" }
        : {
            method: "POST",
            headers: {
              "X-CSRF-TOKEN": token || "",
              ...(form ? {} : { "Content-Type": "application/json" }),
            },
            body: form ? data : JSON.stringify(data),
          },
    );
    if (!res.ok)
      throw Error(
        res.status === 401
          ? "Confira seu acesso e tente novamente."
          : res.status === 409
            ? "Operação indisponível. Atualize os dados."
            : "Confira os dados ou tente novamente.",
      );
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }
  async function refresh() {
    const a = await api("session");
    setAccount(a);
    setCars(await api("catalog"));
    setDesk(a.id ? await api("mine") : blank);
    setQueue(a.admin ? await api("admin") : []);
  }
  useEffect(() => {
    filter(Object.fromEntries(new URLSearchParams(location.search)));
    refresh().catch(() => say("Serviço indisponível. Recarregue a página."));
  }, []);
  function open(name: string, c?: Car) {
    say("");
    show(name);
    select(c);
    calculate(undefined);
    prices([]);
    if (c && name === "Detalhes")
      api("history/" + c.id)
        .then(prices)
        .catch(() => say("Histórico indisponível"));
    dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }
  function close() {
    dialog.current?.close();
    show("");
  }
  function auth() {
    if (!account?.id) {
      open("Entrar");
      return false;
    }
    return true;
  }
  async function run(action: () => Promise<void>, finish = true) {
    if (busy.current) return;
    busy.current = true;
    say("");
    try {
      await action();
      if (finish) {
        await refresh();
        close();
        say("Tudo certo! Dados atualizados.");
      }
    } catch (e) {
      say((e as Error).message);
    } finally {
      busy.current = false;
    }
  }
  function post(path: string, data: unknown = {}) {
    if (auth()) run(() => api(path, data));
  }
  function form(
    fn: (d: Record<string, string>, f: FormData) => Promise<void>,
    finish = true,
  ) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(() => fn(Object.fromEntries(f) as Record<string, string>, f), finish);
    };
  }
  const [matches, setMatches] =
    useState<
      { id: string; score: number; monthly: number; reason: string }[]
    >();
  const q = filters;
  const results = cars
    .filter(
      (c) =>
        (!favOnly || desk.favorites.includes(c.id)) &&
        [c.model, c.city, c.fuel, c.gearbox]
          .join(" ")
          .toLowerCase()
          .includes((q.search || "").toLowerCase()) &&
        (!q.body || q.body === c.body) &&
        (!q.limit || c.price <= +q.limit) &&
        (!q.year || c.year >= +q.year) &&
        (!q.km || c.km <= +q.km) &&
        (!q.deal || c.price < c.reference),
    )
    .sort((a, b) =>
      q.sort === "Preço"
        ? a.price - b.price
        : q.sort === "Ano"
          ? b.year - a.year
          : q.sort === "Km"
            ? a.km - b.km
            : 0,
    );
  function apply(d: Record<string, string>) {
    filter(d);
    more(9);
    favs(false);
    window.history.replaceState(null, "", "?" + new URLSearchParams(d));
    document.getElementById("cars")?.scrollIntoView();
  }
  const field = (
    name: string,
    title: string,
    type = "text",
    value?: string | number,
  ) => (
    <label key={name}>
      {title}
      <input
        required
        name={name}
        type={type}
        min={0}
        step={type === "number" ? "any" : undefined}
        defaultValue={value}
      />
    </label>
  );
  const s = selected;
  return (
    <main className={dark ? "dark" : ""}>
      <header>
        <a className="logo" href="/">
          VEC<span>motors</span>
        </a>
        <nav>
          <button
            onClick={() => {
              setMatches(undefined);
              open("Meu carro ideal");
            }}
          >
            Meu carro ideal
          </button>
          <a href="#cars" onClick={() => favs(false)}>
            Comprar
          </a>
          <button onClick={() => open("Comparar")}>
            Comparar ({ids.length})
          </button>
          <button
            onClick={() => {
              if (auth()) {
                favs(!favOnly);
                document.getElementById("cars")?.scrollIntoView();
              }
            }}
          >
            <Heart size={17} /> Favoritos
          </button>
        </nav>
        <button aria-label="Alternar tema" onClick={() => theme(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
        <button onClick={() => open(account?.id ? "Minha conta" : "Entrar")}>
          {account?.id ? "Minha conta" : "Entrar"}
        </button>
        <button className="primary" onClick={() => auth() && open("Anunciar")}>
          <Plus size={18} /> Anunciar
        </button>
      </header>
      <section className="hero">
        <small>VEC MOTORS / BRASIL</small>
        <h1>
          Seu próximo carro,
          <br />
          no seu orçamento.
        </h1>
        <p>Compare preços e descubra quanto vai gastar por mês.</p>
        <form
          key={JSON.stringify(q)}
          onSubmit={(e) => {
            e.preventDefault();
            apply({
              ...q,
              ...(Object.fromEntries(new FormData(e.currentTarget)) as Record<
                string,
                string
              >),
            });
          }}
        >
          <input
            aria-label="Busca"
            name="search"
            defaultValue={q.search}
            placeholder="Modelo, cidade ou combustível"
          />
          <input
            aria-label="Preço máximo"
            name="limit"
            defaultValue={q.limit}
            placeholder="Até R$"
            type="number"
          />
          <button className="primary">
            <Search size={18} /> Buscar
          </button>
        </form>
      </section>
      <article id="cars">
        <small>CATÁLOGO DEMONSTRATIVO</small>
        <h2>
          {favOnly ? "Meus favoritos" : "Explore os veículos"}{" "}
          <em>{results.length}</em>
        </h2>
        <form
          key={"filter" + JSON.stringify(q)}
          className="row"
          onChange={(e) =>
            apply({
              ...q,
              ...(Object.fromEntries(new FormData(e.currentTarget)) as Record<
                string,
                string
              >),
            })
          }
          onSubmit={(e) => e.preventDefault()}
        >
          <select name="body" aria-label="Carroceria" defaultValue={q.body}>
            <option value="">Carroceria</option>
            {["SUV", "Sedan", "Hatch", "Picape"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select name="year" aria-label="Ano mínimo" defaultValue={q.year}>
            <option value="">Ano mínimo</option>
            {[2022, 2023, 2024, 2025, 2026].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select name="km" aria-label="Km máximo" defaultValue={q.km}>
            <option value="">Km máximo</option>
            {[20000, 40000, 60000, 100000].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select name="deal" aria-label="Referência" defaultValue={q.deal}>
            <option value="">Todos os preços</option>
            <option value="1">Abaixo da FIPE simulada</option>
          </select>
          <select name="sort" aria-label="Ordenação" defaultValue={q.sort}>
            <option>Recentes</option>
            <option>Preço</option>
            <option>Ano</option>
            <option>Km</option>
          </select>
          <button type="button" onClick={() => apply({})}>
            Limpar filtros
          </button>
        </form>
        {!view && msg && <p role="status">{msg}</p>}
        {!results.length && (
          <p>Nenhum veículo encontrado. Tente ajustar os filtros.</p>
        )}
        <div className="grid">
          {results.slice(0, count).map((c) => (
            <section className="card" key={c.id}>
              <Picture c={c} />
              <button
                className="heart"
                aria-label="Favoritar"
                onClick={() =>
                  post(
                    "favorite/" +
                      c.id +
                      "?add=" +
                      !desk.favorites.includes(c.id),
                  )
                }
              >
                <Heart
                  fill={desk.favorites.includes(c.id) ? "#2563eb" : "none"}
                />
              </button>
              <div className="pad">
                <small>
                  {c.body} · {c.year}
                </small>
                <h3>{c.model}</h3>
                <p>
                  {c.km.toLocaleString("pt-BR")} km · {c.gearbox} · {c.fuel}
                </p>
                <strong>{cash(c.price)}</strong>
                {c.reference > 0 && (
                  <p className={c.price < c.reference ? "positive" : ""}>
                    {((c.price / c.reference - 1) * 100).toFixed(1)}% vs. FIPE
                    simulada
                  </p>
                )}
                <p>
                  <MapPin size={14} /> {c.city}
                </p>
                <div className="row">
                  <button
                    className="primary"
                    onClick={() => open("Detalhes", c)}
                  >
                    Ver detalhes <ArrowUpRight size={16} />
                  </button>
                  <button
                    disabled={ids.length >= 4 && !ids.includes(c.id)}
                    onClick={() =>
                      compare(
                        ids.includes(c.id)
                          ? ids.filter((i) => i !== c.id)
                          : [...ids, c.id],
                      )
                    }
                  >
                    <Scale size={18} />
                    {ids.includes(c.id) ? "Remover" : "Comparar"}
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>
        {count < results.length && (
          <button onClick={() => more(count + 9)}>Carregar mais</button>
        )}
      </article>
      <footer>
        VEC Motors · Ambiente de demonstração · Sem transações reais
      </footer>
      <dialog ref={dialog} onClose={() => show("")}>
        <button className="close" aria-label="Fechar" onClick={close}>
          <X />
        </button>
        <h2>{view}</h2>
        {view === "Meu carro ideal" && (
          <>
            <p>
              Compare os anúncios ativos pelo desembolso mensal. O custo de uso
              informado vale para todos os carros. Ajuste a estimativa por
              veículo em Detalhes.
            </p>
            <form
              onChange={() => setMatches(undefined)}
              onSubmit={form(
                async (d) => setMatches(await api("match", d)),
                false,
              )}
            >
              {field("budget", "Limite mensal (R$)", "number", 3500)}
              {field("down", "Entrada disponível", "number", 30000)}
              {field("rate", "Juros mensais (%)", "number", 1.5)}
              {field("months", "Prazo em meses", "number", 48)}
              {field("running", "Uso mensal estimado (R$)", "number", 1100)}
              <label>
                Carroceria preferida
                <select name="preference">
                  <option value="">Qualquer</option>
                  {["SUV", "Sedan", "Hatch", "Picape"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <button className="primary">Encontrar veículos</button>
            </form>
            {matches && (
              <p role="status">{matches.length} opções dentro do orçamento</p>
            )}
            {matches?.map((m) => {
              const car = cars.find((c) => c.id === m.id);
              return (
                car && (
                  <section key={m.id}>
                    <strong>
                      {car.model} · {m.score}/100
                    </strong>
                    <p>{cash(m.monthly)} por mês</p>
                    <p>{m.reason}</p>
                    <button onClick={() => open("Detalhes", car)}>
                      Ver detalhes
                    </button>
                  </section>
                )
              );
            })}
          </>
        )}
        {msg && <p role="alert">{msg}</p>}
        {(view === "Entrar" || view === "Criar conta") && (
          <form
            onSubmit={form(async (d) => {
              const email = d.email.toLowerCase();
              if (view === "Criar conta")
                await api("register", { ...d, email });
              await api(
                "login",
                new URLSearchParams({ username: email, password: d.password }),
              );
            })}
          >
            {field("email", "E-mail", "email")}
            {field("password", "Senha (mínimo 10 caracteres)", "password")}
            <button className="primary">Continuar</button>
            <button
              type="button"
              onClick={() => open(view === "Entrar" ? "Criar conta" : "Entrar")}
            >
              {view === "Entrar" ? "Criar conta" : "Entrar"}
            </button>
          </form>
        )}
        {view === "Comparar" &&
          (!chosen.length ? (
            <p>Selecione até quatro veículos no catálogo.</p>
          ) : (
            <div className="compare">
              {chosen.map((c) => (
                <section key={c.id}>
                  <Picture c={c} />
                  <h3>{c.model}</h3>
                  {cash(c.price)}
                  <p>
                    {c.year} · {c.km} km
                  </p>
                  <p>
                    {c.gearbox} · {c.fuel}
                  </p>
                  <p>FIPE simulada {c.reference ? cash(c.reference) : "—"}</p>
                  <button onClick={() => open("Detalhes", c)}>Simular</button>
                </section>
              ))}
            </div>
          ))}
        {view === "Anunciar" && (
          <form
            onSubmit={form(async (d, f) => {
              const photos = f.getAll("photo");
              if (
                photos.length > 15 ||
                photos.some(
                  (x) =>
                    x instanceof File &&
                    x.size &&
                    (x.size > 4194304 || x.type !== "image/jpeg"),
                )
              )
                throw Error("Escolha até 15 arquivos JPEG de até 4 MB cada.");
              const id = await api("cars", { ...d, photo: undefined });
              for (const file of f.getAll("photo"))
                if (file instanceof File && file.size) {
                  const upload = new FormData();
                  upload.set("file", file);
                  await api("photos/" + id, upload);
                }
              if (!d.draft) await api("submit/" + id, {});
            })}
          >
            {field("model", "Marca, modelo e versão")}
            {field("year", "Ano", "number")}
            {field("price", "Preço (R$)", "number")}
            {field("km", "Quilometragem", "number")}
            {field("city", "Cidade e UF")}
            {field("body", "Carroceria")}
            {field("gearbox", "Câmbio")}
            {field("fuel", "Combustível")}
            {field("description", "Descrição e opcionais")}
            <label>
              Até 15 fotos JPEG de até 4 MB
              <input type="file" multiple accept="image/jpeg" name="photo" />
            </label>
            <label>
              <input type="checkbox" name="draft" /> Salvar como rascunho
            </label>
            <button className="primary">Salvar anúncio</button>
          </form>
        )}
        {view === "Minha conta" && (
          <>
            <p>{account?.email}</p>
            <button onClick={() => post("logout")}>Sair</button>
            {desk.messages.map((m, i) => (
              <p key={i}>{m}</p>
            ))}
            {account?.admin && (
              <>
                <h3>Moderação</h3>
                {queue.map((c) => (
                  <section key={c.id}>
                    <Picture c={c} />
                    {c.model} · {cash(c.price)}
                    <p>{c.description}</p>
                    <button
                      onClick={() => post("admin/" + c.id + "?accept=true")}
                    >
                      Aprovar
                    </button>
                    <button
                      onClick={() => post("admin/" + c.id + "?accept=false")}
                    >
                      Recusar
                    </button>
                  </section>
                ))}
              </>
            )}
            <h3>Propostas</h3>
            {desk.offers.map((o) => (
              <p key={o.id}>
                {o.model} · {cash(o.amount)} · {label[o.status]}
                {o.owner === account?.id && o.status === "PENDING" && (
                  <>
                    <button
                      onClick={() => post("decide/" + o.id + "?accept=true")}
                    >
                      Aceitar
                    </button>
                    <button
                      onClick={() => post("decide/" + o.id + "?accept=false")}
                    >
                      Recusar
                    </button>
                  </>
                )}
              </p>
            ))}
            <h3>Meus anúncios</h3>
            {desk.cars.map((c) => (
              <section key={c.id}>
                <p>
                  {c.model} · {label[c.status]}
                </p>
                {["DRAFT", "PAUSED"].includes(c.status) && (
                  <button onClick={() => post("submit/" + c.id)}>
                    Enviar para revisão
                  </button>
                )}
                {c.status === "ACTIVE" && (
                  <form onSubmit={form((d) => api("price/" + c.id, d))}>
                    {field("amount", "Preço (R$)", "number", c.price)}
                    <button>Alterar preço</button>
                    <button type="button" onClick={() => post("pause/" + c.id)}>
                      Pausar
                    </button>
                  </form>
                )}
              </section>
            ))}
          </>
        )}
        {s && view === "Detalhes" && (
          <>
            <Gallery car={s} key={s.id} />
            <h2>{s.model}</h2>
            <strong>{cash(s.price)}</strong>
            <p>
              {s.year} · {s.city} · {s.km} km · {s.gearbox} · {s.fuel}
            </p>
            <p>{s.description}</p>
            {!!s.reference && <p>FIPE simulada {cash(s.reference)}</p>}
            {history.length > 0 && (
              <p>
                Histórico de preços{" "}
                {history.map((x) => cash(x.price)).join(" → ")}
              </p>
            )}
            {["offer", "alert"].map((k) => (
              <form
                key={k}
                onSubmit={(e) => {
                  e.preventDefault();
                  post(
                    k +
                      "/" +
                      s.id +
                      (k === "offer" ? "?key=" + crypto.randomUUID() : ""),
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                {field(
                  "amount",
                  k === "offer" ? "Proposta (R$)" : "Avisar abaixo de (R$)",
                  "number",
                  s.price,
                )}
                <button>
                  {k === "offer" ? "Enviar proposta" : "Criar alerta"}
                </button>
              </form>
            ))}
            <h3>Quanto vou gastar por mês?</h3>
            <p>
              Estimativa editável, sem oferta de crédito. Para pagamento à
              vista, informe a entrada integral.
            </p>
            <form
              className="calc"
              onSubmit={form(
                async (d) =>
                  calculate(await api("finance", { price: s.price, ...d })),
                false,
              )}
            >
              {field(
                "down",
                "Entrada (R$)",
                "number",
                Math.round(s.price * 0.3),
              )}
              {field("months", "Meses", "number", 48)}
              {field("rate", "Juros mensais (%)", "number", 1.5)}
              {field("distance", "Km por mês", "number", 1000)}
              {field("efficiency", "Km/l ou km/kWh", "number", 12)}
              {field("fuel", "R$/l ou R$/kWh", "number", 6)}
              {field("insurance", "Seguro anual", "number", 3000)}
              {field("tax", "IPVA anual", "number", s.price * 0.04)}
              {field("maintenance", "Manutenção mensal", "number", 200)}
              {field("extra", "Outros por mês", "number", 0)}
              <button className="primary">Calcular</button>
            </form>
            {report && (
              <section role="status">
                <strong>{cash(report.monthly)} / mês</strong>
                <p>
                  Parcela {cash(report.installment)} + uso{" "}
                  {cash(report.running)}
                </p>
                <p>
                  Uso anual {cash(report.running * 12)} · Juros{" "}
                  {cash(report.interest)} · Compra com juros{" "}
                  {cash(report.total)}
                </p>
                <details>
                  <summary>Amortização</summary>
                  {report.schedule.map((x) => (
                    <p key={x.month}>
                      {x.month} · {cash(x.payment)} · Juros {cash(x.interest)} ·
                      Saldo {cash(x.balance)}
                    </p>
                  ))}
                </details>
              </section>
            )}
          </>
        )}
      </dialog>
    </main>
  );
}
