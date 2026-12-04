// Global setup loaded before every spec: plugin registration only (no tests, no page objects).
import { register as registerCypressGrep } from '@cypress/grep';
import 'allure-cypress';

registerCypressGrep();
