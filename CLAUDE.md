# Projekt: test automation pro PrestaShop (https://prestashop.tesena.com/)

Testovací repozitář pro E2E a API testy testovací instance e-shopu PrestaShop.
Zdroj pravdy je @docs/test-automation-strategy.md. Než začneš s úkolem, přečti si příslušnou část.
Drž se rozhodnutí z dokumentu, nepoužívej obecný template projektu. Pokud si dokument odporuje
nebo něco chybí, zeptej se, nedomýšlej.

## Stack
- Cypress + TypeScript, prohlížeč Chrome
- Výběr sad tagy přes `@cypress/grep`: `@smoke`, `@regression`, `@e2e`, `@quarantine`
  (každý smoke test je zároveň `@regression`; testy s `@quarantine` se z ostatních sad vylučují)
- Report: Allure Report 3 (npm balíček `allure` + integrace Allure pro Cypress), konfigurace `allurerc.mjs`
- CI/CD: GitHub Actions (`pr-checks.yml`, `smoke.yml`, `nightly.yml`, `release.yml`)
- Lint: ESLint (`eslint-plugin-cypress`, `eslint-plugin-mocha`), kontrola typů `tsc --noEmit`
- NEPOUŽÍVÁ SE: Cypress Cloud (`--record`, `projectId`, record key), `mochawesome`, JIRA,
  složka `config/`, proměnná `ENV`

## Příkazy
Skripty vzniknou ve Fázi 1. Používej tyto názvy:
- `npm run lint`, `npm run typecheck`
- `npm run test:smoke` (`@smoke`), `npm run test:pr` (`@smoke` bez `@e2e`, v PR checks), `npm run test:regression` (`@regression`, bez `@quarantine`),
  `npm run test:quarantine` (`@quarantine`)
- `npm run report` (`allure generate allure-results -o allure-report`), `npm run report:open`

## Struktura projektu
```
cypress/
  e2e/api, e2e/ui     spec soubory *.cy.ts (kroky, asserty, tagy)
  pages/              page objekty a komponenty (lokátory + akce, žádné asserty)
  steps/              opakované kroky bez ověřování; zavést až při opakování v ≥3 testech
  fixtures/           TypeScript funkce pro přípravu výchozího stavu (ne Cypress JSON fixtures)
  data/               datasety v JSON
  clients/            API klienti (endpointy, autentizace, formát dat)
  utils/              obecné pomocné funkce
  support/e2e.ts      registrace pluginů (@cypress/grep, Allure) a globální nastavení
cypress.config.ts     baseUrl, expose.apiUrl, expose.language ('en'), viewport 1280x800, timeouty, retries,
                      specPattern 'cypress/e2e/**/*.cy.ts', supportFile 'cypress/support/e2e.ts'
allurerc.mjs          output './allure-report', historyPath './.allure/history.jsonl'
.github/workflows/    pr-checks.yml, smoke.yml, nightly.yml, release.yml
package.json, package-lock.json, tsconfig.json, eslint.config.mjs, .env.example, .gitignore, README.md
```
Generované a necommitované: `node_modules/`, `allure-results/`, `allure-report/`, `.allure/`,
`run-summary.json`, `flaky-stats.json`, `cypress/screenshots/`, `cypress/videos/`, `.env`.

## Pravidla testů (podrobně v dokumentu)
- Test ověřuje jedno chování. Dlouhý průchod je povolen jen jako `@e2e` (+ `@regression`).
- Asserty jsou jen v testech (ne v page objektech, fixtures, steps ani utils).
  Každý test má assert na konkrétní hodnotu; samotná viditelnost prvku nebo status 200 nestačí.
- Page objekty používají Fluent API: akční metoda vrací `this`, když uživatel zůstává na stejné stránce,
  a `new JinýPageObject()`, když akce vede na jinou stránku. Čtecí metody vracejí hodnotu nebo prvek.
- Selektory jsou v konstruktoru jako `private readonly` řetězce (`this.emailInput = '#login-form #field-email'`),
  metody volají `cy.get(this.emailInput)`. Žádné `cy.get` v konstruktoru, žádný uložený výsledek `cy.get`,
  žádný wrapper typu `customElement`. Komponenty (`header`, `customerForm`) se vytvářejí v konstruktoru.
  `cy.intercept` s aliasem do konstruktoru jen u stránek, které volají API. Vzor: `cypress/pages/login.page.ts`.
- Metody page objektů a funkce fixtures nemají ručně psaný návratový typ (TypeScript ho odvodí);
  typy parametrů jsou povinné (`strict`).
- Test nepíše selektory přímo. Testy jsou nezávislé a musí projít samostatně i paralelně.
- Hodnoty počítané serverem (cena, sleva, kurz, sklad) čti z API; pevné hodnoty jen z ručně ověřených dat v `data/`.
- Pojmenování: `XxxPage`, `XxxComponent`; soubory malými písmeny s pomlčkou (`product-detail.page.ts`),
  specy `*.cy.ts`; fixtures končí `Fixture`.

## Selektory
Priorita: 1) `data-testid`, 2) stabilní `id`, `name`, `data-*`, 3) role prvku s názvem (jazyk nastavuje
`configuredEnvironmentFixture`), 4) dočasně CSS selektor ze sémantické třídy v kontextu kontejneru s `id`
(jen v page objektu, zapsat do seznamu v README).
Zakázáno: XPath, výběr podle pořadí, generované CSS třídy, texty v jazyce aplikace, jazykově závislé URL.
Selektory nehádej, ověř je proti skutečné stránce.

## Zakázáno v kódu testů (vynucuje ESLint)
`cy.wait(<číslo>)`, `{ force: true }`, async/await v testech, `.only`, `.skip`.
Nestabilní test se označí `@quarantine`, neodstraňuje se ani nepřeskakuje.

## Omezení prostředí
- Jediné prostředí: sdílená testovací instance. Nespouštěj zbytečně celé sady dokola.
- Webservice API má klíč jen pro čtení (GET). Data přes API nelze vytvářet, měnit ani mazat.
- V pokladně není platební metoda. Nákupní cestu automatizuj jen do kroku platby, jako host
  (`checkoutReadyFixture`) s unikátním e-mailem. Nesmí se ověřovat hláška o chybějící platbě jako očekávané chování.
- Úklid dat není možný. Test, který data mění, používá vlastní unikátní data (e-mail s časovou značkou).
  Vyhrazený zákaznický účet žádný test nemění, smí ho číst víc testů současně.
- Testy nesmí záviset na jazyce ani textech UI.

## Credentials a bezpečnost
- Lokálně jsou hodnoty v `.env` (v `.gitignore`), načítají se v `cypress.config.ts` přes `dotenv`.
  V CI jsou v GitHub Secrets a ve workflow se předávají jako proměnné s prefixem `CYPRESS_`.
  V repozitáři je jen `.env.example` bez hodnot.
- Proměnné: `CYPRESS_API_KEY`, `CYPRESS_CUSTOMER_EMAIL`, `CYPRESS_CUSTOMER_PASSWORD`; v CI navíc `TEAMS_WEBHOOK_URL`.
  V Cypressu 16 jsou jen v `env` (bez prefixu: `API_KEY`, `CUSTOMER_EMAIL`, `CUSTOMER_PASSWORD`) a čtou se
  přes `cy.env([...], { log: false })`. Synchronní `Cypress.env()` v Cypressu 16 neexistuje.
- Veřejné hodnoty (`apiUrl`, `language`, tagy pro grep) jsou v `expose`, čtou se přes `Cypress.expose(...)`,
  v CLI `--expose`. Citlivé hodnoty do `expose` nikdy nedávej.
- Nikdy nečti, nevypisuj ani necommituj hodnoty z `.env`. Ve workflow používej jen `${{ secrets.NAZEV }}`.
- Hesla a klíče nepatří do artefaktů; příkazy s citlivými hodnotami používají `{ log: false }`.
  Ověř, že se tyto hodnoty neobjevují v krocích Allure reportu.

## Reporting a artefakty
- Allure integrace ukládá výsledky do `allure-results/`; report se generuje krokem `allure generate` (`if: always()`).
- Hook `after:spec` v `cypress.config.ts`: označí testy, které prošly s více než jedním pokusem, jako flaky,
  vypíše je do job summary, zapíše `run-summary.json` a maže videa specu bez selhání.
- Krok `Compute flaky rate` v `nightly.yml` (`cypress/utils/flaky-stats.ts`) počítá z `run-summary.json` posledních
  20 nočních běhů podíl flaky (limit pod 2 %) a kandidáty do karantény (flaky ≥2× za 10 běhů); job summary
  a `flaky-stats.json`, při překročení jen varování.
- Artefakty: `allure-report` a `run-summary.json` vždy, screenshoty a videa jen při selhání, `retention-days: 30`.
- Historie Allure (`.allure/history.jsonl`) se přes `actions/cache` obnovuje a ukládá jen v `nightly.yml`.
- Oznámení do Teams při selhání posílá krok ve workflow smoke, nočního běhu a release ověření přes
  `TEAMS_WEBHOOK_URL`; pokud secret chybí, krok se přeskočí.

## Jak pracovat
- Pracuj po fázích. Jedna fáze = jedna větev. Nejdřív navrhni plán a čekej na schválení.
- Nic nepřidávej mimo zadání (nové závislosti, sady, funkce) bez zeptání.
- Po dokončení úkolu spusť `npm run lint`, `npm run typecheck` a relevantní testy a napiš, co prošlo a co ne.
- Pokud si nejsi jistý, zeptej se. Nehádej názvy selektorů, endpointů ani hodnoty.

## Git pravidla
 - Nikde nespouštěj ‘git commit’ ani ‘git push’. Po dokončení úprav pouze shrň změny a nech commit na uživateli.

