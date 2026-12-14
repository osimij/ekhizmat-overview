import { Page, PageHeader } from './Page';

/** Temporary stand-in for a screen that has not been rebuilt from Figma yet. */
export function Placeholder({ title, figma }: { title: string; figma: string }) {
  return (
    <Page>
      <PageHeader title={title} subtitle={`Экран ещё не перенесён · Figma: ${figma}`} />
    </Page>
  );
}
