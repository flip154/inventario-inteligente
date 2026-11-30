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

