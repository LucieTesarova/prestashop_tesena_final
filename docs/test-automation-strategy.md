# Prestashop Tesena

## Návrh test automation strategie

### Část 1: Informační zdroje
#### Dostupné zdroje
- URL aplikace `https://prestashop.tesena.com/`
- poznámky z explorativního testování aplikace (viz přehled níže)
- záznam síťové komunikace z prohlížeče (DevTools - HAR)
- veřejná dokumentace a web projektu PrestaShop (`prestashop-project.org`, `devdocs.prestashop-project.org`) – popisuje chování standardního PrestaShopu, ne této konkrétní instance
- PrestaShop Webservice API (`https://devdocs.prestashop-project.org/8/webservice`) s klíčem pouze pro čtení (GET). Data přes něj nelze vytvářet, měnit ani mazat.

##### Poznámky z explorativního testování aplikace

- testovací instance PrestaShop e-shopu
- obsah je částečně smíšený (české menu, anglické názvy produktů a kategorií, ukázkový text „lorem ipsum“) – jde o demo data
- přepínač jazyka (čeština, angličina) - při přepnutí do češtiny ne všechen text je přeložen (např. názvy kategorií, footer, popis produktu)
- obrázky produktů se nezobrazují
- měny (CZK, EUR, USD)
- katalog se třemi hlavními kategoriemi (Clothes – Men/Women, Příslušenství – Stationery/Home Accessories, Art)
- fulltextové vyhledávání, rychlý náhled produktu
- detail produktu s variantami (velikost, barva), množství, slevy (např. −20 %), popis produktu, napsat recenzi, přidat do oblíbených, sdílet
- košík
- registrace a přihlášení zákazníka
- sledování objednávky pro návštěvníka
- wishlist, kontaktní formulář, e-mailová oznámení
- footer - stránky slevy / nové produkty / nejprodávanější, informace o účtu / společnosti / obchodu
- při průchodu pokladnou lze vyplnit osobní údaje, adresu a vybrat dopravu (Osobní vyzvednutí, „My carrier“ - záleží na produktu), ale v kroku platby se zobrazí hláška, že není k dispozici žádná platební metoda – objednávku tedy nelze dokončit
- endpoint `/api` vyžaduje přihlášení pomocí API klíče, k dispozici je klíč s právem pouze pro čtení

#### Nedostupné zdroje
- repozitář a konfigurace této instance (včetně úprav oproti standardnímu PrestaShopu)
- dokumentace aplikace
- specifikace požadavků / user stories
- existující testovací scénáře
- API klíč s právem zápisu (vytváření a mazání dat)
- informace o projektu - v jaké fázi se nachází, jaké funkcionality jsou stabilní a jiné ve fázi vývoje, dostupná prostředí, CI/CD
- provozní data: incidenty, chyby z produkce, analytika používání
- přístup do administrace a databáze
- informace z meetingů

### Část 2: Pět rozhodnutí Test Automation Architekta

#### 1. Proč automatizujeme? 
Cílem automatizace je zrychlit zpětnou vazbu po změně v kódu a ověřovat, že aplikace na daném prostředí opravdu funguje. Díky spouštění testů ověřující kritické business scénáře a nalezení případných regresních chyb tým bude moci včas zjistit, zda změna nerozbila něco důležitého.

#### 2. Co automatizujeme a co ne?

**Technická proveditelnost automatizace:**

- **Stabilní rozhraní pro testování:** aplikace má běžné webové UI dostupné přes URL v češtině i angličtině. Rozhraní je použitelné, ale testy musí počítat s dvojjazyčností (neopírat se o texty).
- **Použitelné a stabilní selektory:** částečně, podle ručně prověřených prvků. Formulářová pole mají stabilní `id` a `name` (např. `field-firstname`) a tlačítko „Přidat do košíku“ má atribut `data-button-action="add-to-cart"`. Naproti tomu odkazy a tlačítka v navigaci (např. „Pokračovat do pokladny“, „Přihlásit se“) mají jen obecné třídy nebo žádné identifikátory a jejich odkazy i texty jsou jazykově závislé (`/cs/kosik`, `přihlásit`). Testy proto budou na takových místech křehčí a bylo by vhodné doplnit stabilní identifikátory (např. `data-testid`).
- **API pro přípravu dat a ověření stavu:** Webservice API je dostupné s klíčem pouze pro čtení. Využijeme ho k ověření hodnot, které se počítají na serveru (ceny, slevy, kurzy měn, sklad – podle oprávnění klíče), ne k přípravě dat. Příprava dat (registrace, košík) proto zůstává přes UI.
- **Opakovatelnost testů:** ostatní uživatelé sdílené instance mají pouze oprávnění ke čtení, takže by neměli měnit ceny, slevy a sklad. Není ale ověřeno, zda se instance nenasazuje nebo neresetuje a zda do dat nezasahují administrátoři. Hodnoty počítané na serveru proto čteme z API.
- **Dostupné a stabilní testovací prostředí:** instance je veřejně dostupná na URL, ale nejsou informace o její stabilitě, o tom, kdy se nasazuje nebo resetuje.
- **Příprava a úklid testovacích dat:** nové zákaznické účty lze vytvářet přes registraci v UI. API klíč pouze pro čtení účty ani objednávky mazat neumí a bez přístupu do administrace není úklid možný. Testy proto používají unikátní data (např. e-mail s časovou značkou) a nespoléhají na úklid.
- **Závislost na externích systémech:** v pokladně je dostupná doprava „My carrier“/osobní odběr a žádná platební metoda, takže objednávku nelze dokončit. Nákupní cesta tak zatím jde automatizovat jen do kroku platby.
- **Přístup k logům a reportům:** k logům aplikace přístup nemáme. Analýzu selhání proto musíme opřít o vlastní reporty testů (screenshoty, videa, chybové hlášky).

Automatizovat lze už teď UI scénáře, které nejsou závislé na platbě, jež nemáme pod kontrolou. Ověřování cen lze provést čtením hodnot přes API. Příprava dat přes API nebo manuálně v administraci není možná kvůli nedostatku oprávnění. Aby to bylo možné, je potřeba:

- zprovoznit testovací platební metodu (nebo ji nahradit mockem/sandboxem),
- získat vyšší oprávnění pro API klíč (POST, PUT, DELETE) a do administrace (pro tvorbu, úpravu, mazání dat),
- zavést stabilní testovací data a způsob jejich úklidu,
- doplnit stabilní identifikátory do UI u prvků, které je nemají (zejména navigace a tlačítka v pokladně), a ověřit selektory u dalších prvků.

**Automatizujeme:**
- hlavní nákupní cestu (výběr produktu → košík → pokladna až k výběru platby; (dokončení objednávky až po zprovoznění platební metody)
- přidání, odebrání produktu z košíku
- výpočty cen, slev a přepočet měn
- přihlášení a registraci
- základní vyhledávání a navigaci katalogem

**Neautomatizujeme (zatím):**
- vzhled a rozložení stránek, vizuální detaily - lépe otestovat manuálně/exploratory
- obsah a překlady - demo data jsou smíšená, ukázkový text
- okrajové funkce (seznam přání, odběr novinek, kontaktujte nás, historie objednávek, filtr) - nízké riziko
- přepnutí jazyka - lépe manuálně/exploratory
- platba - momentálně není zprovozněno

#### 3. Na jaké úrovni testovat?

- **UI (E2E) úroveň:** několik hlavních uživatelských průchodů – nákup, přihlášení, vyhledání produktu, výpočty cen, slev a měn, detail produktu
- **API / integrační úroveň:** kontrola, že API zdroje, ze kterých čteme očekávané hodnoty (ceny, slevy, kurzy měn, sklad), jsou dostupné a vrací očekávaný formát. Správnost cen a měn ověřují UI testy proti hodnotám z API.
- **Unit testy:** není přístup ke kódu aplikace, proto prozatím neřešíme
- **Manuální a explorativní testování:** jazyk, obsah, vzhled, použitelnost, nové nebo nejasné funkce
- **Další vrstvy** - accessibility, performance, security, vizuální regrese - na vyžádání, mimo první verzi strategie

#### 4. Jak často mají testy běžet?
- **PR** - do repozitáře aplikace nemáme přístup ani informace o jeho CI/CD, takže spouštění testů při každém PR do repozitáře aplikace zatím neřešíme. PR do testovacího repozitáře kontroluje jeho vlastní CI (viz Návrh CI/CD zapojení).
- **Smoke sada** - po každém nasazení na testovací prostředí, několik nejdůležitějších UI a API kontrol, v řádu několika minut 
- **Noční regrese:** širší sada – více kombinací cen a měn, vyhledávání, varianty produktů, další E2E scénáře
- **Release ověření:** před vydáním verze spuštění celé automatizované sady proti testovací instanci (jediné dostupné prostředí), doplněné manuálním a explorativním testováním. Produkční prostředí tato strategie neověřuje.

#### 5. Jak poznáme, že automatizace funguje?

Nebudeme sledovat jen počet testů nebo pass rate. Sledujeme:

| Oblast | Konkrétní metriky |
|---|---|
| Rychlost zpětné vazby | Délka běhu smoke testů je kratší než 15 min. Výsledky noční regrese jsou k dispozici do 7:00 ráno v alespoň 95 % nocí. |
| Pokrytí důležitých rizik | 5 klíčových rizikových oblastí (nákupní proces, výpočty cen, slev a přepočet měn, přihlášení a registrace, vyhledávání a katalog, detail produktu) má automatizovaný scénář v smoke nebo regresi. Cíl: 4 z 5 nyní, 5 z 5 po zprovoznění platby. |
| Stabilita a důvěryhodnost | Flaky testy tvoří méně než 2 % běhů za posledních 20 běhů. Alespoň 90 % selhání je způsobeno skutečnou chybou aplikace; méně než 10 % chybou testu, dat nebo prostředí. |
| Náklady na údržbu | Čas strávený údržbou testů je max. 3 hodiny týdně. Méně než 5 % testů se rozbije opakovaně (3× a víc za měsíc). |
| Použitelnost pro rozhodování | Každé selhání je analyzováno QA do 1 pracovního dne. Report obsahuje u každého selhání screenshot, chybovou hlášku a video. Pád smoke testu blokuje release. Potvrzená chyba aplikace se zakládá jako bug report v GitHub Issues testovacího repozitáře (štítek `bug`), dokud nebude k dispozici tracker vývojového týmu. |

Počet testů, procento zautomatizovaných test casů jen jako doplňkové údaje.

### Část 3: Výběr klíčových oblastí k automatizaci

| # | Riziková oblast | Reprezentativní scénář | Priorita | Proč automatizovat | Automatizovat? / předpoklady | Úroveň testu | Frekvence běhu |
|---|---|---|---|---|---|---|---|
| 1 | Nákupní proces (košík a objednávka) | Zákazník přidá produkt do košíku a projde pokladnou (osobní údaje, adresa, doprava) až k výběru platby | 1 | Kritický byznys scénář – chyba znamená, že zákazník nemůže nakoupit; pomáhá byznysu i celému týmu, protože blokuje release | Ano, částečně. Dokončení objednávky zatím není možné – v pokladně chybí platební metoda. Předpoklady: zprovoznit testovací platební metodu (např. offline platbu) nebo mock/sandbox; testovací data a úklid objednávek | E2E | Smoke sada; širší kombinace v noční regresi (do kroku platby); plný průchod až po zprovoznění platby |
| 2 | Cena, slevy a měna | Cena produktu se slevou −20 % se správně zobrazí a přepočítá při přepnutí měny | 1 | Chybná cena přímo poškozuje zákazníka i byznys | Ano. Předpoklady: očekávané ceny a kurzy čteme přes API (read), nebo z pevných dat (chybí specifikace) | E2E + API | Smoke sada; širší kombinace v noční regresi - více produktů s různou cenou, více různých měn (data-driven) |
| 3 | Přihlášení a registrace | Registrovaný zákazník se úspěšně přihlásí do svého účtu | 2 | Bez účtu nelze využít historii objednávek, sledování dobropisů, předvyplnění údajů a wishlist; chyba blokuje část uživatelů | Ano. Předpoklady: testovací uživatelé se vytvářejí registrací v UI (API klíč neumožňuje zápis); úklid zatím není možný| E2E | Smoke sada (1 test); širší kombinace v noční regresi - negativní testy |
| 4 | Vyhledávání a katalog | Vyhledání produktu podle názvu zobrazí správný produkt a lze ho otevřít | 3 | Zákazník musí produkt najít; často používaná funkce | Ano. Předpoklad: stabilní testovací produkty (demo data se nesmí často měnit) | E2E | Noční regrese |
| 5 | Detail produktu a varianty | Výběr velikosti a barvy produktu přidá do košíku správnou variantu | 3 | Chyba varianty znamená špatnou objednávku; navazuje na nákupní proces | Ano, částečně. Předpoklady:  skladovou dostupnost ověříme přes API (read), stabilní selektory variant | E2E | Noční regrese |



## Návrh základní struktury test automation frameworku

### Část 1: Struktura projektu a rozdělení odpovědností
Projekt musí dodržovat následující strukturu:

```
├── cypress/
│   ├── e2e/
│   │   ├── api/
│   │   └── ui/
│   ├── pages/
│   ├── steps/     # zavádí se až při opakování v ≥3 testech
│   ├── fixtures/
│   ├── data/
│   ├── clients/
│   ├── utils/
│   └── support/
│       └── e2e.ts
├── .github/
│   └── workflows/
├── node_modules/        # vzniká po npm install, není v gitu
├── allure-results/      # výsledky testů pro Allure, není v gitu
├── allure-report/       # vygenerovaný report, není v gitu
├── .allure/             # historie Allure (history.jsonl), není v gitu
├── run-summary.json     # souhrn posledního běhu z hooku after:spec, není v gitu
├── flaky-stats.json     # podíl flaky a kandidáti do karantény z nočního běhu, není v gitu
├── cypress.config.ts
├── allurerc.mjs
├── eslint.config.mjs
├── package.json
├── package-lock.json
├── tsconfig.json
├── .env
├── .env.example
├── .gitignore
└── README.md
```

Co patří do jednotlivých složek/souborů:

Tests 
- `cypress/e2e` obsahuje všechny testy (spec soubory `*.cy.ts`), `cypress/e2e/ui` testy na UI úrovni, `cypress/e2e/api` testy na API úrovni. Jednotlivé testy obsahují kroky, asserty, tagy pro CI/CD a vstupy a využívají fixtures.

Pages 
- složka obsahující page objekty rozdělené dle názvu jednotlivých stránek (např. Home page) a komponent stránek (např. Záhlaví)
- jednotlivé page objekty obsahují lokátory prvků stránek a funkce pro práci s nimi (kliknutí, vyplnění pole atd.), čekání na načtení stránky. Akční metody vracejí `this` (uživatel zůstává na stejné stránce) nebo nový page objekt (akce vede na jinou stránku).
- neobsahuje asserty, testovací data, rozhodnutí, jaký byznys scénář je důležitý
- selektory jsou definované v konstruktoru jako `private readonly` řetězce (např. `this.emailInput = '#login-form #field-email'`) a metody je používají přes `cy.get(this.emailInput)`. V konstruktoru se prvky nehledají: `cy.get` v konstruktoru ani uložený výsledek `cy.get` se nepoužívá, protože by se příkaz zařadil do fronty před otevřením stránky a po načtení stránky by ukazoval na neexistující prvek. Nepoužívá se ani obalová funkce typu `customElement(...)`.
- komponenty stránky (např. `header`, `customerForm`) se vytvářejí také v konstruktoru jako `readonly` pole
- `cy.intercept` s aliasem patří do konstruktoru jen u stránek, které volají API (XHR/fetch) a test na ně potřebuje čekat; stránky s klasickým odesláním formuláře ho nemají

Steps
- složka obsahující soubory pro opakované kroky, které nic neověřují

Clients 
- složka obsahující jednotlivé API klienty rozdělené dle endpointů
- každý API klient obsahuje adresy API endpointů, autentizaci a formát dat

Data 
- složka obsahující data sety ve formátu json

Fixtures 
- TypeScript soubory pro nastavení výchozího stavu aplikace před testem (např. přihlášený zákazník, naplněný košík), importují se přímo. Nejde o Cypress fixtures (JSON data načítaná přes `cy.fixture()`), ty se v projektu nepoužívají. JSON data jsou ve složce `data/`.

Utils
- soubor obsahující obecné funkce, které se opakují na více místech v projektu

Support 
- `cypress/support/e2e.ts` registruje pluginy (`@cypress/grep`, Allure integrace pro Cypress) a globální nastavení. Neobsahuje testy ani page objekty.

Cypress Config
- nastavení Cypressu (timeouty, retry, prohlížeč, `specPattern: 'cypress/e2e/**/*.cy.ts'`, `supportFile: 'cypress/support/e2e.ts'`) a hodnoty prostředí (`baseUrl`, `expose.apiUrl`, `expose.language`) jsou v `cypress.config.ts` v kořeni. Veřejné hodnoty jsou v `expose` (čtou se přes `Cypress.expose(...)`), citlivé hodnoty (API klíč, přihlašovací údaje) jen v `env` (čtou se přes `cy.env([...], { log: false })`)

allurerc.mjs
- konfigurace Allure Report 3 (`output: './allure-report'`, `historyPath: './.allure/history.jsonl'`)

package.json, package-lock.json
- závislosti s pevnými verzemi, pole `engines` s verzí Node.js; `package-lock.json` je v gitu a CI používá `npm ci`

tsconfig.json, eslint.config.mjs
- nastavení TypeScriptu (`strict`, `resolveJsonModule` pro import JSON z `data/`) a pravidla linteru

.github/workflows
- workflow soubory `pr-checks.yml`, `smoke.yml`, `nightly.yml`, `release.yml`

.env.example
- názvy proměnných prostředí bez hodnot, je v gitu

.env 
- soubor obsahující přihlašovací údaje, API klíč

.gitignore 
- seznam souborů a složek, které nepatří do gitu (zejména .env, test results, reports, node modules)

README
- informace o projektu, pravidla pro tým, spuštění testů

### Část 2: Konkrétní prvky frameworku

#### Page objekty: 
- LoginPage: getTitle(), typeEmail(email), typePassword(password), clickLogin(), login(email, password), clickForgotPassword(), clickCreateAccount(), getErrorMessage()

- RegistrationPage: getTitle(), register(customer), clickSave()

- IdentityPage: open(), customerForm (stránka „Osobní údaje“ přihlášeného zákazníka; slouží k ověření přihlášení a registrace přes čtecí metody CustomerFormComponent)

- HomePage: open(), getTitle(), getProductTitles(), clickProduct(productTitle)

- SearchResultsPage: getTitle(), getProductTitles(), getNumberOfResults(), clickProduct(productTitle)

- ProductDetailPage: getTitle(), selectSize(size), selectColor(color), selectDimension(dimension), setQuantity(quantity), addToCart(), getPrice(), getRegularPrice(), getDiscountPercent()

- ShoppingCartPage: getTitle(), getProductTitles(), getQuantity(productId), getDimension(productId), getItemPrice(productId), getItemTotal(productId), getSubtotal(), getShippingPrice(), getTotalPrice(), getCartItemCount(), setQuantity(productId, quantity), removeProduct(productId), clickProceedToCheckout(), clickContinueShopping() (řádek košíku se hledá podle ID produktu – atribut `data-id-product`, ne podle názvu produktu, který je text a může se lišit podle jazyka)

- PersonalInformationPage: getTitle(), fillPersonalData(customer), clickContinue()

- AddressPage: getTitle(), selectCountry(country), selectState(state), typeCompany(company), typeAddress(address), typeAddressComplement(complement), typePostalCode(postalCode), typeCity(city), typePhone(phone), setUseForInvoice(checked), fillAddress(address), clickContinue()

- ShippingMethodPage: getTitle(), selectShippingMethod(method), getShippingPrice(), clickContinue()

- PaymentPage: getTitle(), getTotalPrice(), getNoPaymentMethodMessage()

#### Sdílené komponenty: 
- HeaderComponent: selectLanguage(language), getSelectedLanguage(), selectCurrency(currency), getSelectedCurrency(), clickSignIn(), clickCart(), getCartItemCount(), clickClothesCategory(), clickAccessoriesCategory(), clickArtCategory(), searchFor(query)

- ShoppingCartModalComponent: getTitle(), getProductTitle(), getProductPrice(), getSize(), getColor(), getDimension(), getQuantity(), getCartItemCount(), getSubtotal(), getShippingPrice(), getTotalPrice(), clickProceedToCheckout(), clickContinueShopping()

- CustomerFormComponent: selectSocialTitle(title), typeFirstName(firstName), typeLastName(lastName), typeEmail(email), typePassword(password), typeBirthdate(birthdate), setPartnersOffer(checked), acceptTermsAndConditions(), acceptDataPrivacy(), setNewsletter(checked), fill(customer), getSocialTitle(), getFirstName(), getLastName(), getEmail(), getBirthdate()

#### Data: 
user-data.json, product-data.json, product-detail-data.json, currency-data.json, discount-data.json, checkout-data.json

#### Fixtures: 
newCustomerFixture, productInCartFixture, checkoutReadyFixture, configuredEnvironmentFixture (currency, language)

- `checkoutReadyFixture`: nepřihlášený zákazník (host) s produktem v košíku; osobní údaje a adresu vyplňuje test.

| Riziková oblast | Page objekty / komponenty | Data | Fixtures |
|---|---|---|---|
| 1. Nákupní proces | ShoppingCartPage, PersonalInformationPage, AddressPage, ShippingMethodPage, PaymentPage | checkout-data.json | checkoutReadyFixture |
| 2. Cena, slevy a měna | ProductDetailPage, ShoppingCartPage, HeaderComponent | currency-data.json, discount-data.json | configuredEnvironmentFixture |
| 3. Přihlášení a registrace | LoginPage, RegistrationPage, IdentityPage, HeaderComponent, CustomerFormComponent | user-data.json | newCustomerFixture, configuredEnvironmentFixture |
| 4. Vyhledávání a katalog | HomePage, SearchResultsPage, HeaderComponent | product-data.json | – |
| 5. Detail produktu a varianty | ProductDetailPage, ShoppingCartPage | product-detail-data.json | productInCartFixture |

### Část 3: Data, konfigurace a credentials
Vstupy výpočtu ceny dostupné přes API (read) čteme z API: základní cenu, příplatek kombinace, kurz a přesnost měny, sklad. Sleva a sazba daně přes API dostupné nejsou (klíč nemá přístup ke zdrojům `specific_prices`, `taxes`, `tax_rule_groups`), proto jsou ručně ověřené v `discount-data.json`. Očekávanou výslednou cenu počítá test nezávisle (`calculateExpectedPrice()` v `utils/`): (základní cena + příplatek kombinace) × (1 + daň) × (1 − sleva) × kurz × množství, zaokrouhleno až na konci na přesnost měny. E-shop zaokrouhluje součet řádku košíku, ne cenu za kus (CZK 23,1352 × 2 = 46,27, ne 23,14 × 2 = 46,28).
Před spuštěním testů se bude využívat Fixtures a připravená data, kde to bude vhodné. Testy přihlášení, které účet nemění, používají vyhrazený účet; jeho e-mail a heslo jsou v secrets a test je čte přes `cy.env([...], { log: false })`. Přihlášení je u nich ověřované chování, proto se neschovává do fixture. Vyhrazený účet žádný test nemění, ani košík a adresy. Testy, které data mění nebo ověřují registraci, si zaregistrují nový účet s unikátním e-mailem (`newCustomerFixture`); průchod pokladnou probíhá jako host s unikátním e-mailem (`checkoutReadyFixture`).
Úklid není možný (API klíč je pouze pro čtení, bez přístupu do administrace), proto testy nespoléhají na úklid. Testy, které data mění, vytvářejí vlastní data s unikátními hodnotami. Testy, které data nemění, používají vyhrazený účet, takže na sdílené instanci nevznikají zbytečné účty.

K dispozici pouze 1 prostředí - testovací instance https://prestashop.tesena.com/

V souboru `cypress.config.ts` bude baseUrl, expose (apiUrl, language), timeouty a retry:
  - baseUrl: 'https://prestashop.tesena.com'
  - expose.apiUrl: 'https://prestashop.tesena.com/api'
  - expose.language: 'en' (výchozí jazyk testů)
  - defaultCommandTimeout: 10000
  - pageLoadTimeout: 30000
  - retries: { runMode: 1 v CI / 0 lokálně, openMode: 0 }
  - screenshotOnRunFailure: true
  - video: zapnuto jen v CI, videa specu bez selhání se po běhu mažou
  - prohlížeč: Chrome
  - viewportWidth: 1280
  - viewportHeight: 800 (jen desktop)

Přihlašovací údaje a API klíč se budou ukládat v .env souboru lokálně, který nebude součástí gitu. Pro běh v pipelině se budou používat přihlašovací údaje a API klíč ze secrets (na GitHubu).

Povinný obsah souboru .gitignore:
- .env
- .env.*
- !.env.example
- node_modules/
- allure-results/
- allure-report/
- .allure/
- run-summary.json
- flaky-stats.json
- cypress/screenshots/
- cypress/videos/

### Část 4: Základní pravidla pro tým
#### Naming conventions
##### Pojmenování testů
- Test by měl být pojmenovaný podle chování, které ověřuje (ne podle technického detailu implementace).
- Pokud jsou testy připraveny na základě manuálních testů v test management nástroji, tak uvádíme ID test case na začátek názvu testu v hranatých závorkách.
- Příklad testu - [TC-001] Login with invalid username and invalid password
##### Pojmenování page objektů a komponent
- Pojmenování podle části aplikace, kterou reprezentují (např. HomePage, LoginPage).
- Stránky končí `Page`, komponenty `Component` (např. HeaderComponent). Formát PascalCase (první písmeno velké).
##### Pojmenování souborů
- Malá písmena, více slov oddělených pomlčkou, s příponou podle typu (např. `product-detail.page.ts`, `currency-data.json`). Spec soubory mají příponu `.cy.ts` (např. `product-price.cy.ts`).
##### Pojmenování metod
- Používáme camel case formát, první písmeno je malé (např. addProductToCart())
##### Pojmenování fixtures
- Používáme camel case formát, první písmeno je malé (např. newCustomerFixture)
##### Typy v TypeScriptu
- Metody page objektů a komponent ani funkce fixtures nemají ručně psaný návratový typ (`typeEmail(email: string) {`, ne `typeEmail(email: string): this {`). TypeScript ho odvodí sám (`this`, nový page objekt, `Cypress.Chainable<...>`).
- Typy parametrů jsou povinné (`strict` v `tsconfig.json`), např. `email: string`, `customer: Customer`.
#### Selektory
V projektu chceme používat, co nejvíce stabilní lokátory
Pořadí priorit:
1. `data-testid` (až bude v aplikaci dostupný)
2. stabilní atributy `id`, `name`, `data-*` (např. `#field-firstname`, `[data-button-action="add-to-cart"]`)
3. role prvku s názvem, pouze pokud jazyk nastavuje `configuredEnvironmentFixture`
4. pokud prvek nemá žádný z výše uvedených lokátorů, použije se dočasně CSS selektor ze sémantické třídy v kontextu kontejneru s `id`. Takový selektor je jen v page objektu, zapíše se do seznamu v README a nahradí se `data-testid`, jakmile bude dostupný

Zakázáno: XPath, výběr podle pořadí (nth), generované CSS třídy, texty v jazyce aplikace a jazykově závislé URL (`/cs/kosik`).

Prvek bez stabilního lokátoru se zapíše do seznamu v README pro předání vývojářům.
#### Vrstva opakovaných kroků a assertions
- Tuto vrstvu zavádíme, až v případě kdy se nám stejné kroky opakují alespoň ve 3 testech či page objektech. V tom případě tyto kroky vytáhneme do samostatné vrstvy, složky /steps.
- Užitečným místem pro založení této vrstvy může být průchod pokladnou, který vede přes několik kroků (osobní údaje, adresa, doprava, platba, potvrzení). Jednotlivé kroky mají vlastní page objekty a opakovaný průchod se vytáhne do složky /steps jako funkce, kterou si zavolá samotný test.
- V této vrstvě se nic neověřuje, ověření vždy probíhá v samotném testu.
- Přihlášení nebo naplnění košíku jako předpoklad testu patří do fixture, ne do této vrstvy.
#### Flaky testy
- Pro přípravu dat před testem používáme fixtures.
- Úklid dat po testu není možný, proto test, který data mění, používá vlastní data (unikátní e-mail, vlastní účet). Test, který data nemění, může použít vyhrazený účet, ten žádný test nemění. Testy jsou nezávislé a opakovatelné.
- Potřebná data pro testy se ukládají do složky /data ve formátu JSON.
- Retry: lokálně 0, v CI 1. Test, který prošel až při opakování, se v reportu označí jako flaky.
- Data přes API připravit nelze, pro práci s API je pro testy uděleno pouze Read oprávnění. Data připravená přes databázi také nelze připravit, protože nemáme přístup k databázi.
- Testovací prostředí je sdílené; ostatní uživatelé mají pouze oprávnění ke čtení, takže by data neměli měnit. Přesto hodnoty počítané na serveru (cena, sleva, kurz, sklad) čteme z API a nespoléháme na pevně zapsané hodnoty.
- Test, který splní kritérium karantény (flaky alespoň 2× za posledních 10 běhů), se označí `@quarantine` a spouští se zvlášť. QA Automation Lead začne analyzovat příčinu do 2 pracovních dnů od nalezení.

#### Ownership testů
- Vlastníkem testů a návrhu test automation strategie je QA Automation Lead.
- Selhání analyzuje QA do 1 pracovního dne a určí kategorii příčiny: `app` (chyba aplikace), `test` (chyba nebo nestabilita testu), `data` (změna nebo nedostupnost testovacích dat), `env` (nedostupnost nebo chyba prostředí: instance, síť, CI). Zatřídění se zapíše do GitHub Issues testovacího repozitáře: každé analyzované selhání má issue se štítkem kategorie (`cause:app`, `cause:test`, `cause:data`, `cause:env`) a odkazem na běh; opakované selhání stejné příčiny se přidá jako komentář k existujícímu issue. U potvrzené chyby aplikace je issue zároveň bug report se štítkem `bug`.
- Pokud test opakovaně padá bez jasné produktové chyby, tak ho izoluje od ostatních testů a opraví.
- Autor testu odpovídá za jeho údržbu; každou změnu schvaluje alespoň jedna další osoba (code review).
- Do hlavní větve testovacího repozitáře se merguje jen přes pull request s úspěšnými kontrolami (lint, typy, smoke) a jedním schválením. Repozitář je soukromý na bezplatném účtu GitHub, kde ochranu větve (ruleset) nelze vynutit, proto se pravidlo zatím dodržuje ručně: merge až po úspěšných kontrolách `static-checks` a `smoke` a schválení. Po přechodu na placený plán se nastaví ruleset s těmito povinnými kontrolami a jedním schválením. Závislosti se aktualizují 1× měsíčně jako samostatný pull request ověřený smoke během.

#### Propojení s test management systémem
- Automatizované testy zatím nejsou napojeny na žádný test management nástroj.
- Po získání přístupu se ID test case uvede v názvu testu v hranatých závorkách (např. `[TC-001] ...`) a v tagu.

### Část 5:  Pravidla test designu

- Test ověřuje jedno chování (jednu akci uživatele a její výsledek). Delší průchod (např. celý nákup) je povolen jen jako E2E test označený `@e2e` a pojmenovaný podle celého průchodu.
- Ověření výsledku testu probíhá pouze v samotném testu (ne v page objects, fixtures, steps, utils).
- Page object nabízí akční metody ve Fluent stylu (vrací `this` nebo nový page objekt) a čtecí metody vracející hodnotu nebo prvek (např. `getCartItems()`, `getTotalPrice()`). Asserty nad čtecími metodami dělá test, řetěz akcí přeruší tam, kde ověřuje. Test nepíše selektory přímo.
- Každý test obsahuje alespoň jeden assert na konkrétní hodnotu (název, cena, varianta, množství, součet). Samotná viditelnost prvku, existence stránky nebo status 200 nestačí. API testy ověřují status, schéma a konkrétní hodnoty.
- Test nespoléhá na pořadí běhu ani na data zanechaná jiným testem. Musí projít samostatně i při paralelním běhu.
- Každý test, který data mění, si vytváří vlastní data (unikátní e-mail); jeden účet nepoužívají dva paralelní testy, které ho mění. Sdílený je pouze dataset určený ke čtení a vyhrazený zákaznický účet, který žádný test nemění.
- UI test ověřuje, co vidí zákazník (zobrazená cena, obsah košíku). API (read) ověřuje hodnoty počítané na serveru a slouží jako zdroj očekávaných hodnot pro UI test. Samostatný API test neopakuje UI scénář a stejná hodnota se neověřuje na obou úrovních. API se nepoužívá k přípravě dat (klíč je pouze pro čtení).



## Návrh CI/CD zapojení automatizovaných testů

### Část 1: Testovací sady
Testy jsou součástí CI/CD procesu a běží oproti aplikaci nasazené na testovacím prostředí `https://prestashop.tesena.com/`. Sady se v Cypressu vybírají tagy (`@cypress/grep`, např. `cypress run --expose grepTags=@smoke`). Používané tagy: `@smoke`, `@regression`, `@e2e`, `@quarantine`; test může mít víc tagů. Každý smoke test je zároveň `@regression`, takže noční regrese pokrývá i smoke scénáře. Tag `@e2e` označuje dlouhé průchody (např. celý nákup); není samostatná sada, tyto testy jsou zároveň označeny `@regression`. Testy s `@quarantine` se z ostatních sad vylučují.

| Testovací sada | Kdy běží | Pipeline | Blokuje? | Artefakty | Poznámka |
|---|---|---|---|---|---|
| PR checks | lokálně před commitem; v CI při každém PR do testovacího repozitáře | CI testovacího repozitáře | ano, merge | log | statické kontroly kódu testů (ESLint, kontrola typů) a smoke sada bez dlouhých průchodů (`@smoke` bez `@e2e`) |
| Smoke | spouští ručně QA pomocí `workflow_dispatch` (později přidáno vývojáři jako součást deployment pipeline po každém nasazení) | samostatná testovací pipeline (později deployment pipeline) | ano, nasazená verze nepostupuje k manuálnímu testování (zatím hlídá manuálně QA, pro deployment pipeline automaticky) | report, při selhání screenshot, video | tag `@smoke`, max. 15 min |
| Noční regrese | každou noc 2:20 UTC (`'20 2 * * *'`) | samostatná testovací pipeline | ne, kontrola | report, při selhání screenshot, video | tag `@regression` (včetně `@smoke` a `@e2e`), výsledky do 7:00 CET/CEST |
| Karanténa | součást noční regrese | samostatná testovací pipeline | ne, kontrola | report | tag `@quarantine`, nestabilní testy mimo ostatní sady |
| Release ověření | ručně (`workflow_dispatch`) | samostatná testovací pipeline | ano, vydání verze | report, při selhání screenshot, video | tag `@regression` (včetně `@smoke` a `@e2e`), doplněno manuálním a explorativním testováním |

#### Co sady obsahují a kdo sleduje výsledek
- **PR checks:** ESLint a kontrola typů (`tsc --noEmit`) a smoke sada bez `@e2e` (`npm run test:pr`) proti testovací instanci. Průchod pokladnou (`@e2e`) se v PR nespouští: každý běh zakládá na sdílené instanci hosta, kterého nejde uklidit. Pokladnu ověřuje smoke po nasazení a noční regrese. Výsledek sleduje QA autor testu.
- **Smoke:** průchod pokladnou až ke kroku platby (UI), cena produktu se slevou −20 % a přepočet při přepnutí měny (1 produkt, UI + API čtení), přihlášení registrovaného zákazníka (UI). Výsledek sleduje QA, selhání ohlásí notifikace s odkazem na běh.
- **Noční regrese:** všech 5 rizikových oblastí: nákupní proces s různými produkty a způsoby dopravy do kroku platby, cena a měna pro více produktů a měn (UI + API čtení), registrace nového zákazníka a negativní scénáře přihlášení, vyhledání produktu podle názvu, výběr varianty (velikost, barva). Výsledek sleduje QA ráno z reportu.
- **Karanténa:** testy označené jako nestabilní podle pravidel v Části 3. Sleduje QA Automation Lead.
- **Release ověření:** `@regression` (včetně `@smoke` a `@e2e`) a manuální a explorativní testování. Výsledek vyhodnocuje QA Automation Lead.

Před každým commitem testů probíhá lokálně statická kontrola (kontrola typů `tsc --noEmit` a linter). Stejné kontroly běží v CI při každém pull requestu do testovacího repozitáře a jejich úspěšný průchod je podmínkou merge. Po commitu následuje code review ze strany jiného QA automation testera.
Repozitář obsahuje soubor `eslint.config.mjs` s pravidly pro TypeScript a Cypress (`eslint-plugin-cypress`, `eslint-plugin-mocha`):
- zákaz pevného čekání, `cy.wait(<číslo>)` (`cypress/no-unnecessary-waiting`)
- zákaz vynucených akcí, `{ force: true }` (`cypress/no-force`)
- zákaz async/await v testech (`cypress/no-async-tests`)
- zákaz zaměřených testů, `.only` (`mocha/no-exclusive-tests`)
- zákaz přeskočených testů, `.skip`, `xit`, `this.skip()` (`mocha/no-pending-tests`); nestabilní test se místo toho označí `@quarantine`

Po úspěšných statických kontrolách se při každém pull requestu spustí smoke sada bez `@e2e`. Důvod: změna page objectu, fixture nebo selektoru projde lintem i kontrolou typů, ale může rozbít test; bez spuštění by se to zjistilo až po nasazení nebo v noční regresi. Výjimkou je průchod pokladnou (`@e2e`): zakládá hosta, kterého nejde uklidit, proto se v PR nespouští a změna pokladny se ověří v noční regresi (nebo ručním spuštěním specu `checkout.cy.ts`).

### Část 2: Umístění testů a pipeline
- **Všechny E2E i API testy jsou v samostatném testovacím repozitáři.** Do repozitáře aplikace nemáme přístup a testy mají vlastní životní cyklus (verze testů, code review, spouštění proti libovolnému prostředí).
- **Smoke sada** má běžet v deployment pipeline aplikace jako poslední krok po nasazení. Důvod: zpětná vazba hned po nasazení a možnost zastavit postup nasazené verze. Kód zůstává v testovacím repozitáři; deployment pipeline ho vyvolá a předá mu prostředí a verzi aplikace. Do zavedení tohoto kroku vývojovým týmem ji QA spouští ručně (`workflow_dispatch`).
- **Noční regrese a release ověření** běží v samostatné testovací pipeline. Důvod: trvají déle, nepatří do nasazení a spouštějí se pravidelně v noci.
- **PR checks** (statické kontroly a smoke sada bez `@e2e`) běží v CI testovacího repozitáře při každém pull requestu.

Prostředí je jedno, jeho adresy jsou v `cypress.config.ts` a v případě potřeby je lze v pipelině přepsat proměnnou prostředí s prefixem `CYPRESS_`. Citlivé hodnoty jsou v GitHub Secrets:

```yaml
CYPRESS_API_KEY: ${{ secrets.API_KEY }}                      # klíč pouze pro čtení
CYPRESS_CUSTOMER_PASSWORD: ${{ secrets.CUSTOMER_PASSWORD }}  # heslo vyhrazeného zákaznického účtu
CYPRESS_CUSTOMER_EMAIL: ${{ secrets.CUSTOMER_EMAIL }}        # vyhrazený zákaznický účet
TEAMS_WEBHOOK_URL: ${{ secrets.TEAMS_WEBHOOK_URL }}             # oznámení do Teams
```

E-mail i heslo nově registrovaných zákazníků (`newCustomerFixture`) se generují náhodně při běhu a nejsou secrets; heslo není shodné s heslem vyhrazeného účtu. Vyhrazený účet se založí jednou ručně přes registraci v UI.

Název běhu obsahuje sadu, prostředí a verzi testované aplikace, pokud je známa. Při automatickém spuštění ji předá deployment pipeline, při ručním spuštění ji zadá QA jako nepovinný vstup (jinak „neznámá“). Verzi aplikace zatím z instance zjistit nelze.

### Část 3: Práce s flaky testy
- **Retry:** v Cypressu je nastaveno `retries: { runMode: 1 v CI / 0 lokálně, openMode: 0 }`. V pipelině se test při pádu spustí ještě jednou. Pokud při druhém pokusu projde, je flaky. Cypress sám testy jako flaky neoznačuje, proto je označí skript v `after:spec` hooku (`cypress.config.ts`), který z výsledků vybere testy, které prošly s více než jedním pokusem, vypíše je do souhrnu běhu (job summary v GitHub Actions) a uloží souhrn všech testů (název, výsledek, počet pokusů, příznak flaky, doba) do `run-summary.json` v kořeni projektu, nahrávaného jako artefakt. Z posledních 20 souhrnů nočních běhů se počítá poměr flaky testů a kritérium karantény: krok `Compute flaky rate` v `nightly.yml` stáhne `run-summary.json` z artefaktů předchozích nočních běhů a skript `cypress/utils/flaky-stats.ts` spočítá podíl flaky provedení testů ze všech provedení za posledních 20 běhů (limit pod 2 %) a testy flaky alespoň 2× za posledních 10 běhů (kandidáti do karantény). Výsledek se zapíše do job summary a do `flaky-stats.json` v artefaktu nočního běhu; při dosažení limitu nebo s kandidátem do karantény běh vypíše varování, ale neselže. Allure Report s historií navíc u testů zobrazuje označení flaky a retried.
- **Kdo analyzuje:** příčinu flaky testu analyzuje QA Automation Lead do 2 pracovních dnů od nalezení.
- **Karanténa:** test se přesune do karantény pomocí tagu `@quarantine`, pokud byl za posledních 10 běhů sady, označen jako flaky alespoň 2×. U smoke testu se nejdřív opraví příčina, aby nezmizelo pokrytí kritického scénáře. Z běžných sad se vylučuje inverzním tagem, v karanténě běží v samostatném nezablokujícím jobu v noční regresi.
- **Návrat zpět:** po opravě příčiny a 10 úspěšných bězích za sebou bez retry.
- **Oprava, přesun, odstranění:** pokud už nepokrývá relevantní riziko, je duplicitní nebo funkce v aplikaci neexistuje, test se odstraní. Pokud je nestabilní, protože je příliš dlouhý nebo závislý na proměnlivých datech, přesune se ze smoke do regrese. Pokud byl označen jako flaky více než 3×, zváží se jeho odstranění.
- **Evidence:** každý flaky test je zdokumentován se štítkem `flaky` (datum a čas nálezu, příčina, kdo řešil).

### Část 4: Výkon a paralelizace
- Paralelizace se zatím nevyužívá, ale počítá se s ní. Cypress nemá workery uvnitř jednoho běhu: paralelizace znamená rozdělit spec soubory mezi více jobů v GitHub Actions (matrix); výsledky z jobů se před generováním reportu sloučí, `allure generate` umí spojit víc adresářů s výsledky. Nejdřív se paralelizuje noční regrese (nezávislé spec soubory), smoke zůstává sekvenční kvůli krátké době běhu. Začne se na 2 jobech a počet se zvyšuje, jen pokud se nezhorší flaky rate a doba běhu.
- **Izolace dat:** testy musejí být na sobě nezávislé, nemění sdílená data (produkty, ceny). Vytvářejí jen vlastní data (účet, košík) s unikátními hodnotami (např. e-mail s časovou značkou). Jeden účet nepoužívají současně dva testy, které ho mění; vyhrazený účet žádný test nemění, takže ho smí číst paralelně víc testů.
- **Sdílená instance:** víc jobů zvyšuje zátěž sdílené instance, proto se počet jobů zvyšuje opatrně.
- **Monitoring:** před zavedením paralelizace bude potřeba začít s monitoringem kapacity - zejména vytížení CPU, spotřebu paměti, využití disku. Také sledujeme dobu běhu každé sady, čekání ve frontě, spotřeba minut, míra selhání a flaky rate.
- **Artefakty jen při selhání:** screenshoty (Cypress je pořizuje při selhání) a videa. Video je od Cypressu ve výchozím stavu vypnuté, v CI se zapne a v `after:spec` hooku se video specu bez selhání smaže.

### Část 5: Reporting a artefakty
Každý dokončený běh testů má artefakty uložené v GitHub Actions, kde jsou dostupné QA a vývojářům. Nahrávají se pomocí `upload-artifact`. Report se ukládá vždy, screenshoty a videa jen při selhání. V GitHubu je u běhu vidět větev, commit testů, prostředí, kdo běh spustil a jestli souvisel s nasazením, noční regresí nebo releasem.

Každý artefakt obsahuje:
- report s výsledky všech testů
- informace o prostředí, buildu a commitu

Při neúspěchu testů navíc obsahuje:
- screenshot při selhání
- video z běhu testů

Do artefaktů se neukládají hesla ani API klíč.


## Návrh reporting strategie

### Část 1: Reporting pro typy běhů

| Typ běhu | Report / dashboard | Artefakty a kam | Přístup | Retence | Notifikace | Triage | Kde nastaveno |
|---|---|---|---|---|---|---|---|
| Smoke | Allure Report 3 (HTML) + souhrn běhu v GitHub Actions | report vždy; při selhání screenshot a video; GitHub Actions Artifacts | QA a vývojáři | 30 dní | Teams (QA + Devs kanál) | QA do 1 pracovního dne; flaky testy QA Automation Lead do 2 pracovních dnů | `smoke.yml`, `cypress.config.ts` |
| Noční regrese | Allure Report 3 (HTML) + souhrn běhu v GitHub Actions | report vždy; při selhání screenshot a video; GitHub Actions Artifacts | QA a vývojáři | 30 dní | Teams (QA kanál) | QA ráno z reportu, do 1 pracovního dne; flaky testy QA Automation Lead do 2 pracovních dnů | `nightly.yml`, `cypress.config.ts` |
| Release ověření | Allure Report 3 (HTML) + souhrn běhu v GitHub Actions | report vždy; při selhání screenshot a video; GitHub Actions Artifacts | QA a vývojáři; release manažer dostává souhrn v Teams | 30 dní | Teams (Release kanál) | QA Automation Lead | `release.yml` |

#### Kde je které pravidlo nastaveno:

| Pravidlo | Kde je nastaveno |
|---|---|
| Reporter (Allure) | `cypress.config.ts` a `cypress/support/e2e.ts`: registrace Allure integrace pro Cypress; výsledky se ukládají do `allure-results/`; k selhání se přiloží screenshot a video (nastavení integrace se ověří při implementaci) |
| Historie a trendy | `historyPath` je nastaveno v `allurerc.mjs`; soubor historie se mezi běhy obnovuje a ukládá pomocí `actions/cache` jen ve workflow `nightly.yml` (obnovení posledního, uložení nového po každém běhu), smoke a release ověření historii nepoužívají |
| Screenshoty a videa | `cypress.config.ts`|
| Generování reportu | krok `npx allure generate allure-results -o allure-report` po testech (`if: always()`); report se otevře příkazem `npx allure open allure-report` |
| Ukládání artefaktů | krok `actions/upload-artifact` ve workflow: `if: always()` pro `allure-report` a `run-summary.json`, `if: failure()` pro screenshoty a videa |
| Retence | `retention-days: 30` v kroku `upload-artifact` |
| Notifikace | webhook URL z kanálu v Teams se uloží do GitHub Secrets (`TEAMS_WEBHOOK_URL`); krok na konci workflow smoke, nočního běhu a release ověření ji při selhání zavolá se zprávou (sada, odkaz na běh, počet selhání a flaky testů); souhrn pro release manažera se sestavuje ručně podle šablony v README. |

### Část 2: Metriky a dashboard

| Oblast | Konkrétní metriky | Otázka | Data | Zdroj | Kde se zobrazí | Kdo a kdy | Co se stane při překročení |
|---|---|---|---|---|---|---|---|
| Rychlost zpětné vazby | Délka běhu smoke testů je kratší než 15 min. Výsledky noční regrese jsou k dispozici do 7:00 ráno v alespoň 95 % nocí. | Dostáváme zpětnou vazbu dost rychle? | doba běhu smoke sady; čas dokončení nočního běhu | GitHub Actions (doba běhu a čas dokončení) | seznam běhů v GitHub Actions, Allure Report | QA každé ráno (doběhl noční běh včas); QA Automation Lead 1× týdně | Smoke > 15 min ve 2 bězích po sobě: review smoke sady, pomalé testy do regrese. Noční běh po 7:00: analýza příčiny |
| Pokrytí důležitých rizik | 5 klíčových rizikových oblastí (nákupní proces, výpočty cen, slev a přepočet měn, přihlášení a registrace, vyhledávání a katalog, detail produktu) má automatizovaný scénář v smoke nebo regresi. Cíl: 4 z 5 nyní, 5 z 5 po zprovoznění platby. | Pokrýváme všech 5 rizikových oblastí? | seznam testů podle oblastí a sady | spec soubory v repozitáři| README | QA Automation Lead při každé změně sady a 1× měsíčně | Oblast bez automatizovaného scénáře: doplnění scénáře podle priority. |
| Stabilita a důvěryhodnost | Flaky testy tvoří méně než 2 % běhů za posledních 20 běhů. Alespoň 90 % selhání je způsobeno skutečnou chybou aplikace; méně než 10 % chybou testu, dat nebo prostředí. | Můžeme výsledkům automatizace věřit? | výsledek a počet pokusů u každého testu | `run-summary.json` a `flaky-stats.json` (artefakt nočního běhu), GitHub Issues (štítky `flaky`, `cause:*`) | job summary v GitHub Actions, Allure Report (trendy a označení flaky), GitHub Issues | QA Automation Lead: flaky test do 2 pracovních dnů od nalezení; poměr příčin 1× měsíčně ze štítků `cause:*` | Flaky test: karanténa (`@quarantine`) |
| Náklady na údržbu | Čas strávený údržbou testů je max. 3 hodiny týdně. Méně než 5 % testů se rozbije opakovaně (3× a víc za měsíc). | Nestojí údržba víc času, než automatizace ušetří? | hodiny na údržbu testů | GitHub Projects | GitHub Projects (ruční záznam hodin u úkolů údržby, součet za týden) | QA Automation Lead 1× měsíčně | Analýza nejčastěji se rozbíjejících testů a návrh úpravy (page objekty, stabilní selektory,..) |
| Použitelnost pro rozhodování | Každé selhání je analyzováno QA do 1 pracovního dne. Report obsahuje u každého selhání screenshot, chybovou hlášku a video. Pád smoke testu blokuje release. Potvrzená chyba aplikace se zakládá jako bug report v GitHub Issues testovacího repozitáře (štítek `bug`), dokud nebude k dispozici tracker vývojového týmu. | Pomáhá nám report rychle rozhodnout o další akci? | čas od selhání do zatřídění; štítek kategorie příčiny (`cause:*`) | GitHub Issues, artefakty běhu | GitHub Issues | QA Automation Lead 1× měsíčně | Zatřídění po 1 pracovním dni, doplnit chybějící informace v reportu |

**Dashboard:** testovací běhy se zobrazují v seznamu běhů GitHub Actions a v Allure Reportu (výsledky, historie a trendy nočních běhů, označení flaky testů). Metriky, které Cypress ani Allure neměří (zatřídění příčin, údržba), se zobrazují v GitHub Issues a GitHub Projectu. Cypress Cloud se nepoužívá: bezplatný plán má limit 500 výsledků testů měsíčně a detekci flaky testů jen v placených plánech. Report generuje pipeline sama krokem `allure generate` a nahraje ho jako artefakt.

### Část 3: Citlivá data, přístup a stav aplikace

**Citlivá data v reportech a artefaktech.** 
- API klíč pro čtení (`CYPRESS_API_KEY`), e-mail a heslo vyhrazeného zákaznického účtu a URL webhooku do Teams (`TEAMS_WEBHOOK_URL`). 
- Mohou se objevit v:
  - logu pipeline,
  - v krocích a přílohách Allure Reportu (logy příkazů Cypressu, screenshoty)
  - na screenshotech a videích
  
  URL webhooku do Teams je uložena v GitHub Secrets (`TEAMS_WEBHOOK_URL`); v logu ji GitHub maskuje.

**Jak jsou citlivé.** 
- Nejcitlivější je API klíč, protože dává přístup k datům instance (jen čtení)
- Střední citlivost mají heslo vyhrazeného účtu (účet bez cenných dat, ale přístup do instance) a URL webhooku do Teams
- Nízkou citlivost mají heslo a osobní údaje nově registrovaných zákazníků: jsou fiktivní, jednorázové a generují se při běhu

**Jak citlivým údajům zabráníme**
- Hodnoty jsou jen v GitHub Secrets a do testů se předávají proměnnými prostředí, nikdy v kódu ani v konfiguraci.
- GitHub secrets v logu maskuje; hodnoty vzniklé za běhu maskujeme pomocí `::add-mask::`. Maskování se týká jen logu, ne souborů artefaktů (screenshoty, videa, reporty).
- `{ log: false }` skryje příkaz v command logu (a tím ve screenshotu a videu). U Allure Reportu se před zavedením ověří, že hodnoty skryté `{ log: false }` se neobjevují v krocích reportu; případně se logování příkazů v nastavení Allure integrace vypne. Ověří se také, že report nezobrazuje hodnoty proměnných prostředí.
- Screenshoty a videa se ukládají jen při selhání (video bez selhání se po běhu maže).
- Testy nikdy nepoužívají produkční přihlašovací údaje. Uniklý API klíč ale dovoluje číst data testovací instance, proto klíč dostane nejmenší oprávnění.

**Jak zajistíme, aby se k detailním artefaktům nedostal nikdo nepovolaný.** Repozitář je soukromý a přístup mají jen QA a vývojáři. Release manažer artefakty nepotřebuje, dostává jen souhrn v Teams. Artefakty se po retenci trvale smažou. Report ani dashboard nepublikujeme (ani na GitHub Pages).

**Co se dozví release manažer**
- Po release ověření dostane release manažer zprávu v Teams (Release kanál). Zprávu sestaví QA Automation Lead z Allure Reportu, souhrnu běhu a z GitHub Issues podle šablony v README; workflow pošle jen oznámení o selhání běhu. Manažer nepotřebuje přístup do repozitáře.
- Zpráva obsahuje: verzi aplikace, výsledek (pass / fail), počty úspěšných a neúspěšných testů, dobu běhu, seznam selhání s kategorií příčiny a sekci „Co není ověřeno“.

**Kritérium vydání:**
  - všechny testy pro oblasti priority 1 a 2 prošly
  - žádné selhání nezůstalo bez rozhodnutí; blokující chyba aplikace znamená „no-go“
  - selhání musí QA Automation Lead před rozhodnutím vyřešit nebo test znovu spustit
  - výsledek manuálního a explorativního testování je součástí souhrnu

  O vydání rozhoduje release manažer na doporučení QA Automation Lead.





