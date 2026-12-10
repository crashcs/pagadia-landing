// Runs in <head>, before paint: a browser that has signed in to the dashboard before
// (the dashboard leaves the "pg_account" marker cookie) gets "Iniciar sesión" in the nav
// instead of "Pedir piloto". The cookie carries no identity, only the fact.
(() => {
  'use strict';
  if (/(?:^|;\s*)pg_account=1(?:;|$)/.test(document.cookie)) {
    document.documentElement.classList.add('has-account');
  }
})();
