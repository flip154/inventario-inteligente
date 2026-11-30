(() => {
  'use strict';

  // ==========================================================================
  // 1. Estado e Referências do DOM
  // ==========================================================================
  const state = {
    activeMovement: null, // { productIndex: number, type: 'entrada' | 'saida' }
  };

  const elements = {
    content: document.getElementById('content'),
    formFields: document.getElementById('form-fields'),
    dialogTitle: document.getElementById('dialog-title'),

    // Modal de Movimentação de Estoque
    movementDialog: document.getElementById('stock-movement-dialog'),
    movementForm: document.getElementById('stock-movement-form'),
    movementTitle: document.getElementById('stock-movement-title'),
    movementEyebrow: document.getElementById('stock-movement-eyebrow'),
    movementDescription: document.getElementById('stock-movement-description'),
    movementQuantity: document.getElementById('stock-movement-quantity'),
    movementPin: document.getElementById('stock-movement-pin'),
    movementFeedback: document.getElementById('stock-movement-feedback'),
    movementSubmit: document.getElementById('stock-movement-submit'),
    movementClose: document.getElementById('stock-movement-close'),
    movementCancel: document.getElementById('stock-movement-cancel'),

    // Modal de Configuração de PIN
    pinDialog: document.getElementById('stock-pin-dialog'),
    pinForm: document.getElementById('stock-pin-form'),
    pinFeedback: document.getElementById('stock-pin-feedback'),
    pinSubmit: document.getElementById('stock-pin-submit'),
    pinOpen: document.getElementById('stock-pin-open'),
    pinClose: document.getElementById('stock-pin-close'),
    pinCancel: document.getElementById('stock-pin-cancel'),
  };

  // ==========================================================================
  // 2. Utilitários Compartilhados
  // ==========================================================================
  const PIN_REGEX = /^\d{4}$/;

  const isValidPin = (pin) => PIN_REGEX.test(pin);

  const formatUnits = (count) => `${count} ${count === 1 ? 'unidade' : 'unidades'}`;

  /**
   * Configura fechamento padrão de <dialog> (botões fechar/cancelar e clique no backdrop).
   */
  function bindDialogDismiss(dialog, { closeBtn, cancelBtn, onClose } = {}) {
    closeBtn?.addEventListener('click', () => dialog.close());
    cancelBtn?.addEventListener('click', () => dialog.close());

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });

    if (onClose) {
      dialog.addEventListener('close', onClose);
    }
  }

  // ==========================================================================
  // 3. Proteção do Campo de Saldo e Exclusão de Produtos
  // ==========================================================================
  function setupQuantityFieldProtection() {
    if (!elements.formFields) return;

    const observer = new MutationObserver(() => {
      const quantityInput = elements.formFields.querySelector('input[name="quantidade"]');
      if (!quantityInput) return;

      if (!quantityInput.value) quantityInput.value = '0';
      quantityInput.readOnly = true;
      quantityInput.title = 'Altere o saldo pelos botões de entrada e saída, com seu PIN.';

      const fieldWrapper = quantityInput.closest('.form-field');
      if (fieldWrapper && !fieldWrapper.querySelector('.stock-balance-help')) {
        const isCreating = elements.dialogTitle?.textContent.startsWith('Cadastrar');
        const helpText = document.createElement('small');
        helpText.className = 'stock-balance-help';
        helpText.textContent = isCreating
          ? 'O saldo começa em zero. Após salvar, use Entrada na lista de produtos e confirme com seu PIN.'
          : 'Para alterar o saldo, use Entrada ou Saída na lista de produtos e confirme com seu PIN.';

        fieldWrapper.append(helpText);
      }
    });

    observer.observe(elements.formFields, { childList: true, subtree: true });
  }

  function preventDeleteWithPositiveStock(event) {
    if (!(event.target instanceof Element)) return;

    const deleteButton = event.target.closest('[data-delete][data-key="produtos"]');
    if (!deleteButton) return;

    const product = data.produtos[Number(deleteButton.dataset.delete)];
    if (!product || Number(product.quantidade) <= 0) return;

    event.stopImmediatePropagation();
    notify(`Registre uma saída de estoque antes de excluir ${product.nome}. O saldo precisa chegar a zero.`);
  }

  // ==========================================================================
  // 4. Movimentação de Estoque (Entrada / Saída)
  // ==========================================================================
  function openStockMovementModal(productIndex, type) {
    const product = data.produtos[productIndex];
    if (!product) return;

    state.activeMovement = { productIndex, type };

    const isEntry = type === 'entrada';
    const currentStock = Number(product.quantidade) || 0;

    elements.movementTitle.textContent = isEntry ? 'Registrar entrada' : 'Registrar saída';
    elements.movementEyebrow.textContent = isEntry ? 'ENTRADA DE ESTOQUE' : 'SAÍDA DE ESTOQUE';
    elements.movementDescription.textContent = `${product.nome} · saldo atual: ${formatUnits(currentStock)}.`;

    elements.movementQuantity.value = '';
    elements.movementQuantity.max = isEntry ? '' : String(currentStock);
    elements.movementPin.value = '';
    elements.movementFeedback.textContent = '';

    elements.movementSubmit.classList.toggle('stock-movement-out', !isEntry);

    elements.movementDialog.showModal();
    elements.movementQuantity.focus();
  }

  function validateStockMovement(amount, pin, product) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return 'Informe uma quantidade inteira maior que zero.';
    }
    if (!isValidPin(pin)) {
      return 'Informe seu PIN de 4 dígitos.';
    }
    if (!product) {
      return 'Este produto não está mais disponível.';
    }
    return null;
  }

  async function handleStockMovementSubmit(event) {
    event.preventDefault();
    if (!state.activeMovement) return;

    const { productIndex, type } = state.activeMovement;
    const product = data.produtos[productIndex];
    const amount = Number(elements.movementQuantity.value);
    const pin = elements.movementPin.value;

    const validationError = validateStockMovement(amount, pin, product);
    if (validationError) {
      elements.movementFeedback.textContent = validationError;
      return;
    }

    elements.movementSubmit.disabled = true;

    try {
      const result = await apiRequest({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'stock_movement',
          productCode: product.codigo,
          type,
          quantity: amount,
          pin,
        }),
      });

      const newBalance = result.quantity;
      product.quantidade = String(newBalance);
      product.status = result.status;

      elements.movementDialog.close();
      render();

      await notifyStockChange(product, type, amount, newBalance);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível registrar a movimentação.';
      elements.movementFeedback.textContent = message;

      if (/configure seu PIN/i.test(message)) {
        elements.pinDialog.showModal();
      }
    } finally {
      elements.movementSubmit.disabled = false;
    }
  }

  async function notifyStockChange(product, type, amount, balance) {
    const isEntry = type === 'entrada';
    const minimum = Number(product.minimo) || 0;
    const tone = balance <= minimum ? 'stock-alert' : !isEntry ? 'stock-warning' : '';

    const logTitle = isEntry ? 'Entrada de estoque' : 'Saída de estoque';
    const sign = isEntry ? '+' : '−';
    const logMessage = `${product.nome}: ${sign}${formatUnits(amount)}. Saldo: ${balance}.`;

    await recordStockNotification(logTitle, logMessage, tone);

    const toastPrefix = isEntry ? 'Entrada registrada' : 'Saída registrada';
    notify(`${toastPrefix}: ${formatUnits(amount)} de ${product.nome}. Saldo: ${balance}.`, tone);
  }

  // ==========================================================================
  // 5. Configuração do PIN de Estoque
  // ==========================================================================
  function openPinModal() {
    elements.pinForm.reset();
    elements.pinFeedback.textContent = '';
    elements.pinDialog.showModal();
  }

  async function handlePinFormSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const currentPin = String(formData.get('pin_atual') || '');
    const newPin = String(formData.get('novo_pin') || '');
    const confirmation = String(formData.get('confirmar_pin') || '');

    if (!isValidPin(newPin)) {
      elements.pinFeedback.textContent = 'O PIN precisa ter 4 dígitos.';
      return;
    }
    if (newPin !== confirmation) {
      elements.pinFeedback.textContent = 'Os PINs não coincidem.';
      return;
    }

    elements.pinSubmit.disabled = true;
    elements.pinFeedback.textContent = '';

    try {
      await apiRequest({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'configure_stock_pin',
          currentPin: currentPin || null,
          newPin,
        }),
      });

      elements.pinDialog.close();
      notify('PIN de movimentação salvo para esta conta.');
    } catch (error) {
      elements.pinFeedback.textContent =
        error instanceof Error ? error.message : 'Não foi possível salvar o PIN.';
    } finally {
      elements.pinSubmit.disabled = false;
    }
  }

  // ==========================================================================
  // 6. Inicialização dos Eventos
  // ==========================================================================
  function init() {
    setupQuantityFieldProtection();

    // Captura antes dos listeners padrão para bloquear exclusão com saldo > 0
    elements.content.addEventListener('click', preventDeleteWithPositiveStock, true);

    // Delegação de clique para abrir o modal de entrada/saída
    elements.content.addEventListener('click', (event) => {
      const button = event.target.closest('[data-stock-movement]');
      if (button) {
        openStockMovementModal(Number(button.dataset.product), button.dataset.stockMovement);
      }
    });

    // Eventos do modal de movimentação
    bindDialogDismiss(elements.movementDialog, {
      closeBtn: elements.movementClose,
      cancelBtn: elements.movementCancel,
      onClose: () => {
        elements.movementPin.value = '';
        state.activeMovement = null;
      },
    });
    elements.movementForm.addEventListener('submit', handleStockMovementSubmit);

    // Eventos do modal de PIN
    elements.pinOpen.addEventListener('click', openPinModal);
    bindDialogDismiss(elements.pinDialog, {
      closeBtn: elements.pinClose,
      cancelBtn: elements.pinCancel,
      onClose: () => elements.pinForm.reset(),
    });
    elements.pinForm.addEventListener('submit', handlePinFormSubmit);
  }

  init();
})();