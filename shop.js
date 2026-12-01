"use strict";

const productDialog = byId("product-dialog");
const bagDialog = byId("bag-dialog");
const normalize = (value) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const closeButton = '<button class="close" type="button" data-close aria-label="Fechar janela"><span aria-hidden="true">×</span></button>';
let line = "Todas";
const bag = readBag();

function renderCatalog() {
  const query = normalize(byId("search").value.trim());
  const size = byId("size").value;
  const fit = byId("fit").value;
  const sort = byId("sort").value;
  const matches = catalog.filter((p) => (line === "Todas" || p.line === line)
    && (!size || p.sizes.includes(size)) && (!fit || p.fit === fit)
    && normalize([p.name, p.color, p.line].join(" ")).includes(query));
  if (sort) matches.sort((a, b) => (a.price - b.price) * (sort === "asc" ? 1 : -1));
  byId("result-count").textContent = matches.length + (matches.length === 1 ? " peça" : " peças");
  byId("products").innerHTML = matches.map((p) => `
    <article class="card"><button type="button" data-product="${p.id}" aria-label="Ver camiseta ${p.name}">
      <div class="product-image"><img src="${image(p)}" alt="Camiseta ${p.color.toLowerCase()} ${p.name}" loading="lazy"><span class="tag">${p.line === "Retrô" ? "Sessão Retrô" : p.line}</span></div>
      <h3>${p.name}</h3><p>${p.fit} · ${p.color}</p><p class="price">${money(p.price)}</p>
    </button></article>`).join("") || '<div class="empty"><p>Nenhuma peça com esses filtros.</p><button type="button" class="secondary" data-reset>Limpar filtros</button></div>';
}

function setLine(next) {
  line = next;
  document.querySelectorAll(".tabs button").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.line === line)));
  renderCatalog();
}

const fitGuides = {
  astro: { base: [57, 72, 23], tip: "Antes de decolar, pega sua camiseta favorita e compara as medidas!" },
  tv: { base: [48, 67, 19], tip: "Dá um pause aqui e compara as medidas com a sua camiseta favorita." },
  fantasma: { base: [56, 71, 24], tip: "Pra evitar susto no caimento, mede uma camiseta sua e confere a tabela." },
  skate: { base: [49, 68, 20], tip: "Quer acertar de primeira? Estende uma camiseta sua e compara com a tabela." },
  marfim: { base: [58, 73, 23], tip: "Curte o caimento mais solto? Compara a largura com uma peça que veste do jeito que você gosta." },
  grafite: { base: [56, 72, 22], tip: "Cada marca veste de um jeito. Confere a tabela antes de mandar pra sacola!" }
};

function openProduct(product) {
  const { base, tip } = fitGuides[product.id];
  const sizes = ["P", "M", "G", "GG"];
  const measures = sizes.map((size, index) => `<tr><th scope="row">${size}</th><td>${base[0] + index * 3}</td><td>${base[1] + index * 2}</td><td>${base[2] + index}</td></tr>`).join("");
  productDialog.innerHTML = closeButton + `<div class="detail">
    <img src="${image(product)}" alt="Camiseta ${product.name}, vista frontal">
    <div><p class="eyebrow">${product.fit} · ${product.color}</p>
    <h2 id="product-title">${product.name}</h2>
    <p>${product.description}</p><p>Malha 100% algodão.</p><strong>${money(product.price)}</strong>
    <p class="size-tip">${tip}</p><details class="measure" open><summary>Guia de medidas desta camiseta</summary><p>Meça uma camiseta sua sobre uma superfície plana. Largura de axila a axila, comprimento do ombro à barra e manga da costura do ombro até a ponta.</p><table><caption>Medidas da peça em centímetros (cm)</caption><thead><tr><th scope="col">Tamanho</th><th scope="col">Largura</th><th scope="col">Comprimento</th><th scope="col">Manga</th></tr></thead><tbody>${measures}</tbody></table></details>
    <form id="add-product"><fieldset><legend>Selecione o tamanho</legend>
    ${sizes.map((size) => {
      const available = product.sizes.includes(size);
      return `<label class="size-choice"><input type="radio" name="size" value="${size}" ${available ? "required" : "disabled"}> ${size}${available ? "" : " · esgotado"}</label>`;
    }).join(" ")}
    </fieldset>

    <button class="cta" type="submit">Adicionar à sacola</button></form></div></div>`;
  byId("add-product").addEventListener("submit", (event) => {
    event.preventDefault();
    const size = new FormData(event.currentTarget).get("size");
    if (!product.sizes.includes(size)) return;
    const existing = bag.find((entry) => entry.id === product.id && entry.size === size);
    if (!existing) bag.push({ id: product.id, size, quantity: 1 });
    else existing.quantity = Math.min(10, existing.quantity + 1);
    saveBag();
    productDialog.close();
    openBag();
  });
  productDialog.showModal();
}

function saveBag() {
  try { localStorage.setItem(storageKey, JSON.stringify(bag)); } catch { /* Modo sem armazenamento. */ }
  byId("bag-count").textContent = bag.reduce((total, entry) => total + entry.quantity, 0);
}

const subtotal = () => bag.reduce((total, entry) => total + entry.quantity * findProduct(entry.id).price, 0);
const title = (text) => closeButton + '<h2 id="bag-title" tabindex="-1">' + text + '</h2>';
function openBag() {
  renderBag();
  if (!bagDialog.open) bagDialog.showModal();
  byId("bag-title").focus();
}

function renderBag() {
  bagDialog.innerHTML = title("Sua sacola") + (bag.length ? bag.map((entry, index) => {
    const p = findProduct(entry.id);
    return `<div class="bag-row"><div><strong>${p.name}</strong><small>Tamanho ${entry.size} · ${money(p.price)} cada</small></div>
    <div class="quantity"><button class="secondary" type="button" data-change="-1" data-index="${index}" aria-label="Diminuir quantidade de ${p.name}, tamanho ${entry.size}" ${entry.quantity === 1 ? "disabled" : ""}>−</button>
    <span>${entry.quantity}</span><button class="secondary" type="button" data-change="1" data-index="${index}" aria-label="Aumentar quantidade de ${p.name}, tamanho ${entry.size}" ${entry.quantity === 10 ? "disabled" : ""}>+</button></div>
    <div>${money(p.price * entry.quantity)} <button class="secondary" type="button" data-change="0" data-index="${index}" aria-label="Remover ${p.name}, tamanho ${entry.size}">Remover</button></div></div>`;
  }).join("") + `<p class="subtotal">Subtotal · ${money(subtotal())}</p><a class="cta" href="endereco.html">Ir para checkout</a>`
    : '<p>Sua sacola está vazia.</p><button class="return-link" type="button" data-close>Voltar ao catálogo</button>');
}

document.addEventListener("click", (event) => {
  const control = event.target.closest("a, button");
  if (!control) return;
  if (control.dataset.line) setLine(control.dataset.line);
  if (control.hasAttribute("data-reset")) {
    ["search", "size", "fit", "sort"].forEach((id) => { byId(id).value = ""; });
    setLine("Todas");
    byId("search").focus();
  }
  if (control.dataset.product) openProduct(findProduct(control.dataset.product));
  if (control.hasAttribute("data-close")) control.closest("dialog").close();
});

bagDialog.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.change) {
    const index = Number(button.dataset.index);
    const change = Number(button.dataset.change);
    if (change) bag[index].quantity += change;
    else bag.splice(index, 1);
    saveBag();
    renderBag();
    const matching = bagDialog.querySelector(`[data-change="${change}"][data-index="${index}"]:not(:disabled)`);
    (matching || byId("bag-title")).focus();
    byId("status").textContent = "Sacola atualizada.";
  }

});

byId("open-bag").addEventListener("click", openBag);
byId("search").addEventListener("input", renderCatalog);
["size", "fit", "sort"].forEach((id) => byId(id).addEventListener("change", renderCatalog));
saveBag();
renderCatalog();

if (location.hash === "#sacola") openBag();

const welcome = byId("welcome");
byId("dismiss-welcome").addEventListener("click", () => welcome.close());
byId("welcome-link").addEventListener("click", () => welcome.close());

if (!bagDialog.open) {
  try {
    const account = demoAccounts.current();
    if (account) byId("account-link").textContent = "Minha conta";
    const firstVisit = !localStorage.getItem("neko-welcome-seen");
    const showOffer = !account?.orders.length
      && !sessionStorage.getItem("neko-offer-seen");
    if (firstVisit || showOffer) {
      if (!firstVisit) byId("welcome-title").textContent = "Seu cupom Neko";
      welcome.showModal();
      localStorage.setItem("neko-welcome-seen", "yes");
      sessionStorage.setItem("neko-offer-seen", "yes");
    }
  } catch {
    // A vitrine funciona mesmo quando o armazenamento está indisponível.
  }
}
