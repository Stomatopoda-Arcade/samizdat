import { Body, Screen, Title } from './kit';

/** Shown by sections whose feature is delivered in a later change. */
export function Placeholder({ title }: { title: string }) {
  return (
    <Screen>
      <Title>{title}</Title>
      <Body muted>This section is not available yet.</Body>
    </Screen>
  );
}
