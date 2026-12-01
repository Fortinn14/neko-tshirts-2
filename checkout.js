"use strict";

const draftKey = "neko-checkout-v1";
const deliveries = {
  standard: { name: "Padrão", fee: 1490 },
  express: { name: "Expressa", fee: 2490 }
};
const coupons = { PRIMEIRACOMPRA: 10, NEKORETRO: 5 };
const sampleAddress = {
  cep: "00000-000", uf: "SP", street: "Rua dos Desenhos", number: "42",
  extra: "", district: "Vila Retrô", city: "Cidade Exemplo"
};
const bag = readBag();
let draft = readDraft();
let coupon = Object.hasOwn(coupons, draft.coupon) ? draft.coupon : "";

function readDraft() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey) || "{}") || {};
    return Object.hasOwn(deliveries, saved.delivery) ? saved : { delivery: "standard" };
  } catch {
    return { delivery: "standard" };
  }
}

function saveDraft() {
  try {
    sessionStorage.setItem(draftKey, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

function usedFirstOrder() {
  return Boolean(demoAccounts.current()?.orders.length);
}

function feedback(id, message, error = false) {
  const element = byId(id);
  element.textContent = message;
  element.toggleAttribute("data-error", error);
}

function updateSummary() {
  const subtotal = bag.reduce((sum, entry) => sum + findProduct(entry.id).price * entry.quantity, 0);
  const shipping = deliveries[draft.delivery].fee;
  const discount = Math.round(subtotal * (coupons[coupon] || 0) / 100);
  byId("summary-subtotal").textContent = money(subtotal);
  byId("summary-shipping").textContent = money(shipping);
  byId("discount-row").hidden = !discount;
  byId("summary-discount").textContent = "− " + money(discount);
  byId("summary-total").textContent = money(subtotal + shipping - discount);
}

function showResult(title, message) {
  byId("checkout-layout").hidden = true;
  const result = byId("checkout-result");
  const heading = document.createElement("h1");
  heading.textContent = title;
  const description = document.createElement("p");
  description.textContent = message;
  const link = document.createElement("a");
  link.className = "return-link";
  link.href = "index.html#catalogo";
  link.textContent = "Voltar à loja";
  result.replaceChildren(heading, description, link);
  result.hidden = false;
  result.focus();
}

function initAddress() {
  const form = byId("address-form");
  const fill = (address) => {
    for (const key of Object.keys(sampleAddress)) form.elements[key].value = address[key] || "";
  };
  const address = draft.address || demoAccounts.current()?.address;
  if (address) fill(address);
  form.elements.delivery.value = draft.delivery;

  byId("fill-example").addEventListener("click", () => {
    fill(sampleAddress);
    feedback("address-feedback", "Endereço de exemplo preenchido.");
  });

  form.addEventListener("change", () => {
    draft.delivery = form.elements.delivery.value;
    updateSummary();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const address = Object.fromEntries(Object.keys(sampleAddress).map((key) => [key, String(data.get(key)).trim()]));
    if (Object.keys(sampleAddress).some((key) => key !== "extra" && !address[key])) {
      feedback("address-feedback", "Preencha todos os campos obrigatórios do endereço.", true);
      return;
    }
    address.uf = address.uf.toUpperCase();
    draft.address = address;
    draft.delivery = form.elements.delivery.value;
    if (saveDraft()) window.location.assign("pagamento.html");
    else feedback("address-feedback", "O navegador bloqueou o armazenamento desta etapa. Habilite-o para continuar.", true);
  });
}

function initPayment() {
  const address = draft.address;
  const line = [address.street, address.number, address.extra].filter(Boolean).join(", ");
  byId("destination").textContent = line + " · " + address.district + " · " + address.city + "/" + address.uf
    + " · CEP " + address.cep + " · " + deliveries[draft.delivery].name;
  const payment = byId("payment-form");
  const method = payment.elements.payment;
  const card = byId("card-fields");
  const sample = { holder: "NEKO TESTE", number: "0000 0000 0000 0000", expiry: "12/99", cvv: "000" };
  const fields = Object.entries(sample).map(([key, value]) => [byId("card-" + key), value]);
  const savedMethod = draft.payment === "Cartão" ? "Cartão de crédito" : draft.payment;
  if (["Pix", "Cartão de crédito", "Cartão de débito"].includes(savedMethod)) method.value = savedMethod;

  function toggleCard() {
    const isCard = method.value !== "Pix";
    card.hidden = !isCard;
    card.disabled = !isCard;
    if (!isCard) fields.forEach(([input]) => { input.value = ""; });
    feedback("payment-feedback", "");
  }

  byId("fill-card").addEventListener("click", () => {
    fields.forEach(([input, value]) => { input.value = value; });
    feedback("payment-feedback", "Cartão de teste preenchido.");
  });
  toggleCard();

  function displayCoupon() {
    byId("clear-coupon").hidden = !coupon;
    byId("coupon").value = coupon;
    feedback("coupon-feedback", coupon ? coupon + " aplicado." : "");
    updateSummary();
  }

  function changeCoupon(code) {
    coupon = code;
    draft.coupon = code;
    saveDraft();
    displayCoupon();
  }

  byId("coupon-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const code = byId("coupon").value.trim().toUpperCase();
    if (!Object.hasOwn(coupons, code)) {
      feedback("coupon-feedback", "Cupom inválido. Confira o código.", true);
    } else if (code === "PRIMEIRACOMPRA" && !demoAccounts.current()) {
      feedback("coupon-feedback", "Entre em uma conta fictícia para usar o cupom de primeira compra.", true);
    } else if (code === "PRIMEIRACOMPRA" && usedFirstOrder()) {
      feedback("coupon-feedback", "Este cupom vale para o primeiro pedido de teste nesta conta.", true);
    } else {
      changeCoupon(code);
    }
  });
  byId("clear-coupon").addEventListener("click", () => {
    changeCoupon("");
    byId("coupon").focus();
  });
  payment.addEventListener("change", (event) => {
    if (event.target.name !== "payment") return;
    toggleCard();
    draft.payment = method.value;
    saveDraft();
  });
  payment.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!readBag().length) {
      showResult("Sua sacola está vazia", "Adicione uma camiseta à sacola para simular um pedido.");
      return;
    }
    if (coupon === "PRIMEIRACOMPRA" && (!demoAccounts.current() || usedFirstOrder())) {
      changeCoupon("");
      feedback("coupon-feedback", "O desconto de primeira compra não está mais disponível. Confira o total atualizado.", true);
      return;
    }
    if (!card.disabled) {
      const invalid = fields.find(([input, value]) =>
        input.value.trim().toUpperCase().replace(/\s+/g, "") !== value.replace(/\s+/g, ""));
      if (invalid) {
        const [input] = invalid;
        input.value = "";
        input.focus();
        feedback("payment-feedback", "Use somente os valores do cartão de teste indicados nos campos.", true);
        return;
      }
      fields.forEach(([input]) => { input.value = ""; });
    }
    const total = byId("summary-total").textContent;
    const order = "NEKO-" + Date.now().toString(36).slice(-6).toUpperCase();
    try {
      const account = demoAccounts.current();
      if (account) {
        account.orders.push({ number: order, total, coupon });
        demoAccounts.save(account);
      }
      localStorage.removeItem(storageKey);
      sessionStorage.removeItem(draftKey);
    } catch {
      feedback("payment-feedback", "O navegador bloqueou a finalização. Revise as permissões de armazenamento.", true);
      return;
    }
    showResult("Pedido de teste confirmado", order + " · " + method.value + " · " + total + ". Nenhuma cobrança ou entrega foi realizada.");
  });

  if (coupon === "PRIMEIRACOMPRA" && (!demoAccounts.current() || usedFirstOrder())) changeCoupon("");
  else displayCoupon();
}

function initCheckout() {
  if (!bag.length) {
    showResult("Sua sacola está vazia", "Adicione uma camiseta à sacola para simular um pedido.");
    return;
  }
  const step = document.body.dataset.step;
  if (step === "payment" && !draft.address) {
    window.location.replace("endereco.html");
    return;
  }
  byId("summary-items").innerHTML = bag.map((entry) => {
    const product = findProduct(entry.id);
    return `<li><img src="${image(product)}" alt=""><div><strong>${product.name}</strong><small>${entry.quantity} × ${entry.size} · ${money(product.price)} por peça</small></div></li>`;
  }).join("");
  updateSummary();
  if (step === "address") initAddress();
  else initPayment();
}

initCheckout();
