/**
 * Shared GET request to the PrestaShop Webservice API (the key is read-only: data cannot be created, changed or deleted).
 *
 * - The key comes from secrets via cy.env and is sent as Basic auth; the request is not logged (log: false),
 *   so neither the key nor the Authorization header gets into the command log, screenshots, videos or the Allure report.
 * - failOnStatusCode: false, because a failed cy.request prints the request headers (including Authorization)
 *   into the error message. The whole response is returned and the caller checks the status.
 * - JSON output; field types are not consistent in it (e.g. `"active": 1` vs `"active": "1"`), so numbers
 *   are normalised with Number() by the caller.
 */
export function webserviceGet<T>(resource: string, query: Record<string, string> = {}) {
  return cy.env(['API_KEY'], { log: false }).then(({ API_KEY }) =>
    cy.request<T>({
      method: 'GET',
      url: `${Cypress.expose('apiUrl')}/${resource}`,
      qs: { output_format: 'JSON', ...query },
      auth: { username: API_KEY, password: '' },
      failOnStatusCode: false,
      log: false,
    }),
  );
}

/**
 * Returns the body of a successful response; otherwise throws an error with the resource and status only
 * (no headers). Used where API values are inputs of a UI test; the API tests assert the status themselves.
 */
export function successBody<T>(response: Cypress.Response<T>, resource: string) {
  if (response.status !== 200) {
    throw new Error(`Webservice API GET ${resource} answered with status ${response.status}`);
  }
  return response.body;
}
