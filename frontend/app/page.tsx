import Market from "./market";
export default async function Home() {
  const response = await fetch(
    (process.env.API_URL || "http://127.0.0.1:18080") + "/api/catalog",
    { cache: "no-store" },
  ).catch(() => null);
  return <Market initial={response?.ok ? await response.json() : []} />;
}
