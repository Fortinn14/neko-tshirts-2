"use strict";

const el = (id) => document.getElementById(id);
const returnToCheckout = new URLSearchParams(location.search).get("voltar") === "pagamento";
if (returnToCheckout) {
  el("account-return").href = "pagamento.html";
  el("account-return").textContent = "Voltar ao pagamento";
}
const demoEmail = (email) => /^[^\s@]+@[^\s@]+\.example$/.test(email);
const passwordOkay = (password) => password.length >= 12 && password.length <= 128 && /[a-z]/i.test(password) && /\d/.test(password);
let recoveryEmail;

function message(text, error = false) {
  el("account-feedback").textContent = text;
  el("account-feedback").toggleAttribute("data-error", error);
}
function panel(name) {
  document.querySelectorAll(".account-panel").forEach((item) => { item.hidden = item.id !== name; });
  document.querySelectorAll("#account-tabs button").forEach((item) => item.setAttribute("aria-pressed", String(item.dataset.panel === name)));
  el("account-tabs").hidden = name === "profile";
  recoveryEmail = undefined;
  el("inbox").hidden = true;
  el("reset-form").hidden = true;
  message("");
}
function profile() {
  const account = demoAccounts.current();
  if (!account) return panel("login");
  panel("profile");
  el("greeting").textContent = "Oi, " + account.nickname + "!";
  el("profile-email").textContent = account.email;
  el("profile-address").textContent = account.address ? "Endereço salvo · " + account.address.street + ", " + account.address.number + " · " + account.address.city : "Nenhum endereço salvo.";
  el("history").replaceChildren(...(account.orders.length ? account.orders.map((order) => {
    const item = document.createElement("li");
    item.textContent = order.number + " · " + order.total + (order.coupon ? " · Cupom " + order.coupon : "");
    return item;
  }) : [Object.assign(document.createElement("li"), { textContent: "Você ainda não tem pedidos de teste." })]));
}
function enter(email) {
  demoAccounts.signIn(email);
  if (returnToCheckout) location.assign("pagamento.html");
  else profile();
}
function onForm(id, handler) {
  el(id).addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button:not([type]), button[type="submit"]');
    button.disabled = true;
    try {
      const data = Object.fromEntries(new FormData(form));
      if (data.email) data.email = data.email.trim().toLowerCase();
      await handler(data, form);
    } catch {
      message("O navegador não conseguiu concluir esta etapa. Confira se o armazenamento está habilitado.", true);
    } finally {
      button.disabled = false;
    }
  });
}
async function setPassword(account, data) {
  if (!passwordOkay(data.password) || data.password !== data.confirmation) {
    message("Use pelo menos 12 caracteres, com letra e número, e confirme a mesma senha.", true);
    return false;
  }
  account.salt = crypto.randomUUID();
  account.hash = await demoAccounts.hash(data.password, account.salt);
  demoAccounts.save(account);
  return true;
}
document.querySelectorAll("[data-panel]").forEach((button) => button.addEventListener("click", () => panel(button.dataset.panel)));
document.querySelectorAll("[data-provider]").forEach((button) => button.addEventListener("click", () => {
  const provider = button.dataset.provider;
  const email = provider.toLowerCase() + "@neko.example";
  if (!demoAccounts.find(email)) demoAccounts.save({ email, name: "Cliente " + provider, nickname: "Cliente " + provider, orders: [], provider });
  enter(email);
}));
onForm("login-form", async (data, form) => {
  const account = demoAccounts.find(data.email);
  if (!account?.hash || await demoAccounts.hash(data.password, account.salt) !== account.hash) return message("E-mail ou senha de teste incorretos.", true);
  form.reset();
  enter(account.email);
});
onForm("register-form", async (data, form) => {
  if (!demoEmail(data.email)) return message("Use um endereço fictício terminado em .example.", true);
  if (demoAccounts.find(data.email)) return message("Esse e-mail de teste já tem cadastro.", true);
  if (!data.name.trim() || !data.nickname.trim()) return message("Preencha o nome e como quer ser chamado.", true);
  const address = Object.fromEntries(["street", "number", "extra", "district", "city", "cep", "uf"].map((key) => [key, data[key].trim()]));
  const hasAddress = Object.values(address).some(Boolean);
  if (hasAddress && (!address.street || !address.number || !address.district || !address.city || !/^[0-9]{5}-?[0-9]{3}$/.test(address.cep) || !/^[a-z]{2}$/i.test(address.uf))) {
    return message("Para salvar o endereço, preencha rua, número, bairro, cidade, CEP e estado.", true);
  }
  if (await setPassword({ email: data.email, name: data.name.trim(), nickname: data.nickname.trim(), orders: [], address: hasAddress ? address : null }, data)) {
    form.reset();
    enter(data.email);
  }
});
onForm("recover-form", (data) => {
  recoveryEmail = demoAccounts.find(data.email)?.hash ? data.email : undefined;
  el("reset-form").hidden = true;
  el("inbox").hidden = !recoveryEmail;
  message(recoveryEmail ? "A mensagem de teste está pronta abaixo." : "Nenhuma conta de teste com senha foi encontrada.", !recoveryEmail);
});
el("open-reset").addEventListener("click", () => {
  el("reset-form").hidden = false;
  el("reset-form").elements.password.focus();
});
onForm("reset-form", async (data, form) => {
  const account = demoAccounts.find(recoveryEmail);
  if (account?.hash && await setPassword(account, data)) {
    form.reset();
    panel("login");
    message("Senha de teste atualizada. Entre com a nova senha.");
  }
});
el("signout").addEventListener("click", () => {
  demoAccounts.signOut();
  panel("login");
});
profile();
