# Poučení z předchozích fází

Situace, na které jsme v projektu narazili, a jak je řešit. Projdi před psaním page objektu a při selhání testu.

## Stránka a selektory
| Situace | Co dělat |
|---|---|
| Akce spustí XHR, které překreslí formulář nebo stránku: výběr země v adrese, výběr dopravce, změna varianty produktu, odebrání z košíku | `cy.intercept` s aliasem v konstruktoru, `cy.wait('@alias')` hned po akci. Bez toho se další klik nebo psaní ztratí a test je nestabilní, i když jednou projde. |
| Akce nic nepřekreslí, pokud se hodnota nemění (např. země už je vybraná) | před akcí porovnat aktuální hodnotu a čekat na XHR jen při změně (`AddressPage.selectCountry`) |
| URL XHR obsahuje jazyk (`/en/…`, `/cs/…`) | matcher jen na stabilní část, např. `'**action=addressForm*'` |
| Text v UI má jinou velikost písmen než ve zdroji stránky | jde o CSS (title case); porovnávat id, ne texty |
| Produkt se v košíku nebo výsledcích hledá podle názvu | hledat podle `data-id-product` / id produktu, název je text v jazyce aplikace |
| Prvek má jen sémantické třídy | dočasný selektor v kontextu kontejneru s `id`, komentář v page objektu, řádek v README pro vývojáře |

## Ceny a data
| Situace | Co dělat |
|---|---|
| Součet řádku košíku | e-shop zaokrouhluje až součet řádku: `round(nezaokrouhlená cena za kus × množství)` (23,1352 × 2 = 46,27, ne 46,28) |
| Celková cena košíku s více produkty | zaokrouhluje se jednou z nezaokrouhlených cen; může se lišit od součtu zaokrouhlených řádků o 0,01 |
| Produkt bez kombinací | `id_default_combination` chybí nebo je 0: příplatek 0, `combinations` nevolat |
| Sleva, DPH, cena dopravy | klíč k nim nemá přístup (401): ručně ověřené hodnoty v `cypress/data/`, ověřuje uživatelka |
| Kurz měny | nikdy pevně v datech, číst z API těsně před výpočtem |

## Běh testů a prostředí
| Situace | Příčina a postup |
|---|---|
| Cypress ztratí spojení s Chrome a běh skončí | problém prostředí (`cause:env`), ne testu: spec spustit znovu |
| `cy.request` v CI: `no auth mechanism defined` | prázdný secret (špatný název v GitHub Secrets), ne chyba testu |
| `cy.visit` v CI: `403 Forbidden` hned na začátku | instance blokuje runner, ne chyba testu (`cause:env`) |
| Instance je pomalá (sonda i desítky sekund) | nezvyšovat timeouty naslepo; najít, na co se má čekat (XHR, prvek) |
| Test prošel jednou, podruhé ne, příčina neznámá | nemazat, nepřeskakovat; popsat zjištění a navrhnout karanténu (`@quarantine`, issue `flaky`, záznam v README). Rozhoduje uživatelka. |

## Styl kódu, který uživatelka vyžádala
- Žádné ručně psané návratové typy u metod page objektů a fixtures.
- Výpočty s rozepsanými poli místo `...spread` (čitelnost).
- Test jako fluent řetěz page objektů, přerušený jen kvůli assertu.
- Vysvětlení technických detailů patří do komentáře v kódu, README má být krátké.
