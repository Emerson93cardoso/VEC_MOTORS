import "./style.css";
export const metadata = {
  title: "VEC Motors • Seu próximo carro",
  description: "Compare veículos e estime o custo mensal de dirigir.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
