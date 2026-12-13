import { Tabs } from 'expo-router/js-tabs';
import { Text, type ColorValue } from 'react-native';

// Card-suit glyphs as tab icons: no icon font to bundle.
const icon = (glyph: string) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 20 }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: true }}>
      <Tabs.Screen
        name="(library)"
        options={{ title: 'Library', headerShown: false, tabBarIcon: icon('♠') }}
      />
      <Tabs.Screen
        name="decks"
        options={{ title: 'Decks', headerShown: false, tabBarIcon: icon('♣') }}
      />
      <Tabs.Screen
        name="duel"
        options={{ title: 'Duel', headerShown: false, tabBarIcon: icon('⚔') }}
      />
      <Tabs.Screen
        name="ledger"
        options={{ title: 'Ledger', headerShown: false, tabBarIcon: icon('♦') }}
      />
      <Tabs.Screen
        name="rules"
        options={{ title: 'Rules', headerShown: false, tabBarIcon: icon('§') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', headerShown: false, tabBarIcon: icon('♥') }}
      />
    </Tabs>
  );
}
