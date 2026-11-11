// Real answers from both HR backends, saved by contract/test_webapp_contract.py (made-up demo company "hrdemo").
// Screen tests run once per backend, so the app is proven against the ERP's HR and the standalone HR alike.
const files = import.meta.glob('./fixtures/*/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;

export const BACKENDS = [...new Set(Object.keys(files).map((k) => k.split('/')[2]))].sort();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function fixtures(backend: string): Record<string, any> {
  const out: Record<string, unknown> = {};
  for (const [path, data] of Object.entries(files)) {
    const [, , b, name] = path.split('/');
    if (b === backend) out[name.replace(/\.json$/, '')] = structuredClone(data);
  }
  return out;
}
