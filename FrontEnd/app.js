// ============================================================================
// 1. CONFIGURAÇÕES E METADADOS
// ============================================================================

const AUTH_SESSION_KEY = 'senai-estoque-auth-session';

const meta = {
  produtos: {
    title: 'Produtos',
    singular: 'Produto',
    icon: '▦',
    description: 'Acompanhe os itens do inventário, os níveis de estoque e onde cada produto está armazenado.',
    columns: [
      ['nome', 'Produto', 'sub'],
      ['categoria', 'Categoria'],
      ['fornecedor', 'Fornecedor'],
      ['local', 'Local'],
      ['quantidade', 'Em estoque', 'stock'],
      ['status', 'Status', 'status']
    ],
    fields: [
      ['nome', 'Nome do produto', 'text', 'Ex.: Notebook Dell Inspiron 15', 1],
      ['categoria', 'Categoria', 'select', '', 1, 'categorias'],
      ['marca', 'Marca', 'text', 'Ex.: Dell', 0],
      ['fornecedor', 'Fornecedor', 'select', '', 0, 'fornecedores'],
      ['local', 'Local de armazenamento', 'select', '', 0, 'locais'],
      ['quantidade', 'Quantidade em estoque', 'number', '0', 1],
      ['minimo', 'Estoque mínimo', 'number', '0', 0]
    ]
  },
  categorias: {
    title: 'Categorias',
    singular: 'Categoria',
    icon: '◫',
    description: 'Organize os produtos por tipo para encontrar o que precisa com facilidade.',
    columns: [
      ['nome', 'Categoria', 'sub'],
      ['descricao', 'Descrição'],
      ['produtos', 'Produtos'],
      ['status', 'Status', 'status']
    ],
    fields: [
      ['nome', 'Nome da categoria', 'text', 'Ex.: Eletrônicos', 1],
      ['descricao', 'Descrição', 'text', 'Para que serve esta categoria?', 0]
    ]
  },
  fornecedores: {
    title: 'Fornecedores',
    singular: 'Fornecedor',
    icon: '♧',
    description: 'Mantenha contatos e informações de quem abastece seu estoque em um só lugar.',
    columns: [
      ['nome', 'Fornecedor', 'sub'],
      ['contato', 'Pessoa de contato'],
      ['email', 'E-mail'],
      ['telefone', 'Telefone'],
      ['categoria', 'Especialidade'],
      ['status', 'Status', 'status']
    ],
    fields: [
      ['nome', 'Nome do fornecedor', 'text', 'Ex.: TechSupply Brasil', 1],
      ['contato', 'Pessoa de contato', 'text', 'Nome de quem atende', 1],
      ['email', 'E-mail', 'email', 'contato@empresa.com.br', 0],
      ['telefone', 'Telefone', 'tel', '(11) 99999-0000', 0],
      ['categoria', 'Categoria de fornecimento', 'text', 'Ex.: Tecnologia', 0]
    ]
  },
  locais: {
    title: 'Locais de armazenamento',
    singular: 'Local de armazenamento',
    icon: '⌖',
    description: 'Saiba onde cada item está guardado e quem é responsável pelo espaço.',
    columns: [
      ['nome', 'Local', 'sub'],
      ['categoria', 'Tipo de estoque'],
      ['setor', 'Setor / endereço'],
      ['itens', 'Itens armazenados'],
      ['responsavel', 'Responsável'],
      ['status', 'Status', 'status']
    ],
    fields: [
      ['nome', 'Nome do local', 'text', 'Ex.: Estoque principal', 1],
      ['categoria', 'Categoria do estoque', 'text', 'Ex.: Geral', 0],
      ['setor', 'Setor ou endereço', 'text', 'Ex.: Prédio A · Térreo', 0],
      ['responsavel', 'Pessoa responsável', 'text', 'Nome do responsável', 0]
    ]
  },
  usuarios: {
    title: 'Usuários',
    singular: 'Usuário',
    icon: '♙',
    description: 'Mantenha um cadastro interno de nomes, contatos e cargos.',
    columns: [
      ['nome', 'Usuário', 'sub'],
      ['email', 'E-mail'],
      ['cpf', 'CPF'],
      ['cargo', 'Cargo'],
      ['status', 'Status', 'status']
    ],
    fields: [
      ['nome', 'Nome completo', 'text', 'Ex.: Mariana Alves', 1],
      ['cpf', 'CPF ou número do crachá', 'text', '000.000.000-00', 1],
      ['email', 'E-mail', 'email', 'nome@empresa.com.br', 1],
      ['cargo', 'Cargo ou perfil', 'select', '', 1, null, ['Funcionário', 'Supervisor', 'Gerente', 'Administradora']]
    ]
  }
};

// ============================================================================
// 2. ESTADO DA APLICAÇÃO
// ============================================================================

let data = {
  produtos: [],
  categorias: [],
  fornecedores: [],
  locais: [],
  usuarios: []
};

let currentPage = 'inicio';
let toastTimer;
let dataReady = false;
let loadError = '';
let deferredInstallPrompt = null;
let supabaseConfig = null;
let authSession = null;

// ============================================================================
// 3. UTILITÁRIOS GERAIS
// ============================================================================

const esc = (v = '') => String(v).replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

function notify(message) {
  const box = document.getElementById('toast');
  box.textContent = message;
  box.classList.add('show');
  
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('show'), 2600);
}

// ============================================================================
// 4. AUTENTICAÇÃO (SUPABASE)
// ============================================================================

async function authRequest(path, payload = null, token = null) {
  if (!supabaseConfig) {
    throw new Error('A configuração do Supabase não foi carregada.');
  }

  const headers = {
    'apikey': supabaseConfig.anonKey,
    'Accept': 'application/json'
  };

  if (payload !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  const response = await fetch(`${supabaseConfig.url}/auth/v1/${path}`, {
    method: payload === null ? 'GET' : 'POST',
    headers,
    body: payload === null ? undefined : JSON.stringify(payload)
  });

  let result = {};
  try {
    result = await response.json();
  } catch {}

  if (!response.ok) {
    throw new Error(result.msg || result.message || 'O Supabase Auth recusou a solicitação.');
  }

  return result;
}

function saveAuthSession(session) {
  authSession = session;
  if (!authSession.expires_at && authSession.expires_in) {
    authSession.expires_at = Math.floor(Date.now() / 1000) + authSession.expires_in;
  }
  localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(authSession));
}

function clearAuthSession() {
  authSession = null;
  localStorage.removeItem(AUTH_SESSION_KEY);
}

async function validAccessToken() {
  if (!authSession?.access_token) {
    throw new Error('Entre novamente para continuar.');
  }

  if (authSession.expires_at && authSession.expires_at < Date.now() / 1000 + 60) {
    if (!authSession.refresh_token) {
      throw new Error('Sua sessão expirou. Entre novamente.');
    }
    const refreshed = await authRequest('token?grant_type=refresh_token', {
      refresh_token: authSession.refresh_token
    });
    saveAuthSession(refreshed);
  }

  return authSession.access_token;
}

function showAuth(message = '', configurationError = false) {
  document.getElementById('auth-screen').hidden = false;
  document.getElementById('sidebar').inert = true;
  document.querySelector('.main-area').inert = true;

  const feedback = document.getElementById('auth-feedback');
  feedback.textContent = message;
  document.getElementById('login-submit').disabled = configurationError;
  document.body.classList.add('auth-required');
}

async function startAuthenticatedApp(user) {
  document.getElementById('auth-screen').hidden = true;
  document.getElementById('sidebar').inert = false;
  document.querySelector('.main-area').inert = false;
  document.body.classList.remove('auth-required');

  const email = user?.email || authSession?.user?.email || 'Conta autenticada';
  const initials = email
    .split('@')[0]
    .split(/[._ -]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('') || 'US';

  document.getElementById('signed-in-email').textContent = email;
  document.getElementById('profile-avatar').textContent = initials;
  document.getElementById('top-avatar').textContent = initials;

  dataReady = false;
  loadError = 'Carregando os dados do inventário…';
  render();

  try {
    data = await loadData();
    dataReady = true;
    render();
  } catch (error) {
    if (authSession) {
      loadError = error instanceof Error ? error.message : 'Não foi possível carregar os dados.';
      notify(loadError);
      render();
    }
  }
}

async function initializeAuth() {
  showAuth();

  try {
    const response = await fetch('/api/config', {
      headers: { 'Accept': 'application/json' }
    });
    
    let config;
    try {
      config = await response.json();
    } catch {
      throw new Error('O servidor retornou uma configuração inválida.');
    }

    if (!response.ok) {
      throw new Error(config.error || 'Não foi possível carregar a configuração do Supabase.');
    }
    supabaseConfig = config;
  } catch (error) {
    showAuth(error instanceof Error ? error.message : 'Configure o Supabase no servidor.', true);
    return;
  }

  try {
    const stored = localStorage.getItem(AUTH_SESSION_KEY);
    if (stored) {
      authSession = JSON.parse(stored);
      const user = await authRequest('user', null, await validAccessToken());
      await startAuthenticatedApp(user);
      return;
    }
  } catch {
    clearAuthSession();
  }

  showAuth('Entre com seu e-mail e senha.');
}

async function signOut() {
  const token = authSession?.access_token;
  clearAuthSession();
  dataReady = false;
  data = { produtos: [], categorias: [], fornecedores: [], locais: [], usuarios: [] };

  try {
    if (token && supabaseConfig) {
      await authRequest('logout', {}, token);
    }
  } catch {}

  showAuth('Você saiu da sua conta.');
}

function bindAuth() {
  document.getElementById('login-form').addEventListener('submit', async event => {
    event.preventDefault();
    const button = document.getElementById('login-submit');
    const feedback = document.getElementById('auth-feedback');
    const form = new FormData(event.currentTarget);

    button.disabled = true;
    feedback.textContent = 'Conectando…';

    try {
      const session = await authRequest('token?grant_type=password', {
        email: form.get('email'),
        password: form.get('password')
      });
      saveAuthSession(session);
      await startAuthenticatedApp(session.user);
      feedback.textContent = '';
    } catch (error) {
      clearAuthSession();
      feedback.textContent = error instanceof Error ? error.message : 'Não foi possível entrar.';
    } finally {
      button.disabled = false;
    }
  });
}

// ============================================================================
// 5. COMUNICAÇÃO COM A API
// ============================================================================

async function apiRequest(options = {}) {
  const token = await validAccessToken();
  const headers = {
    ...(options.headers || {}),
    Authorization: 'Bearer ' + token,
    Accept: 'application/json'
  };

  const response = await fetch('/api', { ...options, headers });
  let result = {};
  try {
    result = await response.json();
  } catch {}

  if (response.status === 401) {
    clearAuthSession();
    showAuth(result.error || 'Sua sessão terminou. Entre novamente.');
    throw new Error(result.error || 'Sua sessão terminou. Entre novamente.');
  }

  if (!response.ok) {
    throw new Error(result.error || 'O servidor não conseguiu concluir a solicitação.');
  }

  return result;
}

async function loadData() {
  return apiRequest();
}

async function persist() {
  try {
    await apiRequest({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return true;
  } catch (error) {
    notify(error instanceof Error ? error.message : 'Não foi possível salvar no servidor.');
    return false;
  }
}

// ============================================================================
// 6. PWA E INSTALAÇÃO
// ============================================================================

function setupPwa() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./service-worker.js')
      .catch(error => console.error('Não foi possível habilitar o modo offline:', error));
  }

  const installButton = document.getElementById('install-app');
  const installHelp = document.getElementById('install-help-dialog');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  if (isStandalone) return;

  installButton.hidden = false;

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredInstallPrompt = event;
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    installButton.hidden = true;
    notify('Aplicativo instalado com sucesso.');
  });

  installButton.onclick = async () => {
    if (!deferredInstallPrompt) {
      installHelp.showModal();
      return;
    }

    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;

    if (choice.outcome === 'accepted') {
      installButton.hidden = true;
    } else {
      notify('Instalação cancelada. Você pode tentar novamente pelo menu do navegador.');
    }
  };

  document.getElementById('install-help-close').onclick = () => installHelp.close();
  document.getElementById('install-help-done').onclick = () => installHelp.close();
  installHelp.addEventListener('click', event => {
    if (event.target === installHelp) installHelp.close();
  });
}

// ============================================================================
// 7. NAVEGAÇÃO E RENDERIZAÇÃO PRINCIPAL
// ============================================================================

function setPage(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(b => {
    b.classList.toggle('active', b.dataset.page === page);
  });
  document.getElementById('crumb-current').textContent = page === 'inicio' ? 'Visão geral' : meta[page].title;
  document.getElementById('sidebar').classList.remove('open');
  render();
}

function refreshNavigation() {
  document.getElementById('nav-products').textContent = data.produtos.length;
}

function render() {
  if (!dataReady) {
    document.getElementById('content').innerHTML = `
      <section class="page-head">
        <div>
          <div class="eyebrow">CONEXÃO NECESSÁRIA</div>
          <h1>Não foi possível carregar o inventário</h1>
          <p>${esc(loadError || 'Conecte o servidor e o Supabase para acessar os dados.')}</p>
        </div>
        <button class="button button-primary" onclick="location.reload()">Tentar novamente</button>
      </section>
    `;
    return;
  }

  refreshNavigation();
  currentPage === 'inicio' ? renderDashboard() : renderTable(currentPage);
}

// ============================================================================
// 8. COMPONENTES DE DASHBOARD
// ============================================================================

function renderDashboard() {
  const totalUnits = data.produtos.reduce((n, p) => n + (Number(p.quantidade) || 0), 0);
  const low = data.produtos.filter(p => Number(p.quantidade) <= Number(p.minimo)).length;
  const actions = ['produtos', 'categorias', 'fornecedores', 'locais'];
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date()).toLocaleUpperCase('pt-BR');

  const categoryChipsHTML = data.categorias
    .map(c => `<span class="category-chip">${esc(c.nome)} <b>${data.produtos.filter(p => p.categoria === c.nome).length}</b></span>`)
    .join('') || '<span class="category-chip">Nenhuma categoria cadastrada</span>';

  document.getElementById('content').innerHTML = `
    <section class="page-head">
      <div>
        <div class="eyebrow">${formattedDate}</div>
        <h1>Seu inventário, em dia<span style="color:#6074ee">.</span></h1>
        <p>Aqui está um resumo do que acontece no seu espaço de trabalho.</p>
      </div>
      <button class="button button-primary" id="dashboard-add"><span>＋</span> Novo cadastro</button>
    </section>

    <section class="metrics" aria-label="Resumo do inventário">
      ${metric('Produtos cadastrados', data.produtos.length, '▦', '+2 este mês', '')}
      ${metric('Unidades em estoque', totalUnits, '◫', 'Itens distribuídos nos seus locais', 'green')}
      ${metric('Categorias ativas', data.categorias.length, '⌘', 'Organização do catálogo', 'orange')}
      ${metric('Estoque baixo', low, '↘', low ? 'Itens precisam de atenção' : 'Tudo em níveis saudáveis', 'pink')}
    </section>

    <section class="dashboard-grid">
      <article class="panel">
        <div class="panel-head">
          <div>
            <h2>Atividade recente</h2>
            <p>Uma visão rápida das ações no inventário</p>
          </div>
          <button class="text-link" id="activity-link">Ver produtos →</button>
        </div>
        <div class="activity-list">${activity()}</div>
      </article>

      <article class="panel">
        <div class="panel-head">
          <div>
            <h2>Acesso rápido</h2>
            <p>O que você quer organizar hoje?</p>
          </div>
        </div>
        <div class="quick-grid">
          ${actions.map(k => `
            <button class="quick-action" data-quick="${k}">
              <span>${meta[k].icon}</span>
              <strong>${meta[k].title}</strong>
              <small>${data[k].length} cadastrados</small>
            </button>
          `).join('')}
        </div>
      </article>
    </section>

    <section class="report-grid">
      <article class="report-card">
        <h3>Produtos por categoria</h3>
        ${categoryBars()}
      </article>
      <article class="report-card">
        <h3>Categorias do seu inventário</h3>
        <div class="category-chips">${categoryChipsHTML}</div>
      </article>
    </section>

    <div class="demo-note">
      <span>✳</span>
      <p><strong>Dados sincronizados.</strong> As alterações são gravadas no banco Supabase pelo servidor.</p>
    </div>
  `;

  document.getElementById('dashboard-add').onclick = () => openPicker();
  document.getElementById('activity-link').onclick = () => setPage('produtos');
  document.querySelectorAll('[data-quick]').forEach(b => {
    b.onclick = () => setPage(b.dataset.quick);
  });
}

function metric(label, value, icon, note, color) {
  return `
    <article class="metric">
      <div class="metric-top">${label}<span class="metric-icon ${color}">${icon}</span></div>
      <div class="metric-value">${value}</div>
      <div class="metric-note">${note}</div>
    </article>
  `;
}

function activity() {
  const records = data.produtos.slice(0, 3);
  if (!records.length) {
    return '<p class="empty-activity">Seus registros recentes aparecerão aqui quando você adicionar produtos.</p>';
  }

  return records.map((p, i) => `
    <div class="activity-item">
      <span class="activity-symbol">${i === 0 ? '＋' : '▦'}</span>
      <div class="activity-copy">
        <strong>${i === 0 ? 'Produto disponível no inventário' : 'Item cadastrado'} · ${esc(p.nome)}</strong>
        <span>${esc(p.categoria)}${p.local ? ' · ' + esc(p.local) : ''}</span>
      </div>
      <span class="activity-time">${i === 0 ? 'Agora' : 'Demonstração'}</span>
    </div>
  `).join('');
}

function categoryBars() {
  if (!data.categorias.length) {
    return '<span class="category-chip">Adicione uma categoria para começar.</span>';
  }

  const max = Math.max(...data.categorias.map(x => data.produtos.filter(p => p.categoria === x.nome).length), 1);

  return data.categorias.slice(0, 5).map(c => {
    const n = data.produtos.filter(p => p.categoria === c.nome).length;
    const width = Math.max((n / max) * 100, n ? 9 : 0);

    return `
      <div class="stock-row">
        <span class="stock-label">${esc(c.nome)}</span>
        <div class="stock-track">
          <div class="stock-fill" style="width:${width}%"></div>
        </div>
        <span class="stock-number">${n}</span>
      </div>
    `;
  }).join('');
}

// ============================================================================
// 9. COMPONENTES DE TABELA E LISTAGEM
// ============================================================================

function renderTable(key) {
  const m = meta[key];
  const rows = data[key];

  const extraProductReport = key === 'produtos' ? `
    <section class="report-grid">
      <article class="report-card">
        <h3>Níveis de estoque</h3>
        ${inventoryBars()}
      </article>
      <article class="report-card">
        <h3>Dica para sua organização</h3>
        <p style="font-size:10px;color:#8290a4;line-height:1.8;margin:0">
          Acompanhe a coluna <strong>Em estoque</strong>. Quando a quantidade chega ao limite mínimo, o item é sinalizado para ajudar você a planejar a reposição.
        </p>
      </article>
    </section>
  ` : '';

  document.getElementById('content').innerHTML = `
    <section class="page-head">
      <div>
        <div class="eyebrow">SEU ESPAÇO DE TRABALHO</div>
        <h1>${m.title}</h1>
        <p>${m.description}</p>
      </div>
      <button class="button button-primary" id="add-record"><span>＋</span> Cadastrar ${m.singular.toLowerCase()}</button>
    </section>

    <section class="table-panel">
      <div class="table-toolbar">
        <span class="table-count"><strong>${rows.length}</strong>${rows.length === 1 ? 'registro' : 'registros'} no total</span>
        <label class="search-box">
          <span>⌕</span>
          <input id="table-search" type="search" placeholder="Buscar ${m.singular.toLowerCase()}..." aria-label="