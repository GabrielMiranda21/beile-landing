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

## Header, hero e abertura

O header segue o frame institucional do Figma: cápsula com logo original, Login e Cadastre-se. A hero usa o título e a descrição do layout, com chamadas para criar uma página e conhecer o funcionamento. Há uma seção introdutória com três passos. Login e cadastro abrem mensagens de disponibilidade; ainda não há autenticação ou coleta de dados.

A abertura aguarda a logo e o vídeo, com mínimo de 1,2s e saída de 500ms. Em seguida, o vídeo aprovado toca automaticamente, sem áudio e sem loop. Em 2,85s da reprodução, a interface começa a aparecer. Ao terminar, o vídeo dá lugar ao último frame extraído, com gradientes lentos e estrelas cintilantes em CSS. O scroll é livre após o loading. O percentual representa a preparação da abertura, não bytes de rede.

Há botão para pular a introdução e rever a experiência no rodapé. Movimento reduzido pula o vídeo e mantém o fundo estático. Erro de mídia, reprodução recusada ou demora excessiva liberam a hero. O vídeo atual é horizontal; no celular usa recorte central provisório, até existir um arquivo vertical próprio.

## Testes de navegador

```sh
npx playwright install chromium
npm run test:e2e
```

Para usar um Chrome instalado, defina `PLAYWRIGHT_CHANNEL=chrome`. Os testes cobrem duração mínima, estados editoriais, logo lenta, erro de imagem, movimento reduzido, mobile e repetição com retorno do foco. As capturas ficam em `test-results/`.

Não há backend, autenticação, formulário de captação ou variáveis de ambiente necessários nesta etapa. Arquivos .env, dependências e arquivos gerados estão ignorados pelo Git.
