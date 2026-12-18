# prestashop_tesena_final
Final project of Tesena course to prepare automation tests for PrestaShop web.

E2E (UI) and API tests for the PrestaShop test instance <https://prestashop.tesena.com/>,
written in Cypress + TypeScript. The source of truth for all decisions is
[docs/test-automation-strategy.md](docs/test-automation-strategy.md).

## Requirements
- Node.js 24 LTS (`engines`: `>=24 <27`)
- Google Chrome (tests run in Chrome)

## Installation
Access to the private repository is required.
```bash
git clone https://github.com/LucieTesarova/prestashop_tesena_final.git
cd prestashop_tesena_final
npm ci   # also downloads the Cypress binary (postinstall)
```

- After upgrading Cypress, approve its install script with `npm install-scripts approve cypress` (`allowScripts`
  in `package.json`); otherwise `npm ci` skips it and the Cypress binary is not downloaded.
- `overrides` forces a patched `glob` for the Allure CLI (vulnerable `glob ^13`). Remove it once `allure` depends
  on a patched version (monthly dependency update) and check that `npm run report` still works.

## Preparing `.env`
```bash
cp .env.example .env   # then fill in the values locally, never commit .env
```

`.env` is in `.gitignore` and is loaded by `cypress.config.ts` (`dotenv`). `.env.example` contains only the
variable names, without values. In CI the same values come from GitHub Secrets
(Settings → Secrets and variables → Actions).

| Variable | GitHub Secret | Meaning |
|---|---|---|
| `CYPRESS_API_KEY` | `API_KEY` | read-only key for the PrestaShop Webservice API |
| `CYPRESS_CUSTOMER_EMAIL` | `CUSTOMER_EMAIL` | dedicated customer account (no test modifies it) |
| `CYPRESS_CUSTOMER_PASSWORD` | `CUSTOMER_PASSWORD` | password of the dedicated customer account |
| `TEAMS_WEBHOOK_URL` (CI only) | `TEAMS_WEBHOOK_URL` | Teams webhook for failure notifications; optional |

- The dedicated customer account is created once, manually, by registration in the shop UI. No test changes it
  (not even its cart or addresses), so several tests may use it at the same time.
- New customers (`newCustomerFixture`) and checkout guests get a unique e-mail and a random password generated
  during the run (`buildUniqueCustomer()` in `cypress/utils/customer.ts`). They are not secrets and differ from
  the password of the dedicated account.
- The API key is read-only: data cannot be created, changed or deleted through the API, so tests never clean up.

## Running the suites
| Script | What it does |
|---|---|
| `npm run lint` | ESLint (TypeScript, Cypress and Mocha rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:smoke` | tests tagged `@smoke`, without `@quarantine` |
| `npm run test:pr` | tests tagged `@smoke`, without `@e2e` and `@quarantine` (PR checks; the checkout creates a guest that cannot be cleaned up) |
| `npm run test:regression` | tests tagged `@regression`, without `@quarantine` |
| `npm run test:quarantine` | tests tagged `@quarantine` (unstable tests, run separately) |
| `npm run report` | generates Allure Report 3 from `allure-results/` into `allure-report/` |
| `npm run report:open` | opens the generated report |

```bash
npx cypress run --browser chrome --spec cypress/e2e/ui/login.cy.ts   # one spec file
npx cypress open --e2e --browser chrome                              # interactive mode
```

- Run `npm run lint` and `npm run typecheck` before every commit; the same checks run on every pull request.
- Retries: 0 locally, 1 in CI (`CI` environment variable). Videos are recorded only in CI.
- The test instance is the only environment and it is shared. Do not run the whole suites over and over;
  run the spec you are working on.

## Tags
Suites are selected by tags with `@cypress/grep`.

| Tag | Meaning |
|---|---|
| `@smoke` | the most important checks; every smoke test is also `@regression` |
| `@regression` | nightly regression and release verification |
| `@e2e` | long end-to-end flow (e.g. whole purchase); always also `@regression` |
| `@quarantine` | unstable test; excluded from all other suites |

```ts
it('Registered customer signs in with valid credentials', { tags: ['@smoke', '@regression'] }, () => {
```

Write the tags literally in the test: with `grepFilterSpecs` the plugin reads them from the source code.

Quarantine (details in the strategy, CI/CD design, part 3): a test that was flaky at least 2× in the last 10 runs
of its suite gets the tag `@quarantine` in addition to its other tags (e.g. `{ tags: ['@regression', '@quarantine'] }`)
and runs only in the nightly quarantine job. A smoke test is fixed first instead, so the critical scenario keeps
its coverage. The tag is removed after the cause is fixed and the test passed 10 runs in a row without a retry
(`attempts: 1` in `run-summary.json` of the quarantine job). Never use `.skip` instead.

## CI/CD (GitHub Actions)
| Workflow | Trigger | What it runs |
|---|---|---|
| `pr-checks.yml` | every pull request into `master` | job `static-checks` (lint, type check), then job `smoke` (`npm run test:pr`: `@smoke` without the checkout `@e2e`) |
| `smoke.yml` | manually (`workflow_dispatch`) | `@smoke`, Allure report, Teams notification on failure |
| `nightly.yml` | every night at 2:20 UTC (`'20 2 * * *'`); also manually | job `regression`: `@regression` without `@quarantine`, Allure report with history, Teams notification on failure; then job `quarantine`: `@quarantine`, never blocks |
| `release.yml` | manually (`workflow_dispatch`) before a release | `@regression` without `@quarantine`, Allure report, Teams notification on failure |

Running a workflow manually: Actions → Smoke / Nightly regression / Release verification → Run workflow, optionally
fill in the application version (empty = `unknown`). The run name contains the suite, the environment and the version.

- Quarantine job (`nightly.yml`): runs after the regression (not in parallel, to keep the load on the shared instance
  low) with `continue-on-error`, so a failure never blocks and sends no Teams message. Its report shows whether
  a quarantined test is stable again. Without any `@quarantine` test the job runs no tests.
- Branch protection on `master` cannot be enforced: the repository is private on a free GitHub plan, where rulesets
  and branch protection rules are not enforced. The rule is followed manually: changes go to `master` only through
  a pull request, merged after `static-checks` and `smoke` pass and after one approval. After moving to a paid plan,
  set up a ruleset for the default branch with these required checks and one approval.

## Reporting and artefacts
Locally: run a suite, then `npm run report` and `npm run report:open`. Results are written to `allure-results/`,
the report to `allure-report/`; both are generated and not committed.

| Workflow | Artefact | When | Content |
|---|---|---|---|
| `pr-checks.yml` | – | – | log only; flaky tests in the job summary |
| `smoke.yml` | `smoke-report` | always | Allure report + `run-summary.json` |
| `smoke.yml` | `smoke-screenshots-videos` | only on failure | `cypress/screenshots/`, `cypress/videos/` |
| `nightly.yml` | `nightly-report` | always | Allure report (with history) + `run-summary.json` + `flaky-stats.json` |
| `nightly.yml` | `nightly-screenshots-videos` | only on failure | screenshots and videos |
| `nightly.yml` | `nightly-quarantine-report` | always | Allure report + `run-summary.json` of the quarantine job |
| `release.yml` | `release-report` | always | Allure report + `run-summary.json` |
| `release.yml` | `release-screenshots-videos` | only on failure | screenshots and videos |

All artefacts are kept for 30 days (`retention-days: 30`). How to open a downloaded report: see
[Opening a report from a run](#opening-a-report-from-a-run).

- The Allure report shows the environment, suite, application version, branch, commit and run link
  (`environmentInfo` in `cypress.config.ts`).
- Screenshots are taken on failure. Videos are recorded only in CI; the `after:spec` hook deletes the video of
  a spec without a failure.
- `run-summary.json` lists every test (spec, title, state, attempts, flaky flag, duration); the `after:spec` hook
  writes it. A test that passed only on a retry is flaky; flaky tests are also written to the GitHub Actions
  job summary.
- Flaky rate and quarantine candidates (nightly regression only): step `Compute flaky rate` in `nightly.yml`
  downloads `run-summary.json` from the `nightly-report` artefacts of the last 19 completed nightly runs on
  `master` (a run without the artefact is skipped) and runs `cypress/utils/flaky-stats.ts`. It counts the flaky
  rate as flaky test executions / all test executions (passed or failed) in the last 20 runs (limit: under 2 %)
  and lists tests flaky at least 2× in the last 10 runs. The result is in the job summary and in
  `flaky-stats.json`; reaching the limit or a quarantine candidate gives a warning, the run does not fail.
  Locally: `node cypress/utils/flaky-stats.ts run-summary.json [<folder with earlier summaries>]`.
- Allure history and trends are kept only for the nightly regression (`.allure/history.jsonl` in `actions/cache`);
  a cache unused for 7 days is deleted by GitHub and the history starts again.
- Teams: on failure the workflow posts an Adaptive Card (suite, environment, version, failed and flaky counts,
  link to the run) to `TEAMS_WEBHOOK_URL`. The payload is meant for a webhook created with the Teams Workflows app;
  a legacy Office 365 connector needs a different format. Without the secret the step is skipped. The secret is
  not set at the moment (see Deviations from the strategy).
- Verified on 2026-12-17 (smoke run on a temporary, unmerged branch with a deliberately failing test and a test
  that passed only on a retry): the job failed; the artefact `smoke-screenshots-videos` contained the screenshots
  of the failed attempts and only the video of the failed spec (the videos of the other specs were deleted by the
  `after:spec` hook); `smoke-report` with the Allure report and `run-summary.json` was uploaded; the flaky test was
  listed in the job summary; the Teams step ran and posted the card to the webhook. Repeat the check after changing
  the workflows, the `after:spec` hook or the Allure integration.

Triage (strategy, framework structure, part 4, and CI/CD design, part 3):
- QA analyses every failure within 1 working day and records it as a GitHub Issue in this repository with
  a cause label `cause:app`, `cause:test`, `cause:data` or `cause:env` and a link to the run. A repeated failure
  with the same cause is added as a comment to the existing issue.
- A confirmed application bug also gets the label `bug` (until the development team's tracker is available).
- A flaky test gets the label `flaky` (date and time found, cause, who handled it); the QA Automation Lead
  analyses it within 2 working days.

Triage with the `ci-triage` agent (Claude Code subagent, `.claude/agents/ci-triage.md`):
1. Download the artefacts of the run (`*-report` and, on failure, `*-screenshots-videos`) and extract both into
   `ci-artifacts/<run name>/` (e.g. `ci-artifacts/nightly-2026-12-18/`); the folder is in `.gitignore`.
2. Ask Claude Code to use the `ci-triage` agent on that folder and give it the link to the run, the suite and
   the application version (if known).
3. The agent only reads the artefacts and the code (no tests run, no `.env`, no changes). For every failure and new
   flaky test it proposes the cause label with evidence and a confidence level, the next step and a draft
   GitHub Issue (in English, without secret values).
4. QA checks the proposal, looks for an existing issue with the same cause (comment instead of a new issue) and
   creates the issue. The agent never creates issues; the decision about the cause stays with QA.

### Opening a report from a run
1. Open the run in the Actions tab and download the artefact `*-report` (e.g. `nightly-report`) at the bottom of
   the run summary. It is a zip file.
2. Extract it into `ci-artifacts/<run name>/` (in `.gitignore`) or outside the repository (e.g. into
   `Downloads\nightly-report`), never into the root of the repository: it would overwrite your local
   `allure-report/` and `run-summary.json`. The folder contains `allure-report/` and `run-summary.json`.
3. In a terminal in the root of the repository (Allure is installed there by `npm ci`), run the command with the
   path to the `allure-report` folder, not to the extracted folder:
   ```powershell
   npx allure open "C:\Users\<user>\Downloads\nightly-report\allure-report"
   ```

## Dashboard
There is no separate dashboard application: the dashboard consists of the GitHub Actions run list, the Allure
report and GitHub Issues / GitHub Project (strategy, reporting strategy, part 2).

| What | Where | Data source | Who watches it and when |
|---|---|---|---|
| Runs of the suites, run duration, finish time of the nightly run | Actions tab → list of runs | GitHub Actions | QA every morning (nightly finished before 7:00); QA Automation Lead weekly (smoke under 15 min) |
| Test results, history and trends, flaky / retried tests | Allure report from the artefact `*-report` (see Opening a report from a run) | `allure-results/` of the run; history `.allure/history.jsonl` kept in `actions/cache` (nightly only) | QA every morning from the nightly report |
| Flaky tests, flaky rate, quarantine criterion | job summary of the run; `run-summary.json` in the artefact `*-report`; flaky rate and quarantine candidates in the nightly job summary and `flaky-stats.json` | `after:spec` hook in `cypress.config.ts`; step `Compute flaky rate` in `nightly.yml` (`cypress/utils/flaky-stats.ts`) | QA Automation Lead within 2 working days of a new flaky test |
| Causes of failures, application bugs, flaky evidence | GitHub Issues of this repository | labels `cause:app`, `cause:test`, `cause:data`, `cause:env`, `bug`, `flaky` | QA within 1 working day of a failure; QA Automation Lead monthly (ratio of causes) |
| Maintenance hours | GitHub Project | manual record of hours on maintenance tasks | QA Automation Lead monthly |
| Coverage of the 5 risk areas | Risk area coverage (this README) | spec files and their tags | QA Automation Lead on every change of a suite and monthly |

Access:
- The repository is private: only QA and developers can see runs, artefacts, Issues and the Project.
- The Allure report is not published anywhere (not even on GitHub Pages); it exists only in the artefacts, which
  are deleted after 30 days. Allure history is lost when the cache is unused for 7 days.
- Cypress Cloud is not used (500 test results a month on the free plan, flaky detection only in paid plans).
- The release manager has no access and needs none: the QA Automation Lead sends the release summary
  (template below).

## Credentials and sensitive data
- Secrets (API key, e-mail and password of the dedicated account, Teams webhook URL) are only in `.env` (locally)
  and in GitHub Secrets (CI), never in the code, the configuration or artefacts. Workflows use them only as
  `${{ secrets.NAME }}` and pass them to Cypress as `CYPRESS_*` variables.
- In Cypress the secrets are only in `env` (without the `CYPRESS_` prefix) and are read with
  `cy.env(['API_KEY'], { log: false })`. Public values (`apiUrl`, `language`, grep tags) are in `expose`
  and are read with `Cypress.expose('apiUrl')`. Never put a secret into `expose`.
- Every command that works with a sensitive value uses `{ log: false }`, so the value does not get into the
  command log, screenshots, videos or the Allure report (e.g. typing the password, reading the e-mail of the
  dedicated account, the API request).
- GitHub masks secrets only in the log, not in files (screenshots, videos, reports).
- The repository is private (QA and developers only). The report is not published (not even on GitHub Pages);
  the release manager gets only the summary in Teams.
- Verified on 2026-12-11 (local smoke run): no secret value, `Authorization` header or typed credential appears
  in `allure-results/` or `allure-report/`. Repeat the check after changing the Allure integration, logging of
  commands or the handling of secrets.

## Project structure
```
cypress/
  e2e/api, e2e/ui   spec files *.cy.ts (steps, assertions, tags)
  pages/            page objects and components (locators + actions, no assertions)
  steps/            repeated steps without assertions; introduced only when repeated in >= 3 tests
  fixtures/         TypeScript functions preparing the initial state (not Cypress JSON fixtures)
  data/             JSON datasets
  clients/          API clients (endpoints, authentication, data format)
  utils/            general helpers (e.g. run-summary.ts for the after:spec hook, flaky-stats.ts for the nightly flaky rate)
  support/e2e.ts    plugin registration (@cypress/grep, Allure) and global setup
docs/               test automation strategy (source of truth)
.github/workflows/  pr-checks.yml, smoke.yml, nightly.yml, release.yml
cypress.config.ts   Cypress settings, expose values, hooks (before:run, after:spec)
allurerc.mjs        Allure Report 3 settings
eslint.config.mjs   lint rules
CLAUDE.md           instructions for the AI coding assistant
.claude/            AI coding assistant settings (settings.json, skills/add-test, agents/ci-triage.md;
                    settings.local.json is not committed)
```
Generated and not committed: `node_modules/`, `allure-results/`, `allure-report/`, `.allure/`,
`run-summary.json`, `flaky-stats.json`, `cypress/screenshots/`, `cypress/videos/`, `ci-artifacts/`, `.env`.

## Team rules (summary)
Full rules are in the strategy document (framework structure, parts 4 and 5).
- A test verifies one behaviour; a long flow is allowed only as `@e2e`.
- Assertions only in tests, never in page objects, fixtures, steps or utils. Every test asserts a concrete value.
- Page objects use a fluent API: an action returns `this` or the next page object.
- Selectors are `private readonly` strings set in the page object's constructor and used as `cy.get(this.selector)`;
  no `cy.get` in the constructor and no element wrapper (e.g. `customElement`). Child components are created in the constructor.
  `cy.intercept` aliases belong in the constructor only for pages that call an API. Reference: `cypress/pages/login.page.ts`.
- No explicit return types on page object methods and fixture functions (TypeScript infers them); parameter types are required.
- Tests do not write selectors directly and are independent of each other and of the UI language.
- Naming: `XxxPage`, `XxxComponent`, files in kebab-case (`product-detail.page.ts`), specs `*.cy.ts`, fixtures end with `Fixture`.
- Selector priority: `data-testid` → stable `id` / `name` / `data-*` → role with name → temporary semantic CSS class inside a container with `id`.
  Forbidden: XPath, selection by order, generated CSS classes, texts in the app language, language-dependent URLs.
- Forbidden in code (enforced by ESLint): `cy.wait(<number>)`, `{ force: true }`, async/await in tests, `.only`, `.skip`.

## Selectors without a stable locator (for developers)
Elements that use a temporary CSS selector and need a `data-testid`:

| Page / component | Element | Temporary selector |
|---|---|---|
| HeaderComponent | "Sign in" link | `#_desktop_user_info .user-info a` |
| LoginPage | "Forgot your password?" link (not used yet) | `.forgot-password a` |
| LoginPage | error after a rejected sign-in | `#content .login-form .help-block .alert-danger` |
| all pages | page heading (not used yet) | `#main .page-header h1` |
| HeaderComponent | currency links (identified only by `id_currency` in their URL) | `#_desktop_currency_selector a[href$="id_currency=<id>"]` |
| HeaderComponent | selected currency in the dropdown | `#_desktop_currency_selector li.current a[...]` |
| ProductDetailPage | current price (value read from its `content` attribute) | `body#product .product-prices .current-price-value` |
| ProductDetailPage | regular price before discount | `body#product .product-prices .regular-price` |
| ProductDetailPage | discount percent | `body#product .product-prices .discount-percentage` |
| ShoppingCartPage | cart line of a product | `body#cart .cart-items .cart-item:has([data-id-product="<id>"])` |
| ShoppingCartPage | unit price / line total / quantity in a cart line | `.current-price .price` / `.product-line-actions .product-price` / `.js-cart-line-product-quantity` |
| ShoppingCartPage | subtotal of the products | `#cart-subtotal-products .value` |
| ShoppingCartPage | "Proceed to checkout" link (its URL depends on the language) | `body#cart .cart-detailed-actions a.btn-primary` |
| ShoppingCartPage | combination of a cart line (read from its remove link) | `body#cart .cart-items .cart-item [data-id-product="<id>"][data-id-product-attribute]` |
| ShoppingCartModalComponent | unit price / quantity / number of items in the cart / subtotal | `#blockcart-modal .product-price` / `.product-quantity strong` / `.cart-products-count` / `.subtotal.value` |
| PersonalInformationPage, AddressPage, ShippingMethodPage, PaymentPage | current checkout step (state class on the step container) | `#checkout-personal-information-step.-current`, `#checkout-addresses-step.-current`, `#checkout-delivery-step.-current`, `#checkout-payment-step.-current` |
| PaymentPage | shipping price in the checkout cart summary | `#js-checkout-summary #cart-subtotal-shipping span.value` |
| PaymentPage | total in the checkout cart summary | `#js-checkout-summary .cart-summary-totals .cart-total .value` |
| SearchResultsPage | search result of a product | `body#search #js-product-list .js-product-miniature[data-id-product="<id>"]` |
| SearchResultsPage | link to the product detail in a search result | `.product-title a` |

## Test data
Values calculated by the shop are read from the Webservice API during the run; the other values are manually
verified in `cypress/data/`. Check them when the shop's data change (a typical `cause:data` failure).

| Source | Values | Check when |
|---|---|---|
| API (during the run) | base price, combination price impact, currency id / rate / precision, variant combination id and stock | – |
| `discount-data.json` | tax rate, discount percent per product (the key has no access to `specific_prices`, `taxes`) | discounts or taxes change |
| `checkout-data.json` | checkout scenarios: products, carrier id and its shipping price (CZK, tax included; no access to `deliveries`); country id and address; products of the cart tests (modal, removal) | carrier prices or availability change |
| `product-data.json` | search queries and expected product ids | catalogue changes |
| `product-detail-data.json` | product id, size and color attribute value ids | product attributes change |
| `currency-data.json`, `user-data.json` | tested currencies; name and e-mail domain of new customers | currencies change |

## Deviations from the strategy

### Implementation
- `nightly.yml` can also be started manually (`workflow_dispatch`), so the workflow can be verified right after
  merge and a run can be repeated after an outage.
- Teams notifications are implemented and verified up to the webhook call (2026-12-17, see Reporting and
  artefacts), but the Teams tenant does not allow a workflow to be triggered without sign-in ("Anyone"): the
  webhook answers 401 (OAuth required). The secret `TEAMS_WEBHOOK_URL` is therefore not set and the step is
  skipped. Until a tenant admin allows it, failed runs are announced by GitHub e-mail notifications
  (Settings → Notifications → Actions, failed workflows only) to the person who started the run; for the nightly
  run, to the person who last changed its schedule. The release summary is posted to Teams manually.
- `smoke.yml`, `nightly.yml` and `release.yml` all use the one `TEAMS_WEBHOOK_URL`, so all messages would go to one
  channel. The strategy names separate channels (smoke: QA + Devs, nightly: QA, release: Release); a webhook posts
  to one channel only, so this needs one secret per channel (future change of the strategy, workflows and
  `.env.example`).
- Branch protection cannot be enforced on the free GitHub plan (see CI/CD); the merge rule is followed manually.
- The browser (Chrome) is set by `--browser chrome` in the npm scripts, not in `cypress.config.ts`
  (Cypress cannot set the browser in its configuration).
- The shipping price is a manually verified value (`checkout-data.json`), not read from the API (no access, see
  Test data).
- `checkoutReadyFixture` takes a list of products (`products: [{ productId, quantity }]`), so a checkout scenario
  can have more products in the cart.
- Rounding of the cart (finding for developers, verified on 2026-12-12): the subtotal is the sum of the rounded
  line totals, but the total is rounded only once from the unrounded prices and the shipping. With products 1 and 6
  in CZK the cart shows subtotal 37.54 and, with free shipping, total 37.53 (23.1352 + 14.399 = 37.5342), so
  subtotal + shipping differs from the total by 0.01. The checkout test expects the shop's behaviour
  (`calculateUnroundedPrice()` in `cypress/utils/price.ts`); if the rounding is changed, the test must be changed too.
- Quarantine (since 2026-12-12): the checkout scenario "products 1 and 6, My carrier" (`QUARANTINED_SCENARIOS`
  in `checkout.cy.ts`) failed 2 of about 7 runs: right after the country is changed and the address form is
  reloaded, `#field-address1` has the `disabled` attribute when typing starts (Cypress: "cy.type() failed because
  it targeted a disabled element"). Known so far: no script of the checkout page and no address form returned by
  the server sets `disabled` on the field; waiting for `#field-address1:enabled` after the reload did not help;
  the form is inserted twice right after the reload. The other checkout scenarios go through the same step and
  have not failed. To be analysed by the QA Automation Lead (GitHub Issue with the label `flaky`).
- Search goes through the search field in the header and leads to a language-dependent URL (`/en/search`):
  the language-independent `index.php?controller=search&s=...` loses the query on redirect.

### Page objects, components and fixtures
Methods of the strategy's list (framework structure, part 2) that are not implemented yet, because no test needs them:

| Page / component | Not implemented | Implemented differently |
|---|---|---|
| all pages | `getTitle()` | – |
| LoginPage | `clickForgotPassword()` | extra `loginWithInvalidCredentials(email, password)` (stays on the login page) and `header` |
| HomePage | `getProductTitles()`, `clickProduct(productTitle)` | – |
| SearchResultsPage | `getProductTitles()`, `getNumberOfResults()` | `getProductIds()` and `clickProduct(productId)`: the title is a text in the app language |
| ProductDetailPage | `selectDimension()` | `selectSize(sizeId)` / `selectColor(colorId)` take attribute value ids; extra `getProductId()` |
| ShoppingCartPage | `getProductTitles()`, `getDimension()`, `getShippingPrice()`, `getTotalPrice()`, `getCartItemCount()`, `setQuantity()`, `clickContinueShopping()` | `getProductIds()` instead of `getProductTitles()`: the title is a text in the app language; extra `getCombinationIds(productId)` |
| AddressPage | `selectState()`, `typeCompany()`, `typeAddressComplement()`, `typePhone()`, `setUseForInvoice()` | `selectCountry(countryId)` takes the country id |
| ShippingMethodPage | `getShippingPrice()` | read by `PaymentPage.getShippingPrice()`: the summary on the shipping step is refreshed asynchronously |
| PaymentPage | `getNoPaymentMethodMessage()` (the message must not be verified) | extra `getShippingPrice()` |
| HeaderComponent | `getSelectedLanguage()`, `clickCart()`, `getCartItemCount()`, `clickClothesCategory()`, `clickAccessoriesCategory()`, `clickArtCategory()` | `selectCurrency(currencyId)` takes the currency id from the API; extra `isCustomerSignedIn()` (from the shop's JavaScript object) |
| ShoppingCartModalComponent | `getTitle()`, `getProductTitle()`, `getSize()`, `getColor()` (texts in the app language), `getDimension()`, `getShippingPrice()` (a text until the address is known), `getTotalPrice()`, `clickProceedToCheckout()`, `clickContinueShopping()` | available as `ProductDetailPage.cartModal`; extra `waitForComponent()` |
| CustomerFormComponent | `selectSocialTitle()`, `typeBirthdate()`, `setPartnersOffer()`, `setNewsletter()`, `getSocialTitle()`, `getBirthdate()` | extra `clickSave()` |

- There is no fixture for a signed-in dedicated customer (`loggedInCustomerFixture` was removed as unused): the login
  tests read the dedicated account via `cy.env([...], { log: false })` and verify the sign-in themselves; the cart and
  checkout tests change the cart (checkout also the addresses), which must never happen to the dedicated account.
- `productInCartFixture` is not used by the variant test: adding the selected variant to the cart is the verified
  behaviour.

### Scenarios not automated yet
- negative login cases with empty fields, a malformed e-mail or a too short password are deliberately not
  automated: the browser's HTML5 validation stops the form, nothing is sent to the shop.

## AI-assisted review
The framework was implemented with Claude Code. Before each phase the AI tool read the strategy
(`docs/test-automation-strategy.md`) and `CLAUDE.md`, checked them against the real application, the API and the
tools, and reported contradictions and gaps. The author verified every finding and then changed the strategy, the
rules or the generated code. Commits are made by the author, not by the tool.

| Finding | What was changed | Commit |
|---|---|---|
| Cypress 16 has no synchronous `Cypress.env()`; public values belong to `expose` | strategy and `CLAUDE.md`: `expose.apiUrl`, `expose.language`, `--expose grepTags`; secrets read via `cy.env([...], { log: false })` | `88b8ef2` |
| `retries: { runMode: 1 }` would retry tests also locally, the strategy wants 0 locally | `runMode: 1` in CI / 0 locally | `88b8ef2` |
| The page object pattern was not specific enough (`cy.get` in the constructor would point to elements of a page not yet opened) | rule: selectors as `private readonly` strings in the constructor, no stored `cy.get`, no `customElement` wrapper, no hand-written return types | `aef3fcf` |
| Branch protection cannot be enforced in a private repository on the free GitHub plan | the merge rule is followed manually until a paid plan | `01b6665` |
| The API key has no access to `specific_prices`, `taxes`, `tax_rule_groups`; the shop rounds the cart line total, not the unit price | discount and tax are manually verified in `discount-data.json`; formula and rounding described in the strategy | `ae3a0de` |
| `loggedInCustomerFixture` was unused and would hide the verified behaviour (sign-in) | fixture removed from the strategy and the code | `b698574` |
| The checkout test in PR checks creates a guest that cannot be cleaned up | PR checks run `@smoke` without `@e2e` (`npm run test:pr`) | `4d6d342` |
| The flaky-rate metric (under 2 % of 20 runs) and the quarantine criterion had no implementation | step `Compute flaky rate` in `nightly.yml` and `cypress/utils/flaky-stats.ts` | `f112bda` |

Deviations of the implementation from the strategy are listed in [Deviations from the strategy](#deviations-from-the-strategy).

## Risk area coverage
| # | Risk area | Automated scenario | Suite | Not automated yet |
|---|---|---|---|---|
| 1 | Purchase process | guest goes through checkout (personal data, address, "My carrier" or "Click and collect" pickup in store; one product, or products 1 and 6 in `@quarantine`) to the payment step; cart line total, subtotal, shipping price and total are verified (`checkout.cy.ts`); the order is not completed (no payment method); the cart modal shows the unit price, quantity, number of items and subtotal after adding a product, removing one of two products leaves the other one and its subtotal (`cart.cy.ts`) | `@smoke` + `@regression` + `@e2e`; `@regression` | – |
| 2 | Price, discounts and currency | discounted product shows the expected price after switching the currency, 3 products × 3 currencies (`product-price.cy.ts`; product 1 in EUR is the smoke test); discount percent (`product-price.cy.ts`); cart price of 2 pieces in each currency (`cart-price.cy.ts`); availability and format of the API price resources (`api/price-resources.cy.ts`) | `@smoke` + `@regression` (1 test); `@regression` | – |
| 3 | Login and registration | registered customer signs in (`login.cy.ts`); a wrong password and an unregistered e-mail leave the customer signed out with an error (`login.cy.ts`); new customer registers with a unique e-mail (`registration.cy.ts`) | `@smoke` + `@regression`; `@regression` | – |
| 4 | Search and catalogue | search by product name shows the product in the results, and the result opens its detail, 2 products (`search.cy.ts`) | `@regression` | – |
| 5 | Product detail and variants | selecting size and color adds the matching variant (combination id from the API) to the cart, 2 variants (`product-variant.cy.ts`); availability and format of the API variant resources (`api/variant-resources.cy.ts`) | `@regression` | – |

## Release summary template (for the release manager)
After the release verification (`release.yml`) the QA Automation Lead writes the summary from the Allure report
(`release-report`), `run-summary.json` and GitHub Issues and posts it to Teams. The workflow itself only notifies
about a failed run. The release manager needs no access to the repository.

```
Release verification: <application version>
Result: PASS / FAIL
Run: <link to the GitHub Actions run>     Duration: <hh:mm>
Tests: <passed> passed, <failed> failed, <flaky> flaky (passed on retry)

Failures:
- <test name>: cause:<app|test|data|env>, <decision: blocking bug / fixed and re-run / not blocking>, <issue link>

Manual and exploratory testing: <result, areas covered, link to notes>

Not verified:
- order completion and payment (the shop has no payment method; checkout is verified up to the payment step)
- layout, visual details, translations and content (manual / exploratory only)
- production environment (only the test instance is verified)

Recommendation: GO / NO-GO
```

Release criteria (strategy, reporting strategy, part 3):
- all tests of the priority 1 and 2 risk areas passed,
- no failure is left without a decision; a blocking application bug means NO-GO,
- the QA Automation Lead resolves failures or re-runs the tests before the decision,
- the result of manual and exploratory testing is part of the summary.

The release manager decides on the release based on the QA Automation Lead's recommendation.
