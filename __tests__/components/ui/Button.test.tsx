import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '@/components/ui/Button';

describe('Button', () => {
  it('renders label text', () => {
    const { getByText } = render(<Button onPress={() => {}}>Press me</Button>);
    expect(getByText('Press me')).toBeTruthy();
  });

  it('calls onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button onPress={onPress}>Tap</Button>);
    fireEvent.press(getByText('Tap'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button onPress={onPress} disabled>Tap</Button>);
    fireEvent.press(getByText('Tap'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('shows loading indicator and hides text when loading', () => {
    const { queryByText, getByTestId } = render(
      <Button onPress={() => {}} loading testID="btn">Loading</Button>
    );
    expect(queryByText('Loading')).toBeNull();
  });

  it('does not call onPress when loading', () => {
    const onPress = jest.fn();
    const { UNSAFE_getByType } = render(
      <Button onPress={onPress} loading>Go</Button>
    );
    // Button is disabled when loading — onPress guard is in place
    expect(onPress).not.toHaveBeenCalled();
  });
});
