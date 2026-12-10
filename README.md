# prestashop_tesena_final
Final project of Tesena course to prepare automation tests for PrestaShop web.

E2E (UI) and API tests for the PrestaShop test instance <https://prestashop.tesena.com/>,
written in Cypress + TypeScript. The source of truth for all decisions is
[docs/test-automation-strategy.md](docs/test-automation-strategy.md).

## Requirements
- Node.js 24 LTS (`engines`: `>=24 <27`)
- Google Chrome (tests run in Chrome)

## Setup
```bash
npm ci                # also downloads the Cypress binary (postinstall)
cp .env.example .env  # then fill in the values locally, never commit .env
```

npm 11 runs dependency install scripts only when they are approved in `allowScripts` in `package.json`.
Only `cypress` is approved, pinned to its exact version. After upgrading Cypress, approve the new version
with `npm install-scripts approve cypress` (part of the dependency update pull request); otherwise
`npm ci` warns that the script was skipped and the Cypress binary is not downloaded.

`overrides` in `package.json` forces `glob` 14.0.7 for the Allure CLI (`allure` requires `glob ^13`, which has
moderate vulnerabilities GHSA-qxr8-q827-836c and, via `minimatch`, GHSA-g3hv-75wg-m249 / GHSA-c859-jr93-m5j4).
Remove the override once `allure` depends on a patched `glob` (check during the monthly dependency update);
after any change, verify that `npm run report` still generates the report.

`.env` (local) or GitHub Secrets (CI) provide:

| Variable | GitHub Secret | Meaning |
|---|---|---|
| `CYPRESS_API_KEY` | `API_KEY` | read-only key for the PrestaShop Webservice API |
| `CYPRESS_CUSTOMER_EMAIL` | `CUSTOMER_EMAIL` | dedicated customer account (no test modifies it) |
| `CYPRESS_CUSTOMER_PASSWORD` | `CUSTOMER_PASSWORD` | password of the dedicated customer account |
| `TEAMS_WEBHOOK_URL` (CI only) | `TEAMS_WEBHOOK_URL` | Teams webhook for failure notifications; optional |

In workflows secrets are used only as `${{ secrets.NAME }}` and passed to Cypress as `CYPRESS_*` variables.

Secrets are stored only in Cypress `env` (without the `CYPRESS_` prefix) and are read in tests with
`cy.env(['API_KEY'], { log: false })`. Public values (`apiUrl`, `language`, grep tags) are in `expose`
and are read with `Cypress.expose('apiUrl')`. Never put a secret into `expose`.

## Scripts
| Script | What it does |
|---|---|
| `npm run lint` | ESLint (TypeScript, Cypress and Mocha rules) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:smoke` | tests tagged `@smoke`, without `@quarantine` |
| `npm run test:regression` | tests tagged `@regression`, without `@quarantine` |
| `npm run test:quarantine` | tests tagged `@quarantine` (unstable tests, run separately) |
| `npm run report` | generates Allure Report 3 from `allure-results/` into `allure-report/` |
| `npm run report:open` | opens the generated report |

Retries: 0 locally, 1 in CI (`CI` environment variable). Videos are recorded only in CI and are kept only for specs with a failure.

## CI/CD (GitHub Actions)
| Workflow | Trigger | What it runs | Artefacts |
|---|---|---|---|
| `pr-checks.yml` | every pull request into `master` | job `static-checks` (lint, type check), then job `smoke` (`@smoke`) | log only; flaky tests in the job summary |
| `smoke.yml` | manually (`workflow_dispatch`) | `@smoke`, Allure report, Teams notification on failure | `smoke-report` (Allure report + `run-summary.json`) always; `smoke-screenshots-videos` only on failure; 30 days |
| `nightly.yml` | every night at 2:20 UTC (`'20 2 * * *'`); also manually | job `regression`: `@regression` without `@quarantine`, Allure report with history, Teams notification on failure; then job `quarantine`: `@quarantine`, never blocks | `nightly-report` always; `nightly-screenshots-videos` only on failure; `nightly-quarantine-report` always; 30 days |
| `release.yml` | manually (`workflow_dispatch`) before a release | `@regression` without `@quarantine`, Allure report, Teams notification on failure | `release-report` always; `release-screenshots-videos` only on failure; 30 days |

Running a workflow manually: Actions → Smoke / Nightly regression / Release verification → Run workflow, optionally
fill in the application version (empty = `unknown`). The run name contains the suite, the environment and the version.
A workflow must be on the default branch to be offered in the UI; the nightly schedule also runs only from the
default branch.

- Allure history and trends are kept only for the nightly regression: `nightly.yml` restores `.allure/history.jsonl`
  from `actions/cache` (latest key with the prefix `allure-history-`), `npm run report` appends the run to it and the
  file is saved under a new key (cache keys cannot be overwritten). A cache unused for 7 days is deleted by GitHub;
  the history then starts again. Smoke, release verification and the quarantine job have no history.
- Quarantine job (`nightly.yml`): runs after the regression (not in parallel, to keep the load on the shared instance
  low) with `continue-on-error`, so a failure never blocks and sends no Teams message. Its report shows whether
  a quarantined test is stable again. Without any `@quarantine` test the job runs no tests.
- Deviation from the strategy: `nightly.yml` can also be started manually (`workflow_dispatch`), so the workflow can
  be verified right after merge and a run can be repeated after an outage.

- The Allure report shows the environment, suite, application version, branch, commit and run link
  (`environmentInfo` in `cypress.config.ts`). Download the artefact and open it with `npx allure open allure-report`.
- `run-summary.json` lists every test (spec, title, state, attempts, flaky flag, duration); the `after:spec` hook writes it.
- Teams: on failure the workflow posts an Adaptive Card (suite, environment, version, failed and flaky counts,
  link to the run) to `TEAMS_WEBHOOK_URL`. The payload is meant for a webhook created with the Teams Workflows app;
  a legacy Office 365 connector needs a different format. Without the secret the step is skipped.
  `smoke.yml`, `nightly.yml` and `release.yml` all use the one `TEAMS_WEBHOOK_URL`, so all messages go to one channel.
  The strategy names separate channels (smoke: QA + Devs, nightly: QA, release: Release); a webhook posts to one
  channel only, so this needs one secret per channel (future change of the strategy, workflows and `.env.example`).
- Branch protection on `master` cannot be enforced: the repository is private on a free GitHub plan, where rulesets
  and branch protection rules are not enforced. The rule is followed manually: changes go to `master` only through
  a pull request, merged after `static-checks` and `smoke` pass and after one approval. After moving to a paid plan,
  set up a ruleset for the default branch with these required checks and one approval.

## Tags
| Tag | Meaning |
|---|---|
| `@smoke` | the most important checks; every smoke test is also `@regression` |
| `@regression` | nightly regression and release verification |
| `@e2e` | long end-to-end flow (e.g. whole purchase); always also `@regression` |
| `@quarantine` | unstable test; excluded from all other suites |

Quarantine (details in the strategy, CI/CD design, part 3): a test that was flaky at least 2× in the last 10 runs
of its suite gets the tag `@quarantine` in addition to its other tags (e.g. `{ tags: ['@regression', '@quarantine'] }`)
and runs only in the nightly quarantine job. A smoke test is fixed first instead, so the critical scenario keeps
its coverage. The tag is removed after the cause is fixed and the test passed 10 runs in a row without a retry
(`attempts: 1` in `run-summary.json` of the quarantine job). Never use `.skip` instead.

## Project structure
```
cypress/
  e2e/api, e2e/ui   spec files *.cy.ts (steps, assertions, tags)
  pages/            page objects and components (locators + actions, no assertions)
  steps/            repeated steps without assertions; introduced only when repeated in >= 3 tests
  fixtures/         TypeScript functions preparing the initial state (not Cypress JSON fixtures)
  data/             JSON datasets
  clients/          API clients (endpoints, authentication, data format)
  utils/            general helpers (e.g. run-summary.ts for the after:spec hook)
  support/e2e.ts    plugin registration (@cypress/grep, Allure) and global setup
cypress.config.ts   Cypress settings, expose values, hooks (before:run, after:spec)
allurerc.mjs        Allure Report 3 settings
eslint.config.mjs   lint rules
```
Generated and not committed: `node_modules/`, `allure-results/`, `allure-report/`, `.allure/`,
`run-summary.json`, `cypress/screenshots/`, `cypress/videos/`, `.env`.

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
| all pages | page heading (not used yet) | `#main .page-header h1` |
| HeaderComponent | currency links (identified only by `id_currency` in their URL) | `#_desktop_currency_selector a[href$="id_currency=<id>"]` |
| HeaderComponent | selected currency in the dropdown | `#_desktop_currency_selector li.current a[...]` |
| ProductDetailPage | current price (value read from its `content` attribute) | `body#product .product-prices .current-price-value` |
| ProductDetailPage | regular price before discount | `body#product .product-prices .regular-price` |
| ProductDetailPage | discount percent | `body#product .product-prices .discount-percentage` |
| ShoppingCartPage | cart line of a product | `body#cart .cart-items .cart-item:has([data-id-product="<id>"])` |
| ShoppingCartPage | unit price / line total / quantity in a cart line | `.current-price .price` / `.product-line-actions .product-price` / `.js-cart-line-product-quantity` |
| ShoppingCartPage | "Proceed to checkout" link (its URL depends on the language) | `body#cart .cart-detailed-actions a.btn-primary` |
| PaymentPage | shipping price in the checkout cart summary | `#js-checkout-summary #cart-subtotal-shipping span.value` |
| PaymentPage | total in the checkout cart summary | `#js-checkout-summary .cart-summary-totals .cart-total .value` |
| SearchResultsPage | search result of a product | `body#search #js-product-list .js-product-miniature[data-id-product="<id>"]` |
| SearchResultsPage | link to the product detail in a search result | `.product-title a` |
| ShoppingCartPage | combination of a cart line (read from its remove link) | `body#cart .cart-items .cart-item [data-id-product="<id>"][data-id-product-attribute]` |

## Price tests: data sources and deviations
- Expected prices are calculated by `calculateExpectedPrice()` (`cypress/utils/price.ts`), independently of the shop:
  (base price + combination impact) × (1 + tax) × (1 − discount) × conversion rate × quantity, rounded to the
  currency precision only at the end. The shop rounds the cart line total, not the unit price (verified:
  CZK 23.1352 × 2 = 46.27, not 23.14 × 2 = 46.28).
- A product without combinations has no `id_default_combination` in `products/{id}` (the list output shows 0);
  the client treats a missing value as 0.
- From the Webservice API (read-only key): base price (`products`), price impact of the default combination
  (`combinations`), currency id, conversion rate and precision (`currencies`).
- The read-only key has no access to `specific_prices`, `taxes` and `tax_rule_groups` (401). The discount percent
  and the tax rate are therefore manually verified values in `cypress/data/discount-data.json`; check them when
  the shop's discounts or taxes change.
- `ShoppingCartPage` finds a cart line by product id (`data-id-product`), not by the product title
  (`getItemPrice(productId)`), because the title is a text that may differ by language.

## Purchase process: data sources and deviations
- The checkout runs as a guest (`checkoutReadyFixture`) with a unique e-mail from `buildUniqueCustomer()` and
  without a password, so no customer account is created. Guests and their addresses cannot be cleaned up.
- The order cannot be completed: the shop has no payment method. The test ends at the payment step and
  deliberately does not verify the message about the missing payment method.
- From the Webservice API (read-only key): product price inputs (as in the price tests), carrier id
  (`carriers`: "My carrier" = 2) and country id (`countries`: Czechia = 16, postal code format `NNN NN`).
- The read-only key has no access to `deliveries`, `price_ranges`, `weight_ranges`, `zones` and `configurations`
  (401), so the shipping price cannot be calculated from the API. The shipping price (tax included, CZK) is
  a manually verified value in `cypress/data/checkout-data.json`; check it when the carrier's prices change.
- Deviations from the strategy's list of page objects: `PaymentPage.getNoPaymentMethodMessage()` is not
  implemented (the message must not be verified); the shipping price is read by `PaymentPage.getShippingPrice()`
  from the cart summary on the payment step (not by `ShippingMethodPage.getShippingPrice()`), because that page
  is loaded with the confirmed carrier, while the summary on the shipping step is refreshed asynchronously.

## Search and product variants: data sources and deviations
- Search runs through the search field in the header (`HeaderComponent.searchFor()`), like a customer. The form
  leads to a language-dependent URL (`/en/search`, `/cs/vyhledavani`); the language-independent
  `index.php?controller=search&s=...` loses the query on redirect and always shows no results.
- Queries and expected product ids are manually verified values in `cypress/data/product-data.json`
  (the query is the product name). Results are matched by product id (`data-id-product`), not by the title.
- Variants are selected by attribute value ids (`cypress/data/product-detail-data.json`: size `group[1]`,
  color `group[2]` on the product page), not by their texts. The `label` field is used only in the test name.
- From the Webservice API (read-only key): the expected combination id (`combinations` filtered by product,
  matched by its attribute values) and its stock (`stock_availables`). The variant test checks the stock as
  a precondition (an out-of-stock variant cannot be added to the cart).
- After a size or color change the shop re-renders the variants (AJAX refresh). The page object waits for the
  `selected` / `checked` attribute that only the re-rendered form has, not for the request: choosing an already
  selected color (e.g. White) sends no request.
- Deviations from the strategy's list of page objects: `SearchResultsPage.getProductIds()` and
  `clickProduct(productId)` instead of `getProductTitles()` and `clickProduct(productTitle)` (the title is
  a text in the app language); `selectSize(sizeId)` / `selectColor(colorId)` take attribute value ids;
  `selectDimension()`, `getNumberOfResults()` and `HomePage.getProductTitles()` / `clickProduct()` are not
  implemented (no test needs them yet). `productInCartFixture` is not used by the variant test: adding the selected
  variant to the cart is the verified behaviour.

## Risk area coverage
| # | Risk area | Automated scenario | Suite |
|---|---|---|---|
| 1 | Purchase process | guest goes through checkout (personal data, address, "My carrier") to the payment step; cart line total, subtotal, shipping price and total are verified (`checkout.cy.ts`); the order is not completed (no payment method) | `@smoke` + `@regression` + `@e2e` |
| 2 | Price, discounts and currency | discounted product shows the expected price after switching the currency, 3 products × 3 currencies (`product-price.cy.ts`; product 1 in EUR is the smoke test); discount percent (`product-price.cy.ts`); cart price of 2 pieces in each currency (`cart-price.cy.ts`); availability and format of the API price resources (`api/price-resources.cy.ts`) | `@smoke` + `@regression` (1 test); `@regression` |
| 3 | Login and registration | registered customer signs in (`login.cy.ts`); new customer registers with a unique e-mail (`registration.cy.ts`) | `@smoke` + `@regression`; `@regression` |
| 4 | Search and catalogue | search by product name shows the product in the results, and the result opens its detail, 2 products (`search.cy.ts`) | `@regression` |
| 5 | Product detail and variants | selecting size and color adds the matching variant (combination id from the API) to the cart, 2 variants (`product-variant.cy.ts`); availability and format of the API variant resources (`api/variant-resources.cy.ts`) | `@regression` |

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
- <risk areas without automated scenario, if any>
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
