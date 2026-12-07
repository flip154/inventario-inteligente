# Estoque Inteligente · Gestão de Inventário

## 📌 Escopo do Projeto

### Problema
A falta de controle adequado do estoque pode causar erros nos registros de produtos, dificuldades para acompanhar entradas e saídas, perda de materiais e falta de informações atualizadas sobre as quantidades disponíveis.

### Objetivo
Desenvolver um aplicativo web para facilitar o gerenciamento de inventário, permitindo controlar produtos, fornecedores, categorias, locais de armazenamento e movimentações de estoque.

### Público-alvo
Empresas, administradores, funcionários e responsáveis pelo gerenciamento e controle de estoque.

### Solução
O sistema oferece uma plataforma web em português, desenvolvida com PHP, HTML, CSS e JavaScript, integrada ao banco de dados Supabase. Permite cadastrar, consultar, editar e excluir informações, além de controlar o acesso dos usuários por autenticação.

### Principais funcionalidades
- Cadastro, consulta, edição e exclusão de produtos.
- Gerenciamento de categorias e fornecedores.
- Cadastro de locais de armazenamento.
- Gerenciamento interno de usuários.
- Autenticação de usuários pelo Supabase Auth.
- Controle de acesso por e-mails autorizados.
- Integração com banco de dados Supabase.
- Registro de entradas e saídas de estoque com PIN por usuário.
- Relatório CSV de movimentações e notificações compartilhadas.
- Importação inicial dos dados do SQLite para o Supabase.
- Instalação como aplicativo PWA.
- Interface adaptada para computadores e dispositivos móveis.

## 🎨 Design System

### Cores
- Cor primária: Azul, utilizada nos principais elementos da interface.
- Cor secundária: Cinza, utilizada em elementos complementares.
- Cor de fundo: Branco e tons claros de cinza.
- Cor de texto: Preto e cinza-escuro.

### 🔤 Tipografia
- Fonte principal: Fonte sem serifa.
- Títulos: Fonte em negrito para destacar seções.
- Subtítulos: Fonte com destaque intermediário.
- Texto: Fonte simples e de fácil leitura.

### 🔷 Logotipo
O logotipo representa o sistema Senai Estoque – Gestão de Inventário. Deve ser utilizado no cabeçalho e nas áreas de identificação do aplicativo, mantendo a identidade visual do projeto.

## 🛠️ Tecnologias
- HTML
- CSS
- JavaScript
- PHP 8 ou superior
- Node.js para as funções serverless da Vercel
- Supabase
- Supabase Auth
- PostgreSQL
- SQLite (origem da migração inicial)
- PWA (Progressive Web App)
- Service Worker
- JSON
- Git e GitHub

## 👥 Equipe
-Felipe Luiz Bozze
-Thiago Carneiro 
- Felipe Fermino
- Christian

## 📁 Organização das pastas

- `FrontEnd/`: HTML, estilos, JavaScript, manifesto, service worker e ícones do PWA.
- `api/`: funções serverless Node.js usadas na Vercel.
- `BackEnd/`: API e roteador PHP para execução local, integração Supabase e configuração privada do servidor.
- `BackEnd/data/`: banco SQLite antigo, mantido como origem da migração inicial para o Supabase.

## ⚙️ Configurar Supabase e acesso de usuários

1. No Supabase, crie as contas em **Authentication → Users → Add user**. O aplicativo não permite cadastro público.
2. Em **Authentication → URL Configuration**, adicione o endereço do site às URLs permitidas. Para uso local, utilize `http://localhost:8000`.
3. Copie a **Project URL**, a chave pública **anon/publishable** e a chave secreta do servidor (`service_role` ou `sb_secret_`).
4. Para execução local com PHP, copie `BackEnd/.env.example` para `BackEnd/.env` e preencha as quatro variáveis. Mantenha a chave secreta somente nesse arquivo local.
5. No **SQL Editor**, execute `BackEnd/supabase-schema.sql`.

A API valida cada sessão com Supabase Auth. Contas fora da lista de e-mails autorizados são bloqueadas.

A chave secreta nunca deve ser colocada no frontend ou enviada ao GitHub. Os arquivos `.env` e `.vercel` estão excluídos do Git.

## ☁️ Publicar na Vercel sem GitHub

O projeto inclui funções Node.js em `api/` para atender `/api` e `/api/config`, além do site estático em `FrontEnd/`. Na criação do projeto na Vercel, use o CLI (`vercel`) para criar ou vincular o projeto sem conectar um repositório Git. Faça o deploy pela pasta local com `vercel --prod`; não conecte um repositório Git.

Mantenha a raiz do projeto como diretório raiz; `vercel.json` já aponta o diretório estático para `FrontEnd`. Cadastre estas variáveis no projeto Vercel para os ambientes **Production**, **Preview** e **Development**:

- `SUPABASE_URL`: URL HTTPS do projeto Supabase.
- `SUPABASE_PUBLISHABLE_KEY`: chave pública `sb_publishable_...` (ou chave legada `anon`).
- `SUPABASE_SECRET_KEY`: chave secreta `sb_secret_...` (ou chave legada `service_role`).
- `SUPABASE_ALLOWED_EMAILS`: e-mails autorizados separados por vírgula.

Depois de executar o SQL do schema e cadastrar as variáveis, faça o deploy pelo CLI da Vercel (`vercel` para vincular/criar o projeto e `vercel --prod` para publicar). O arquivo `.vercel` e as credenciais permanecem locais; não execute `git push`.

Em **Supabase → Authentication → URL Configuration**, inclua o domínio de produção da Vercel nas URLs permitidas. Crie previamente os usuários em **Authentication → Users** e adicione os e-mails deles a `SUPABASE_ALLOWED_EMAILS`.

## ▶️ Executar localmente

Instale PHP 8 ou mais recente com as extensões OpenSSL, PDO e PDO_SQLite habilitadas.

Execute o servidor na raiz do projeto:

```bash
php -S localhost:8000 -t FrontEnd BackEnd/router.php
```

Abra o endereço:

`http://localhost:8000`

A API PHP utiliza a chave secreta apenas no servidor e comunica-se com o Supabase por HTTPS.

Na primeira leitura, o sistema transfere os dados atuais do SQLite local para o Supabase, caso o banco ainda esteja sem inventário. Depois disso, o Supabase passa a ser a fonte dos dados.

## 📱 Instalar como aplicativo

Abra o sistema em um endereço HTTPS no Chrome ou Edge e utilize a opção **Instalar app**.

No Android, abra o endereço HTTPS no Chrome.

No iPhone ou iPad, abra o endereço HTTPS no Safari, toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.

A interface pode abrir offline, mas a leitura e o salvamento dos dados exigem internet e conexão com o Supabase.

## 📋 Cadastros disponíveis

- **Produtos:** nome, categoria, marca, fornecedor, local, quantidade e nível mínimo.
- **Categorias:** organização dos produtos por tipo.
- **Fornecedores:** contatos, e-mail, telefone e especialidade.
- **Locais de armazenamento:** setor, categoria e responsável.
- **Usuários:** nome, CPF ou crachá, e-mail e cargo.

Os formulários permitem incluir, editar, buscar e excluir cadastros.

## 🔄 Reiniciar os dados

Para recomeçar com os exemplos, limpe as tabelas do Supabase e defina `inicializado` como `false` em `configuracao_inventario`.

Na próxima leitura, o sistema importará novamente os dados locais.

**Atenção:** a rotina de reinicialização exige cuidado para não sobrescrever dados existentes.
