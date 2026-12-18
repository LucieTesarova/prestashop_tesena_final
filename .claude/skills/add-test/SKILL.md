---
name: add-test
description: Add a new automated test to this PrestaShop Cypress project (spec, page object or component, fixture, data, tags) following the team's strategy and conventions. Use when the user asks to add, write or extend a UI or API test, scenario, page object or fixture.
---

# Přidání nového testu

Postup pro nový test v tomto repozitáři. Zdroj pravdy je `docs/test-automation-strategy.md` a `CLAUDE.md`;
tento skill z nich dělá pořadí kroků a přidává poučení z předchozích fází. Když si skill a dokument odporují,
platí dokument a zeptej se.

Zadání: `$ARGUMENTS` (pokud chybí, zeptej se, jaké chování má test ověřit).

## Základní pravidla spolupráce
- Nejdřív plán, kód až po schválení. Nejasnosti řeš otázkou, nedomýšlej (selektory, endpointy, hodnoty).
- Před každým příkazem a před novým typem souboru jednou dvěma větami řekni, co dělá a proč.
- Pracuj na aktuální větvi (`git branch --show-current`, jen zmínit). Větve nezakládej, necommituj, nepushuj.
- Nečti ani nevypisuj `.env`. Mimo repozitář pracuj jen ve scratchpadu (dočasné sondy).
- Strategii ani CLAUDE.md neměň bez souhlasu; rozdíl zapiš jako odchylku do README.

## 1. Zadání a plán
1. Urči rizikovou oblast (1–5, strategie Část 3), úroveň (UI v `e2e/ui`, API v `e2e/api`), sadu a jedno chování,
   které test ověřuje. Dlouhý průchod jen jako `@e2e`.
2. Přečti příslušnou část strategie (rizikové oblasti, framework Část 2, pravidla test designu Část 5).
3. Navrhni plán: soubory, metody page objektů, fixture, data, tagy, asserty, jak se ověří selektory a data.
   Počkej na schválení.

## 2. Znovupoužití
Než něco přidáš, projdi `cypress/pages/`, `fixtures/`, `clients/`, `utils/`, `data/` a v README sekce
*Deviations from the strategy → Page objects, components and fixtures* a *Scenarios not automated yet*.
Nová metoda nebo fixture jen tam, kde žádná neexistuje. Rozšíření existující metody uveď v plánu.

## 3. Selektory: ověřit proti živé stránce
Selektor nikdy nehádej. Způsoby, které se v projektu osvědčily:
- `curl` GET stránky v angličtině (`https://prestashop.tesena.com/en/...` nebo `index.php?controller=…&id_lang=…`)
  a hledání v HTML,
- dočasná sonda (spec ve scratchpadu, ne v repu), spuštěná jen ona:
  `npx cypress run --browser chrome --spec <cesta ve scratchpadu> --config specPattern=<cesta ve scratchpadu>`;
  po použití smazat,
- HTML, které uživatelka pošle z DevTools.

Pokud by průzkum vytvořil data na sdílené instanci (košík hosta, účet), nejdřív se zeptej.
Priority a zákazy jsou v CLAUDE.md (sekce Selektory). Vybírej podle `id`, `name`, `value`, `data-*`, ne podle
textu: např. země podle `countryId` (`AddressPage.selectCountry`), řádek košíku podle `data-id-product`.
Dočasný CSS selektor (priorita 4): komentář `// Temporary selector: …` v page objektu a řádek v README
*Selectors without a stable locator (for developers)*.

## 4. Page object nebo komponenta
Vzor: [login.page.ts](../../../cypress/pages/login.page.ts), pro XHR [address.page.ts](../../../cypress/pages/address.page.ts).
- Soubor `xxx.page.ts` / `xxx.component.ts`, třída `XxxPage` / `XxxComponent`.
- Selektory jako `private readonly` řetězce přiřazené v `constructor()`; komponenty (`header`, `customerForm`,
  `cartModal`) jako `readonly` pole v konstruktoru. Žádné `cy.get` v konstruktoru, žádný uložený výsledek `cy.get`,
  žádný wrapper typu `customElement`.
- `waitForPage()` čeká na prvek, který stránku jednoznačně určuje (např. `body#authentication`, krok pokladny `.-current`).
- Akce vrací `this`, nebo `new JinaPage().waitForPage()`, když vede jinam. Čtecí metody vracejí hodnotu
  (oříznutý text, číslo přes `parsePrice` / `parsePercent` z `utils/price.ts`) nebo prvek.
- Bez ručně psaných návratových typů, typy parametrů povinné. Žádné asserty.
- Citlivé hodnoty (heslo, e-mail vyhrazeného účtu) píše `type(..., { log: false })`.
- Když akce spouští XHR, které stránku překreslí: `cy.intercept(...).as('alias')` v konstruktoru a `cy.wait('@alias')`
  hned po té akci uvnitř metody. Matcher bez jazykově závislé části URL. Bez XHR intercept nepřidávej.
- Nezřejmé chování vysvětli JSDoc komentářem u metody (ne v README).

## 5. Fixture, steps, utils
- Předpoklad testu (prostředí, přihlášení, produkt v košíku, host v pokladně) patří do fixture v `cypress/fixtures/`,
  soubor `xxx.fixture.ts`, funkce `xxxFixture`. Vzory: [checkout-ready.fixture.ts](../../../cypress/fixtures/checkout-ready.fixture.ts),
  [new-customer.fixture.ts](../../../cypress/fixtures/new-customer.fixture.ts) (data pro test vrací přes `cy.wrap(data, { log: false })`).
- Fixture bez ručně psaného návratového typu a bez assertů. Používej existující: `configuredEnvironmentFixture`
  (jazyk, měna), `newCustomerFixture`, `productInCartFixture`, `checkoutReadyFixture`.
- `cypress/steps/` zaváděj až při opakování stejných kroků ve ≥3 testech.
- Pomocná funkce použitá ve 2 a více specech patří do `cypress/utils/`, ne jako kopie v každém specu.

## 6. Data
- Datasety jako JSON v `cypress/data/` (import přes `resolveJsonModule`), ne Cypress fixtures (`cy.fixture`).
- Hodnoty počítané serverem (cena, příplatek kombinace, kurz, přesnost měny, sklad) čte test z API přes `cypress/clients/`
  (`webserviceGet` loguje bez klíče). API se nepoužívá k přípravě dat (klíč jen pro čtení).
- Ručně ověřené hodnoty (sleva, DPH, cena dopravy, id atributů, vyhledávací dotazy): navrhni je, napiš, co jsi viděla
  při průzkumu, a dej **postup ručního ověření** (stránka v UI, zdroj stránky, API v prohlížeči). Ověřuje je uživatelka,
  ne ty. Do jejího potvrzení je ber jako neověřené.
- Očekávanou cenu počítej `calculateExpectedPrice()` s rozepsanými poli (bez `...spread`), vzor
  [cart.cy.ts](../../../cypress/e2e/ui/cart.cy.ts).

## 7. Spec a tagy
- Soubor `xxx.cy.ts` v `cypress/e2e/ui/` nebo `cypress/e2e/api/`. Název testu anglicky podle chování
  (např. `Registered customer with a wrong password stays signed out`); ID test case `[TC-…]` jen pokud existuje.
- Tagy doslova v `{ tags: … }`, protože `@cypress/grep` (`grepFilterSpecs`) je čte ze zdrojového kódu:
  - běžný test: `{ tags: '@regression' }`
  - smoke: `{ tags: ['@smoke', '@regression'] }` (smoke jen po dohodě, sada má být do 15 min)
  - dlouhý průchod: `{ tags: ['@regression', '@e2e'] }`; `@e2e` se v PR checks nespouští (`npm run test:pr`),
    i když je zároveň `@smoke`
  - `@quarantine` nikdy u nového testu. Karanténa jen podle kritéria (flaky ≥2× za 10 běhů) a po rozhodnutí uživatelky;
    vzor `QUARANTINED_SCENARIOS` v [checkout.cy.ts](../../../cypress/e2e/ui/checkout.cy.ts), k tomu issue se štítkem `flaky`
    a záznam v README.
- Test volá page objekty fluent řetězem a přeruší ho jen kvůli assertu. Selektory ani `cy.get` ve specu nejsou.
- Každý test má assert na konkrétní hodnotu (cena, množství, id produktu, hodnota pole). Viditelnost, existence
  stránky, status 200 ani text v jazyce UI nestačí. API testy ověřují status, schéma i konkrétní hodnoty a neopakují UI scénář.
- Test, který mění data, si je vytváří s unikátními hodnotami (`buildUniqueCustomer()`); vyhrazený účet se jen čte.
  Pokladna jen do kroku platby, jako host; hláška o chybějící platbě se neověřuje.
- Zakázáno (hlídá ESLint): `cy.wait(<číslo>)`, `{ force: true }`, async/await, `.only`, `.skip`.

## 8. Kontrola
1. `npm run lint` a `npm run typecheck`.
2. Jen nový spec: `npx cypress run --browser chrome --spec cypress/e2e/ui/xxx.cy.ts` (instance je sdílená,
   celé sady zbytečně nespouštěj). U nového `@smoke` testu jednou `npm run test:smoke`.
3. Test s přihlašovacími údaji nebo API: ověř, že v `allure-results/` nejsou citlivé údaje (hledej názvy a strukturu,
   např. `Authorization`, `Basic`, kroky `type` u hesla; hodnoty z `.env` nečti).
4. Selhání vyhodnoť podle [pitfalls.md](pitfalls.md), než začneš měnit test.

## 9. README
Doplň jen dotčené sekce, stručně a bez vysvětlení, které už je v komentáři v kódu:
*Risk area coverage*, *Selectors without a stable locator (for developers)*, *Test data*,
*Deviations from the strategy* (tabulka metod a fixtures, odchylky), *Scenarios not automated yet*.

## 10. Závěr
Napiš:
- co prošlo a co ne (lint, typecheck, spec, případně smoke) a u selhání výstup,
- která data musí uživatelka ručně ověřit a jak,
- změněné a nové soubory,
- návrh krátké anglické zprávy commitu v rozkazovacím způsobu (např. `Add negative login scenarios`).

Commit, push a PR nech na uživatelce.
