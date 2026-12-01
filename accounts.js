"use strict";

const demoAccounts = (() => {
  const key = "neko-demo-accounts-v1";
  const activeKey = "neko-demo-session-v1";
  function read() { return JSON.parse(localStorage.getItem(key) || "[]"); }
  function find(email) { return read().find((account) => account.email === email); }
  function save(account) {
    const accounts = read().filter((item) => item.email !== account.email);
    localStorage.setItem(key, JSON.stringify([...accounts, account]));
  }
  function current() { return find(sessionStorage.getItem(activeKey)); }
  function signIn(email) { sessionStorage.setItem(activeKey, email); }
  function signOut() { sessionStorage.removeItem(activeKey); }
  async function hash(password, salt) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bytes = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: 150000, hash: "SHA-256" }, key, 256);
    return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, "0")).join("");
  }
  return { find, save, current, signIn, signOut, hash };
})();
