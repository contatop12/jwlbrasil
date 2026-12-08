import { $$ } from './util.ts';
export default (): void => $$('[data-print]').forEach((b) => b.addEventListener('click', () => print()));
