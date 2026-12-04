import userData from '../data/user-data.json';

export interface Customer {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

/**
 * Builds a customer that does not exist yet: a unique e-mail with a timestamp (accounts cannot be cleaned up)
 * and a random strong password (the shop requires a password strength score of at least 3).
 */
export function buildUniqueCustomer(): Customer {
  const { firstName, lastName, emailDomain } = userData.newCustomer;
  const uniqueSuffix = `${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  return {
    firstName,
    lastName,
    email: `qa.${uniqueSuffix}@${emailDomain}`,
    password: `Qa!${crypto.randomUUID()}`,
  };
}
