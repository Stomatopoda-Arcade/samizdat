import { fireEvent, render, screen } from '@testing-library/react-native';

import { AbilityModal } from '../AbilityModal';

const ability = { name: 'Proof', text: 'Makes **bold**\nand <b>bold</b>.' };

describe('AbilityModal', () => {
  it('shows the label, name and literal text', async () => {
    await render(<AbilityModal label="Tier 2" ability={ability} onClose={jest.fn()} />);
    expect(screen.getByText('Tier 2')).toBeOnTheScreen();
    expect(screen.getByText('Proof')).toBeOnTheScreen();
    expect(screen.getByText(ability.text, { normalizer: (s) => s })).toBeOnTheScreen();
  });

  it('closes from the Close button, the backdrop and the Android back action', async () => {
    const onClose = jest.fn();
    await render(<AbilityModal label="Tier 2" ability={ability} onClose={onClose} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId('ability-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(2);
    await fireEvent(screen.getByTestId('ability-backdrop').parent!, 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
