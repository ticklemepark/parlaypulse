import React from 'react';
import { render } from '@testing-library/react-native';

// Mock expo-image before importing Avatar
jest.mock('expo-image', () => ({
  Image: ({ source, style, ...rest }: any) => {
    const { Image } = require('react-native');
    return <Image source={source} style={style} {...rest} />;
  },
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name }: any) => {
    const { Text } = require('react-native');
    return <Text>{name}</Text>;
  },
}));

import { Avatar } from '@/components/ui/Avatar';

describe('Avatar', () => {
  it('renders initials from displayName when no uri', () => {
    const { getByText } = render(<Avatar displayName="John Doe" />);
    expect(getByText('JD')).toBeTruthy();
  });

  it('renders single initial for single-word name', () => {
    const { getByText } = render(<Avatar displayName="Maverick" />);
    expect(getByText('M')).toBeTruthy();
  });

  it('renders ? when no displayName and no uri', () => {
    const { getByText } = render(<Avatar />);
    expect(getByText('?')).toBeTruthy();
  });

  it('shows verified badge icon when showVerified=true', () => {
    const { getByText } = render(<Avatar displayName="Jane" showVerified />);
    // Ionicons mock renders name as text
    expect(getByText('checkmark')).toBeTruthy();
  });

  it('does not show verified badge by default', () => {
    const { queryByText } = render(<Avatar displayName="Jane" />);
    expect(queryByText('checkmark')).toBeNull();
  });
});
