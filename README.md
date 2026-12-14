# Beile — site institucional

Base da landing page da Beile, plataforma de agendamento para profissionais de beleza e bem-estar.

## Stack

Next.js com App Router, React, TypeScript, Tailwind CSS e ESLint. Dependências fixadas no package-lock.json.

## Desenvolvimento

Use Node.js 24 LTS e npm.

```sh
npm ci
npm run dev
```

Abra http://localhost:3000.

## Verificação

```sh
npm run lint
npm run build
npm run typecheck
```

## Estado inicial

O projeto inclui a abertura light da Beile, com logo original exportada do Figma, geometria orbital em SVG, fonte Sora local e progresso editorial. A landing page completa será construída em seguida.

A abertura respeita uma duração mínima de 1,9s, aguarda a imagem ser carregada e decodificada, e sai com uma transição de 500ms. Com movimento reduzido, as órbitas param e os tempos diminuem. Em erro ou demora excessiva da imagem, há fallback para não impedir acesso ao site. O percentual representa a sequência de abertura, não bytes de rede.

O botão no rodapé permite rever a abertura. Durante a animação, o conteúdo abaixo fica inerte; o foco retorna ao botão após a repetição.

## Testes de navegador

```sh
npx playwright install chromium
npm run test:e2e
```

Para usar um Chrome instalado, defina `PLAYWRIGHT_CHANNEL=chrome`. Os testes cobrem duração mínima, estados editoriais, logo lenta, erro de imagem, movimento reduzido, mobile e repetição com retorno do foco. As capturas ficam em `test-results/`.

Não há backend, autenticação, formulário de captação ou variáveis de ambiente necessários nesta etapa. Arquivos .env, dependências e arquivos gerados estão ignorados pelo Git.
