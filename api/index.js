const fields = {
  produtos: ['nome', 'categoria', 'fornecedor', 'marca', 'local', 'quantidade', 'minimo', 'status'],
  categorias: ['nome', 'descricao', 'produtos', 'status'],
  fornecedores: ['nome', 'contato', 'email', 'telefone', 'categoria', 'status'],
  locais: ['nome', 'categoria', 'setor', 'itens', 'responsavel', 'status'],
  usuarios: ['nome', 'cpf', 'email', 'cargo', 'status'],
};

const initialData = () => ({
  produtos: [
    { nome: 'Notebook Dell Inspiron 15', categoria: 'Eletrônicos', fornecedor: 'TechSupply Brasil', marca: 'Dell', local: 'Estoque principal', quantidade: '18', minimo: '5', status: 'Disponível' },
    { nome: 'Cadeira ergonômica Pro', categoria: 'Mobiliário', fornecedor: 'Office Center', marca: 'Flexform', local: 'Sala de equipamentos', quantidade: '4', minimo: '6', status: 'Estoque baixo' },
    { nome: 'Papel sulfite A4 · caixa', categoria: 'Escritório', fornecedor: 'Papelaria Horizonte', marca: 'Chamex', local: 'Estoque principal', quantidade: '32', minimo: '10', status: 'Disponível' },
    { nome: 'Monitor LED 24 polegadas', categoria: 'Eletrônicos', fornecedor: 'TechSupply Brasil', marca: 'LG', local: 'Sala de equipamentos', quantidade: '11', minimo: '4', status: 'Disponível' },
    { nome: 'Kit teclado e mouse sem fio', categoria: 'Eletrônicos', fornecedor: 'TechSupply Brasil', marca: 'Logitech', local: 'Estoque secundário', quantidade: '3', minimo: '5', status: 'Estoque baixo' },
  ],
  categorias: [
    { nome: 'Eletrônicos', descricao: 'Equipamentos e acessórios de tecnologia', produtos: '3', status: 'Ativa' },
    { nome: 'Escritório', descricao: 'Materiais de uso cotidiano', produtos: '1', status: 'Ativa' },
    { nome: 'Mobiliário', descricao: 'Móveis para ambientes de trabalho', produtos: '1', status: 'Ativa' },
    { nome: 'Limpeza', descricao: 'Materiais de limpeza e conservação', produtos: '0', status: 'Ativa' },
  ],
  fornecedores: [
    { nome: 'TechSupply Brasil', contato: 'Rafael Costa', email: 'vendas@techsupply.com.br', telefone: '(11) 3456-7800', categoria: 'Tecnologia', status: 'Ativo' },
    { nome: 'Office Center', contato: 'Paula Mendes', email: 'paula@officecenter.com.br', telefone: '(11) 3988-1200', categoria: 'Mobiliário', status: 'Ativo' },
    { nome: 'Papelaria Horizonte', contato: 'Lucas Ribeiro', email: 'contato@horizonte.com.br', telefone: '(21) 2444-9010', categoria: 'Papelaria', status: 'Ativo' },
  ],
  locais: [
    { nome: 'Estoque principal', categoria: 'Geral', setor: 'Prédio A · Térreo', itens: '50', responsavel: 'Mariana Alves', status: 'Ativo' },
    { nome: 'Estoque secundário', categoria: 'Geral', setor: 'Prédio B · Sala 12', itens: '18', responsavel: 'João Pedro', status: 'Ativo' },
    { nome: 'Sala de equipamentos', categoria: 'Eletrônicos', setor: 'Prédio A · 2º andar', itens: '15', responsavel: 'Ana Costa', status: 'Ativo' },
  ],
  usuarios: [
    { nome: 'Mariana Alves', cpf: '•••.•••.•••-42', email: 'mariana.alves@empresa.com', cargo: 'Administradora', status: 'Ativo' },
    { nome: 'João Pedro Santos', cpf: '•••.•••.•••-18', email: 'joao.santos@empresa.com', cargo: 'Supervisor', status: 'Ativo' },
    { nome: 'Ana Costa Lima', cpf: '•••.•••.•••-73', email: 'ana.lima@empresa.com', cargo: 'Funcionária', status: 'Ativo' },
  ],
});

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Dados de inventário inválidos.');
  for (const [table, columns] of Object.entries(fields)) {
    if (!Array.isArray(data[table])) throw new Error(`A lista ${table} precisa ser válida.`);
    for (const item of data[table]) {
      if (!item || typeof item !== 'object' || columns.some((column) => !Object.hasOwn(item, column) || !['string', 'number', 'boolean'].includes(typeof item[column]))) {
        throw new Error(`A lista ${table} contém um registro ou campo inválido.`);
      }
    }
  }
  for (const product of data.produtos) {
    for (const column of ['quantidade', 'minimo']) {
      const value = String(product[column]);
      if (!/^\d+$/.test(value) || Number(value) > 2147483647) throw new Error('Os campos de quantidade precisam ser números inteiros não negativos.');
    }
  }
  for (const category of data.categorias) category.produtos = String(data.produtos.filter((product) => product.categoria === category.nome).length);
  for (const place of data.locais) place.itens = String(data.produtos.filter((product) => product.local === place.nome).length);
}

async function supabase(path, { method = 'GET', body } = {}) {
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !secret) throw new Error('Configure SUPABASE_URL e SUPABASE_SECRET_KEY nas variáveis da Vercel.');
  const headers = { apikey: secret, Accept: 'application/json' };
  if (!secret.startsWith('sb_secret_')) headers.Authorization = `Bearer ${secret}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const result = await fetch(`${url}/rest/v1/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await result.text();
  if (!result.ok) {
    console.error('Supabase REST error', result.status, text);
    throw new Error('Não foi possível acessar o Supabase. Confira as chaves e se o schema SQL foi executado.');
  }
  return text ? JSON.parse(text) : null;
}

async function supabaseAsUser(path, token, { method = 'POST', body } = {}) {
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
  if (!url || !key) throw new Error('Configure SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY nas variáveis da Vercel.');
  const headers = { apikey: key, Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' };
  const result = await fetch(`${url}/rest/v1/${path}`, { method, headers, body: JSON.stringify(body) });
  const text = await result.text();
  if (!result.ok) {
    console.error('Supabase user RPC error', result.status, text);
    throw new Error('O Supabase recusou a operação. Confira as permissões da conta e o schema instalado.');
  }
  return text ? JSON.parse(text) : null;
}

async function authorize(request) {
  const bearer = /^Bearer\s+(.+)$/i.exec(request.headers.authorization || '');
  if (!bearer) { const error = new Error('Entre com sua conta para continuar.'); error.status = 401; throw error; }
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
  const allowed = (process.env.SUPABASE_ALLOWED_EMAILS || '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean);
  if (!url || !key || !allowed.length) throw new Error('Configure URL, chave pública e SUPABASE_ALLOWED_EMAILS nas variáveis da Vercel.');
  const result = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${bearer[1]}` } });
  const user = await result.json().catch(() => ({}));
  if (result.status === 401 || result.status === 403) { const error = new Error('Sua sessão expirou ou não é válida. Entre novamente.'); error.status = 401; throw error; }
  if (!result.ok || !user.email) throw new Error('Não foi possível validar sua sessão no Supabase Auth. Tente novamente.');
  if (!allowed.includes(user.email.toLowerCase())) { const error = new Error('Sua conta não está autorizada a acessar o inventário.'); error.status = 401; throw error; }
  return bearer[1];
}

async function loadInventory(userToken) {
  const result = await supabase('rpc/carregar_inventario');
  if (!result || !result.dados) throw new Error('Execute BackEnd/supabase-schema.sql no projeto Supabase.');
  if (!result.inicializado) {
    const seed = initialData();
    validate(seed);
    await supabaseAsUser('rpc/salvar_inventario', userToken, { body: { dados: seed } });
    const initialized = await supabase('rpc/carregar_inventario');
    return initialized?.dados || seed;
  }
  return result.dados;
}

async function stockReport(userToken) {
  const [inventory, movements, notifications] = await Promise.all([
    loadInventory(userToken),
    supabase('stock_movements?select=id,product_code,product_name,movement_type,quantity,balance_after,actor_email,created_at&order=created_at.desc'),
    supabase('stock_notifications?select=id,title,message,tone,actor_email,created_at&order=created_at.desc&limit=100'),
  ]);
  return { products: inventory.produtos || [], movements: movements || [], notifications: notifications || [] };
}

module.exports = async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(request.method)) {
    response.setHeader('Allow', 'GET, POST');
    response.status(405).json({ error: 'Método não permitido.' });
    return;
  }
  try {
    const userToken = await authorize(request);
    const action = new URL(request.url || '/', 'http://localhost').searchParams.get('action');
    if (request.method === 'GET') {
      response.status(200).json(action === 'stock_report' ? await stockReport(userToken) : await loadInventory(userToken));
      return;
    }
    if (request.body?.action === 'stock_movement') {
      const result = await supabaseAsUser('rpc/registrar_movimentacao_estoque', userToken, {
        body: {
          pin: request.body.pin,
          codigo_produto: request.body.productCode,
          tipo: request.body.type,
          quantidade: request.body.quantity,
        },
      });
      if (!result?.ok) { const error = new Error(result?.error || 'Não foi possível registrar a movimentação.'); error.status = 400; throw error; }
      response.status(200).json({ quantity: result.quantidade, status: result.status });
      return;
    }
    if (request.body?.action === 'configure_stock_pin') {
      const result = await supabaseAsUser('rpc/configurar_pin_estoque', userToken, {
        body: { novo_pin: request.body.newPin, pin_atual: request.body.currentPin || null },
      });
      if (!result?.ok) { const error = new Error(result?.error || 'Não foi possível salvar o PIN.'); error.status = 400; throw error; }
      response.status(200).json({ ok: true });
      return;
    }
    try {
      validate(request.body);
    } catch (error) {
      error.status = 400;
      throw error;
    }
    await supabaseAsUser('rpc/salvar_inventario', userToken, { body: { dados: request.body } });
    response.status(200).json({ saved: true });
  } catch (error) {
    const status = error.status || (error instanceof SyntaxError ? 400 : 500);
    if (status >= 500) console.error('Inventory API error:', error);
    response.status(status).json({ error: error.message || 'Não foi possível concluir a solicitação.' });
  }
};
