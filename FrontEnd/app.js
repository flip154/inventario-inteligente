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

