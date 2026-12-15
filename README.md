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

### Testar no celular pela rede local

Conecte computador e celular à mesma rede Wi-Fi e execute `npm run dev:lan`.
Abra no celular `http://IP-DO-COMPUTADOR:3000/`. A rota de teste é `/teste-hero`.
O servidor precisa continuar aberto. Se já houver um `npm run dev` aberto somente em 127.0.0.1, encerre-o antes.
O comando LAN escuta em 0.0.0.0 e a configuração permite as origens IPv4 privadas das interfaces locais durante o desenvolvimento. Não é necessário ativar CORS na aplicação.
Se o Windows solicitar acesso do Node.js, permita na rede privada. Rede de convidados, isolamento entre clientes ou VPN podem impedir a conexão. Não é necessário desativar o firewall.

## Verificação

```sh
npm run lint
npm run build
npm run typecheck
```

## Header, hero e abertura

O header segue o frame institucional do Figma: cápsula com logo original, Login e Cadastre-se. A hero usa o título e a descrição do layout, com chamadas para criar uma página e conhecer o funcionamento. Há uma seção introdutória com três passos. Login e cadastro abrem mensagens de disponibilidade; ainda não há autenticação ou coleta de dados.

A abertura aguarda a logo e o vídeo, com mínimo de 1,2s e saída de 500ms. Em seguida, o vídeo aprovado toca automaticamente, sem áudio e sem loop. Em 2,85s da reprodução, a interface começa a aparecer. Ao terminar, o vídeo dá lugar ao último frame extraído, com gradientes lentos e estrelas cintilantes em CSS. O scroll é livre após o loading. O percentual representa a preparação da abertura, não bytes de rede.

Há botão para pular a introdução e rever a experiência no rodapé. Movimento reduzido pula o vídeo e mantém o fundo estático. Erro de mídia, reprodução recusada ou demora excessiva liberam a hero. Celular e tablet em retrato, até 1024px, usam o vídeo 9:16 e seu próprio fundo final; telas largas ou em paisagem usam 16:9. A seleção acompanha mudanças de orientação, preservando a posição da reprodução.

## Testes de navegador

```sh
npx playwright install chromium
npm run test:e2e
```

Para usar um Chrome instalado, defina `PLAYWRIGHT_CHANNEL=chrome`. Os testes cobrem duração mínima, estados editoriais, logo lenta, erro de imagem, movimento reduzido, mobile e repetição com retorno do foco. As capturas ficam em `test-results/`.

Não há backend, autenticação, formulário de captação ou variáveis de ambiente necessários nesta etapa. Arquivos .env, dependências e arquivos gerados estão ignorados pelo Git.
