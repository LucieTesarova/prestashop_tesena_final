import {
  combinationList,
  CombinationsClient,
  findCombinationId,
  optionValueIds,
} from '../../clients/combinations.client';
import { StockAvailablesClient, stockList } from '../../clients/stock-availables.client';
import productDetailData from '../../data/product-detail-data.json';

// API resources the UI variant test reads its inputs from: availability and format.
// Adding the variant to the cart is verified in the UI test, not here.
const { productId, variants } = productDetailData;

function sortedIds(ids: number[]) {
  return [...ids].sort((a, b) => a - b).join(',');
}

describe('Webservice API variant resources', () => {
  it(`Combinations resource returns the tested variants of product ${productId}`, { tags: '@regression' }, () => {
    new CombinationsClient().getProductCombinations(productId).then(({ status, body }) => {
      expect(status, 'status').to.equal(200);
      const combinations = combinationList(body);
      expect(combinations.length, 'number of combinations').to.be.greaterThan(0);
      combinations.forEach((combination) => {
        expect(Number(combination.id_product), `product of combination ${combination.id}`).to.equal(productId);
      });

      variants.forEach(({ label, sizeId, colorId }) => {
        const matching = combinations.filter(
          (combination) => optionValueIds(combination).join(',') === sortedIds([sizeId, colorId]),
        );
        expect(matching, `combinations with attribute values of ${label}`).to.have.length(1);
      });
    });
  });

  it(
    `Stock availables resource returns the stock quantity of the tested variants of product ${productId}`,
    { tags: '@regression' },
    () => {
      variants.forEach(({ label, sizeId, colorId }) => {
        findCombinationId(productId, [sizeId, colorId]).then((combinationId) => {
          new StockAvailablesClient().getStock(productId, combinationId).then(({ status, body }) => {
            expect(status, 'status').to.equal(200);
            const records = stockList(body);
            expect(records, `stock records of ${label}`).to.have.length(1);
            expect(Number(records[0].id_product_attribute), `combination of ${label}`).to.equal(combinationId);
            const quantity = Number(records[0].quantity);
            expect(Number.isInteger(quantity), `stock quantity of ${label} is a whole number`).to.equal(true);
          });
        });
      });
    },
  );
});
