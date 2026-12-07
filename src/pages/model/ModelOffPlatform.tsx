import ModelPageShell from '@/components/ModelPageShell';
import { MODEL_PAGES } from '@/lib/modelPages';

const page = MODEL_PAGES.find((p) => p.path === '/model/off-platform')!;

export default function ModelOffPlatform() {
  return <ModelPageShell icon={page.icon} title={page.title} subtitle={page.subtitle} />;
}
