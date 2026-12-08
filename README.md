# Show na Mão Plus

## Limites da demonstração

Hugo Lins é um perfil real; perfis marcados como exemplo, shows e valores demonstrativos não representam anúncios de usuários. O formulário em perfis de demonstração é apenas uma simulação. Perfis publicados por músicos usam solicitações reais, condicionadas à publicação do aviso de compartilhamento revisado juridicamente.

## Pastas

- `index.html`: estrutura e pontos de entrada da página.
- `src/app.ts`: interações, navegação e regras do app.
- `src/styles.css`: tema, componentes e estilos responsivos.
- `public/`: imagens e outros arquivos servidos sem processamento.

## Executar em desenvolvimento

Requer Node.js 18 ou superior. A pasta deve ser aberta por meio do servidor Vite: o navegador não executa TypeScript ao abrir o HTML diretamente por duplo clique.

```sh
npm.cmd install
npm.cmd run dev
```

Abra o endereço local mostrado pelo Vite, normalmente `http://localhost:5173`.
O comando inicia o front-end e um backend local, ambos ligados apenas ao computador.

## Conectar a Sympla

1. Copie `.env.example` para `.env` na raiz do projeto.
2. Em **Minha Conta → Integrações** na Sympla, gere um token e preencha `SYMPLA_TOKEN` no `.env`.
3. Reinicie `npm run dev`. Na página de um show, abra **Ingressos**, busque os eventos da Sympla, selecione o evento correspondente e atualize as vendas.

O token é lido somente pelo backend local; não o coloque no código, no navegador ou em backups. O backend fica restrito a `127.0.0.1`. Para produção ou hospedagem pública, é necessário adicionar autenticação e uma implantação de backend apropriada antes de expor a integração. As métricas da Sympla ficam separadas das vendas lançadas manualmente para evitar duplicidade no financeiro.

## Conectar um perfil de artista do Spotify

1. Crie um app no [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) e copie o Client ID e o Client Secret.
2. Copie `.env.example` para `.env` na raiz do projeto e preencha `SPOTIFY_CLIENT_ID` e `SPOTIFY_CLIENT_SECRET`.
3. Reinicie `npm run dev`. Em **Acervo → Memória e ajustes**, cole o link do perfil de artista do Spotify e selecione **Buscar perfil no Spotify**.

As credenciais são usadas somente pelo backend local e nunca devem ser colocadas no código, no navegador ou em backups. O anúncio mostra os dados públicos do perfil e o player oficial incorporado do Spotify; isso não conecta a conta pessoal nem controla a reprodução do usuário. Em Development Mode, o Spotify exige uma conta Premium do proprietário do app e limita os usuários autorizados; esta consulta pública não pede login dos contratantes. O acesso à Web API também pode estar sujeito às regras e limites atuais do Spotify Developer Dashboard. A integração depende do backend local e não funcionará em uma publicação estática sem um backend configurado.

Para servir a compilação localmente, execute `npm run build` e depois `npm start`.

## Banco de dados e contas

O backend usa PostgreSQL. As migrações `migrations/001_initial.sql`, `migrations/002_auth_providers.sql`, `migrations/003_marketplace_core.sql`, `migrations/004_marketplace_governance.sql` e `migrations/005_verified_artist_reviews.sql` criam contas, identidades OAuth, sessões, estado isolado por conta, perfis e tabelas do marketplace. Execute-as em ordem em uma instância PostgreSQL. A quarta migração adiciona consentimentos, verificações, recuperação de senha, favoritos, avaliações, assinaturas, campanhas regionais e protocolos de denúncia sem remover dados existentes. A quinta exige que avaliações estejam vinculadas a um pedido encerrado pertencente ao contratante e ao artista avaliados, tanto na API quanto no banco. No PowerShell, defina `DATABASE_URL` para a sessão e rode:

```powershell
$env:DATABASE_URL = "postgresql://usuario:senha@host:5432/banco?sslmode=verify-full"
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations\001_initial.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations\002_auth_providers.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations\003_marketplace_core.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations\004_marketplace_governance.sql
psql $env:DATABASE_URL -v ON_ERROR_STOP=1 -f migrations\005_verified_artist_reviews.sql
```

### Configurar no Supabase

1. Crie um projeto PostgreSQL no Supabase e escolha a região mais próxima dos usuários. Guarde a senha do banco em um gerenciador de senhas.
2. No projeto, use **Connect → Session pooler** e copie a URI PostgreSQL. Substitua o marcador de senha pela senha do banco e use `sslmode=verify-full`. Em produção, o backend recusa conexões sem validação do certificado TLS; se a cadeia de certificados não for confiável, configure a CA oficial do provedor em vez de desativar a validação.
3. Crie `.env` a partir de `.env.example` e preencha `DATABASE_URL` e `APP_BASE_URL` com a URL local exibida pelo Vite. Nesta sessão, o app está em `http://localhost:5174`; se a porta mudar, atualize também os endereços de retorno OAuth. O `.env` está ignorado pelo Git.
4. Execute as cinco migrações acima, na ordem. Também é possível colar o conteúdo de cada arquivo no **SQL Editor** do Supabase, executando um por vez.

Este app acessa o PostgreSQL pelo backend Node (`pg`); não usa a Data API do Supabase. Mantenha a Data API desativada no projeto se não precisar dela. Nunca compartilhe ou versione a URI de conexão ou a senha do banco.

O app oferece cadastro e login por e-mail/senha, Google e Microsoft. Configure `APP_BASE_URL`, `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MICROSOFT_CLIENT_ID` e `MICROSOFT_CLIENT_SECRET` no `.env` do backend. No console de cada provedor, cadastre exatamente estes endereços de retorno:

- Google: `APP_BASE_URL/api/auth/google/callback`
- Microsoft: `APP_BASE_URL/api/auth/microsoft/callback`

Em desenvolvimento, `APP_BASE_URL` pode ser `http://localhost:5173`. Em produção, use o endereço público HTTPS do app. Nunca coloque os segredos OAuth ou a URL do banco no código, no navegador ou em backups.

As senhas são derivadas com scrypt; sessões usam cookies HttpOnly/SameSite e tokens aleatórios armazenados como hash; mudanças de dados exigem a origem do próprio app e usam controle de versão para evitar sobrescrever alterações de outra aba. Login e cadastro têm limitação de tentativas. Login OAuth usa state, nonce, PKCE e validação de assinatura/issuer/audience. O servidor também aplica CSP, bloqueio de incorporação em outros sites e políticas de permissões do navegador. Áudios ficam no PostgreSQL e o navegador mantém uma cópia por conta. Os dados antigos do navegador só são copiados após confirmação explícita no primeiro acesso.

Os backups baixados contêm dados pessoais, contatos e registros financeiros em JSON sem criptografia; mantenha-os em local privado. As proteções HTTP não substituem HTTPS, atualizações de dependências, controles de acesso ao banco nem políticas de retenção adequadas na hospedagem.

## Marketplace: contas, perfis e solicitações

O cadastro por e-mail permite escolher entre **músico** e **contratante**. Cadastros OAuth novos são criados como músicos; contas antigas também mantêm esse papel por compatibilidade. Administradores não podem se autoatribuir: configure no backend `ADMIN_ACCOUNT_IDS` com os UUIDs de contas já existentes, separados por vírgula. Use os UUIDs do banco e mantenha essa variável somente nos segredos do servidor. Sem essa configuração, a área administrativa permanece inacessível.

Músicos podem preencher o perfil no **Acervo → Memória e ajustes**. Para publicar, o perfil precisa ter nome, cidade, estado, ao menos um estilo e evento atendido, e uma descrição. A listagem pública consulta somente perfis publicados e não expõe o e-mail ou o UUID da conta. A agenda não é sincronizada nesta fase; o app informa que a disponibilidade deve ser confirmada com o músico.

Contratantes autenticados podem enviar uma solicitação de contato pelo perfil publicado. Nome, e-mail, telefone opcional, local/data/tipo do evento e mensagem ficam no banco e são mostrados ao músico responsável; o envio exige aceite explícito da versão do aviso de compartilhamento. A plataforma não envia e-mails nesta fase e não processa nem cobra o cachê. Músicos veem pedidos em **Acervo → Pedidos recebidos**; contratantes acompanham os seus em **Meus pedidos**. Limites por IP e por conta reduzem spam.

O aviso `contact-sharing-v1` criado pela migração é uma **minuta**, não um parecer jurídico. Pedidos permanecem desativados até que um administrador configurado confirme que o texto e a política de privacidade foram revisados por assessoria jurídica brasileira e publique a versão em **Moderação**. Para alterar o texto, crie uma nova versão em `legal_documents`; não edite uma versão já aceita. Denúncias podem ser enviadas por usuários autenticados e são restritas à fila administrativa, com mudanças de status registradas em `platform_audit_events`.

Antes de produção, ainda é necessário definir e documentar retenção/exclusão das solicitações e denúncias, verificar e-mail/recuperação de senha e configurar proteção de rate limit compartilhada entre instâncias. Campanhas patrocinadas e assinaturas não fazem parte desta etapa; a integração de cobrança aguarda a escolha de provedor e preços. Nenhum gateway, comissão ou cobrança de apresentação foi adicionado.

**Limitações antes de publicar:** o app ainda não oferece verificação de e-mail nem recuperação de senha para contas criadas com e-mail/senha; cadastros desse tipo não têm o endereço verificado. Revise termos e políticas com assessoria jurídica, configure HTTPS, banco gerenciado com TLS e credenciais OAuth próprias antes de disponibilizar o serviço.

## Verificar e compilar

```powershell
npm.cmd run typecheck
npm.cmd run build
```

Ou rode `npm.cmd run check` para executar o typecheck e a compilação em sequência.

No painel, o chat do Maestro reúne as áreas dos oito especialistas. As conversas antigas dos especialistas são migradas para esse chat quando o app é aberto.

Os dados da conta são salvos no PostgreSQL. Em **Acervo → Memória e ajustes**, use **Baixar backup** para guardar uma cópia ou **Restaurar backup** para recuperar dados.

No **Acervo → Dinheiro**, registre despesas por categoria e, quando fizer sentido, vincule-as a um show. O painel compara entradas e saídas registradas nos últimos seis meses. Em cada show, a aba **Ingressos** permite lançar vendas por quantidade, valor, data e canal; essas vendas também entram no painel financeiro.

Em **Acervo → Shows**, o calendário mensal reúne os eventos com data marcada; use as setas para mudar o mês e selecione um show para abrir seus detalhes. A página do show mostra um mapa do Google Maps com o endereço cadastrado ou, na ausência dele, com o nome do local e a cidade.

Em **Acervo → Memória e ajustes**, adicione até cinco fotos ao anúncio, atualize os links das redes sociais e conecte até três vídeos públicos do YouTube ou Vimeo. Em **Acervo → Repertório**, envie até cinco trechos próprios/autorizados em MP3, WAV ou M4A (até 90 segundos cada); os áudios são salvos na conta. Em **Acervo → Contatos**, os clientes e locais dos shows ficam separados de empresários, equipe e outros contatos, que podem ser cadastrados, editados ou excluídos. **Acervo → Materiais** permite organizar links, textos, vídeos e documentos por tipo, além de editar ou remover itens.
