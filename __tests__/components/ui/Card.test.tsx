import React from 'react';
import { Text } from 'react-native';
import { render, fireEvent } from '@testing-library/react-native';
import { Card } from '@/components/ui/Card';

describe('Card', () => {
  it('renders children', () => {
    const { getByText } = render(
      <Card><Text>Hello</Text></Card>
    );
    expect(getByText('Hello')).toBeTruthy();
  });

  it('is pressable when onPress is provided', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <Card onPress={onPress}><Text>Tap me</Text></Card>
    );
    fireEvent.press(getByText('Tap me'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders as a View (not pressable) when no onPress', () => {
    const { UNSAFE_queryByType } = render(
      <Card><Text>Static</Text></Card>
    );
    const { TouchableOpacity } = require('react-native');
    // Should not have a TouchableOpacity wrapper
    expect(UNSAFE_queryByType(TouchableOpacity)).toBeNull();
  });
});
