# VEC Motors

Prévia de desenvolvimento com FastAPI, SQLite e interface em português.
Na raiz do projeto, com Python 3.11 ou mais recente, execute

```sh
python -m pip install -r requirements.txt
python -m uvicorn server:app --host 0.0.0.0 --port 3000
```

Use localhost ou HTTPS para acesso autenticado. O servidor estático não oferece a API.
A variável VEC_DB define o caminho do banco (padrão vec.sqlite3). Mantenha-o fora de public.
Fotos, usuários e negociações ficam no banco. Favoritos, histórico e alertas ficam no navegador por usuário.
Os alertas são conferidos ao carregar o catálogo ou voltar à aba. Não há envio externo.
Os seis exemplos são ilustrativos e não recebem propostas.

## Administração

Crie uma conta na prévia privada, confirme a titularidade e só então defina VEC_ADMIN com o nome
em minúsculas e reinicie o servidor. A garagem passa a permitir moderação dos anúncios.
A revisão manual não certifica procedência. Antes de uma publicação pública, implemente limites
de acesso e armazenamento, recuperação de conta, políticas de privacidade e cópias de segurança.

## Teste de ponta a ponta

Com Playwright para Python e Chromium instalados, inicie em um terminal separado
uma instância com banco descartável. Nunca use a base principal para esse teste.

```sh
VEC_DB="$(mktemp)" python -m uvicorn server:app --port 3099
```

Em outro terminal, na raiz do projeto, execute `python tests/market.py`.
