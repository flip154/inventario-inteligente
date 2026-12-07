let activeStockMovement = null;
const stockMovementDialog = document.getElementById('stock-movement-dialog');
const stockMovementForm = document.getElementById('stock-movement-form');
const stockMovementQuantity = document.getElementById('stock-movement-quantity');
const stockMovementPin = document.getElementById('stock-movement-pin');
const stockMovementFeedback = document.getElementById('stock-movement-feedback');
const reportObserver = new MutationObserver(() => {
  const content = document.getElementById('content');
  const heading = content.querySelector('.page-head h1');
  const toolbar = content.querySelector('.table-toolbar');
  if (!heading || !toolbar || !heading.textContent.startsWith('Produtos') || toolbar.querySelector('#download-stock-report')) return;
  const button = document.createElement('button');
  button.id = 'download-stock-report';
  button.type = 'button';
  button.className = 'button button-quiet';
  button.textContent = 'Baixar CSV de movimentações';
  button.addEventListener('click', downloadStockReport);
  toolbar.insertBefore(button, toolbar.firstChild);
});
reportObserver.observe(document.getElementById('content'), { childList: true, subtree: true });
async function downloadStockReport() {
  const button = document.getElementById('download-stock-report');
  button.disabled = true;
  try {
    const report = await apiRequest({ method: 'GET', url: '/api?action=stock_report' });
    const movements = Array.isArray(report.movements) ? report.movements : [];
    const notifications = Array.isArray(report.notifications) ? report.notifications : [];
    const products = Array.isArray(report.products) ? report.products : (Array.isArray(data.produtos) ? data.produtos : []);
    const columns = [['Data e hora', 'created_at'], ['Código', 'product_code'], ['Produto', 'product_name'], ['Categoria', 'category'], ['Marca', 'brand'], ['Fornecedor', 'supplier'], ['Local', 'location'], ['Estoque mínimo', 'minimum'], ['Tipo de registro', 'record_type'], ['Movimentação', 'movement_type'], ['Quantidade', 'quantity'], ['Saldo', 'balance_after'], ['Responsável', 'actor_email'], ['Detalhes', 'details']];
    const notificationRows = notifications.map(item => {
      const message = String(item.message || '');
      const separator = message.indexOf(':');
      const productName = separator < 0 ? '' : message.slice(0, separator).trim();
      const detail = separator < 0 ? message : message.slice(separator + 1).trim();
      const product = products.find(row => String(row.nome || '').toLocaleLowerCase('pt-BR') === productName.toLocaleLowerCase('pt-BR'));
      const kind = /entrada de estoque/i.test(item.title) ? 'Entrada'
        : /saída de estoque/i.test(item.title) ? 'Saída'
        : /produto adicionado ao estoque/i.test(item.title) ? 'Cadastro'
        : /produto removido do estoque/i.test(item.title) ? 'Remoção'
        : /estoque atualizado/i.test(item.title) ? 'Ajuste de saldo'
        : String(item.title || 'Registro');
      const amount = detail.match(/^[+−-]?\s*(\d+)\s+unidade/i)?.[1] || '';
      const balance = detail.match(/saldo:\s*(\d+)/i)?.[1]
        || (kind === 'Cadastro' ? detail.match(/^(\d+)\s+unidade/i)?.[1] : '')
        || (kind === 'Ajuste de saldo' ? detail.match(/→\s*(\d+)/)?.[1] : '')
        || (kind === 'Remoção' ? '0' : '');
      return { id: item.id, created_at: item.created_at, product_code: product?.codigo || '', product_name: productName, category: product?.categoria || '', brand: product?.marca || '', supplier: product?.fornecedor || '', location: product?.local || '', minimum: product?.minimo || '', record_type: kind, movement_type: ['Entrada', 'Saída'].includes(kind) ? kind.toLocaleLowerCase('pt-BR') : '', quantity: amount, balance_after: balance, actor_email: item.actor_email || '', details: message };
    });
    const currentProducts = products.map(product => ({ created_at: '', product_code: product.codigo || '', product_name: product.nome || '', category: product.categoria || '', brand: product.marca || '', supplier: product.fornecedor || '', location: product.local || '', minimum: product.minimo || '0', record_type: 'Produto cadastrado', movement_type: 'Saldo atual', quantity: '', balance_after: product.quantidade || '0', actor_email: '', details: 'Saldo atual no inventário' }));
    const history = [...notificationRows, ...movements.filter(movement => !notificationRows.some(row =>
      row.movement_type === movement.movement_type
      && row.product_name.toLocaleLowerCase('pt-BR') === String(movement.product_name || '').toLocaleLowerCase('pt-BR')
      && String(row.quantity) === String(movement.quantity)
      && String(row.balance_after) === String(movement.balance_after)
      && Math.abs(new Date(row.created_at) - new Date(movement.created_at)) < 300000
    )).map(movement => ({ ...movement, record_type: 'Movimentação registrada', details: '' }))].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    const cell = value => {
      const raw = String(value ?? '');
      return '"' + (/^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw).replaceAll('"', '""') + '"';
    };
    const formatDate = value => value ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(value)) : '';
    const csvRows = [...currentProducts, ...history];
    const csv = '\uFEFF' + [columns.map(([label]) => cell(label)).join(';'), ...csvRows.map(row => columns.map(([, key]) => cell(key === 'created_at' ? formatDate(row[key]) : row[key])).join(';'))].join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'relatorio-movimentacao-produtos-' + new Date().toISOString().slice(0, 10) + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    notify('CSV baixado com produtos atuais e todo o histórico de registros. Abra no Excel.');
  } catch (error) {
    notify(error instanceof Error ? error.message : 'Não foi possível gerar o relatório.', 'stock-warning');
  } finally { button.disabled = false; }
}
new MutationObserver(() => {
  const quantityField = document.querySelector('#form-fields input[name="quantidade"]');
  if (quantityField) {
    if (!quantityField.value) quantityField.value = '0';
    const isNewProduct = document.getElementById('dialog-title').textContent.startsWith('Cadastrar');
    quantityField.readOnly = !isNewProduct;
    quantityField.title = isNewProduct ? 'Informe o saldo inicial do produto.' : 'Altere o saldo pelos botões de entrada e saída, com seu PIN.';
    const field = quantityField.closest('.form-field');
    if (field && !field.querySelector('.stock-balance-help')) {
      const help = document.createElement('small');
      help.className = 'stock-balance-help';
      help.textContent = isNewProduct
        ? 'Informe a quantidade inicial. Para entradas e saídas posteriores, use os botões na lista e confirme com seu PIN.'
        : 'Para alterar o saldo, use Entrada ou Saída na lista de produtos e confirme com seu PIN.';
      field.append(help);
    }
  }
}).observe(document.getElementById('form-fields'), { childList: true, subtree: true });
function openStockMovement(productIndex, type) {
  const product = data.produtos[productIndex];
  if (!product) return;
  activeStockMovement = { productIndex, type };
  const isEntry = type === 'entrada';
  const stock = Number(product.quantidade) || 0;
  document.getElementById('stock-movement-title').textContent = isEntry ? 'Registrar entrada' : 'Registrar saída';
  document.getElementById('stock-movement-eyebrow').textContent = isEntry ? 'ENTRADA DE ESTOQUE' : 'SAÍDA DE ESTOQUE';
  document.getElementById('stock-movement-description').textContent = `${product.nome} · saldo atual: ${stock} ${stock === 1 ? 'unidade' : 'unidades'}.`;
  stockMovementQuantity.value = '';
  stockMovementPin.value = '';
  stockMovementQuantity.max = isEntry ? '' : String(stock);
  stockMovementFeedback.textContent = '';
  document.getElementById('stock-movement-submit').classList.toggle('stock-movement-out', !isEntry);
  stockMovementDialog.showModal();
  stockMovementQuantity.focus();
}
document.getElementById('content').addEventListener('click', event => {
  const button = event.target.closest('[data-stock-movement]');
  if (button) openStockMovement(Number(button.dataset.product), button.dataset.stockMovement);
});
document.getElementById('stock-movement-close').addEventListener('click', () => stockMovementDialog.close());
document.getElementById('stock-movement-cancel').addEventListener('click', () => stockMovementDialog.close());
stockMovementDialog.addEventListener('click', event => { if (event.target === stockMovementDialog) stockMovementDialog.close(); });
stockMovementDialog.addEventListener('close', () => { stockMovementPin.value = ''; });
stockMovementForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (!activeStockMovement) return;
  const amount = Number(stockMovementQuantity.value);
  if (!Number.isSafeInteger(amount) || amount <= 0) { stockMovementFeedback.textContent = 'Informe uma quantidade inteira maior que zero.'; return; }
  if (!/^\d{4}$/.test(stockMovementPin.value)) { stockMovementFeedback.textContent = 'Informe seu PIN de 4 dígitos.'; return; }
  const { productIndex, type } = activeStockMovement;
  const product = data.produtos[productIndex];
  if (!product) { stockMovementFeedback.textContent = 'Este produto não está mais disponível.'; return; }
  const submit = document.getElementById('stock-movement-submit');
  submit.disabled = true;
  try {
    const result = await apiRequest({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'stock_movement',productCode:product.codigo,type,quantity:amount,pin:stockMovementPin.value})});
    product.quantidade = String(result.quantity);
    product.status = result.status;
    const balance = result.quantity;
    stockMovementDialog.close();
    render();
    const direction = type === 'entrada' ? 'Entrada registrada' : 'Saída registrada';
    const minimum = Number(product.minimo) || 0;
    const tone = balance <= minimum ? 'stock-alert' : type === 'saida' ? 'stock-warning' : '';
    await recordStockNotification(type==='entrada'?'Entrada de estoque':'Saída de estoque',product.nome+': '+(type==='entrada'?'+':'−')+amount+' '+(amount===1?'unidade':'unidades')+'. Saldo: '+balance+'.',tone); notify(`${direction}: ${amount} ${amount === 1 ? 'unidade' : 'unidades'} de ${product.nome}. Saldo: ${balance}.`, tone);
  } catch (error) {
    stockMovementFeedback.textContent = error instanceof Error ? error.message : 'Não foi possível registrar a movimentação.';
    if (/configure seu PIN/i.test(stockMovementFeedback.textContent)) document.getElementById('stock-pin-dialog').showModal();
  } finally { submit.disabled = false; }
});

const stockPinDialog = document.getElementById('stock-pin-dialog');
document.getElementById('stock-pin-open').addEventListener('click', () => { document.getElementById('stock-pin-form').reset(); document.getElementById('stock-pin-feedback').textContent = ''; stockPinDialog.showModal(); });
document.getElementById('stock-pin-close').addEventListener('click', () => stockPinDialog.close());
document.getElementById('stock-pin-cancel').addEventListener('click', () => stockPinDialog.close());
stockPinDialog.addEventListener('click', event => { if (event.target === stockPinDialog) stockPinDialog.close(); });
stockPinDialog.addEventListener('close', () => { document.getElementById('stock-pin-form').reset(); });
document.getElementById('stock-pin-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const currentPin = String(form.get('pin_atual') || '');
  const newPin = String(form.get('novo_pin') || '');
  const confirmation = String(form.get('confirmar_pin') || '');
  const feedback = document.getElementById('stock-pin-feedback');
  const submit = document.getElementById('stock-pin-submit');
  if (!/^\d{4}$/.test(newPin)) { feedback.textContent = 'O PIN precisa ter 4 dígitos.'; return; }
  if (newPin !== confirmation) { feedback.textContent = 'Os PINs não coincidem.'; return; }
  submit.disabled = true;
  feedback.textContent = '';
  try {
    await apiRequest({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'configure_stock_pin',currentPin:currentPin||null,newPin})});
    stockPinDialog.close();
    notify('PIN de movimentação salvo para esta conta.');
  } catch (error) {
    feedback.textContent = error instanceof Error ? error.message : 'Não foi possível salvar o PIN.';
  } finally { submit.disabled = false; }
});

