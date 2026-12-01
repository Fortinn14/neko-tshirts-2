"use strict";

const catalog = [
  ["astro", "Gato em Órbita", "Retrô", "Oversized", "Preto", 11990, ["P", "M", "G", "GG"], "Um gato astronauta perdido entre planetas, com a energia das aventuras espaciais de sábado de manhã."],
  ["tv", "Canal 07", "Retrô", "Clássica", "Off-white", 8990, ["P", "M", "G"], "A TV de tubo e a estrela da estampa lembram as vinhetas coloridas entre um desenho e outro."],
  ["fantasma", "Fantasma da Meia-Noite", "Retrô", "Oversized", "Preto", 11990, ["M", "G", "GG"], "Um fantasma laranja de traço elástico, inspirado no movimento das animações antigas."],
  ["skate", "Gato de Rua", "Retrô", "Clássica", "Verde-musgo", 9490, ["P", "M", "GG"], "Um gato skatista que parece ter saído de um episódio sobre a turma do bairro."],
  ["marfim", "Essencial Marfim", "Streetwear", "Oversized", "Marfim", 8490, ["P", "G", "GG"], "Camiseta lisa de ombros caídos, gola canelada e caimento amplo."],
  ["grafite", "Essencial Grafite", "Streetwear", "Oversized", "Grafite", 8490, ["P", "M", "G", "GG"], "Camiseta lisa em grafite com silhueta ampla para composições em camadas."]
].map(([id, name, line, fit, color, price, sizes, description]) => ({ id, name, line, fit, color, price, sizes, description }));

const byId = (id) => document.getElementById(id);
const money = (cents) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
const image = (product) => 'assets/' + product.id + '.webp';
const findProduct = (id) => catalog.find((product) => product.id === id);
const storageKey = "neko-bag-v1";

function readBag() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(stored)) {
      return stored.filter((entry) => entry && findProduct(entry.id)?.sizes.includes(entry.size)
        && Number.isInteger(entry.quantity) && entry.quantity > 0 && entry.quantity <= 10);
    }
  } catch {
    // A loja pode abrir mesmo quando o armazenamento está indisponível.
  }
  return [];
}
