import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name, ...props }: any) => {
    const { Text } = require('react-native');
    return <Text testID={`icon-${name}`} {...props}>{name}</Text>;
  },
}));

import { Input } from '@/components/ui/Input';

describe('Input', () => {
  it('renders label text', () => {
    const { getByText } = render(<Input label="Email" onChangeText={() => {}} />);
    expect(getByText('Email')).toBeTruthy();
  });

  it('renders error message', () => {
    const { getByText } = render(
      <Input label="Email" error="Required" onChangeText={() => {}} />
    );
    expect(getByText('Required')).toBeTruthy();
  });

  it('renders hint when no error', () => {
    const { getByText } = render(
      <Input hint="3-20 characters" onChangeText={() => {}} />
    );
    expect(getByText('3-20 characters')).toBeTruthy();
  });

  it('error takes precedence over hint', () => {
    const { getByText, queryByText } = render(
      <Input error="Bad input" hint="Some hint" onChangeText={() => {}} />
    );
    expect(getByText('Bad input')).toBeTruthy();
    expect(queryByText('Some hint')).toBeNull();
  });

  it('calls onChangeText when typing', () => {
    const onChange = jest.fn();
    const { getByDisplayValue, UNSAFE_getByType } = render(
      <Input value="" onChangeText={onChange} />
    );
    const { TextInput } = require('react-native');
    fireEvent.changeText(UNSAFE_getByType(TextInput), 'hello');
    expect(onChange).toHaveBeenCalledWith('hello');
  });

  it('renders left icon', () => {
    const { getByTestId } = render(
      <Input leftIcon="search-outline" onChangeText={() => {}} />
    );
    expect(getByTestId('icon-search-outline')).toBeTruthy();
  });

  it('toggles password visibility when secureTextEntry', () => {
    const { getByTestId } = render(
      <Input secureTextEntry value="" onChangeText={() => {}} />
    );
    // Initially shows eye-outline (password hidden)
    expect(getByTestId('icon-eye-outline')).toBeTruthy();
    fireEvent.press(getByTestId('icon-eye-outline'));
    // After press shows eye-off-outline (password visible)
    expect(getByTestId('icon-eye-off-outline')).toBeTruthy();
  });
});
