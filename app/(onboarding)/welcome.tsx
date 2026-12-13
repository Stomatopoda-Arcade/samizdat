import { useRouter } from 'expo-router';

import { Body, Button, Screen, Title } from '@/ui/kit';

export default function Welcome() {
  const router = useRouter();
  return (
    <Screen>
      <Title>Samizdat</Title>
      <Body>
        Your card library, deck reference and duel ledger. Everything stays on this device: no
        accounts, no servers.
      </Body>
      <Body muted>
        To start, create a Samizdat ID. It is a name plus a key made on this phone, used to sign
        your duels.
      </Body>
      <Button title="Create a new ID" onPress={() => router.push('/create')} />
      <Button
        title="Restore from a backup"
        variant="secondary"
        onPress={() => router.push('/restore')}
      />
    </Screen>
  );
}
