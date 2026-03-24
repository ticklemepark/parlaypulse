import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('expo-image', () => ({
  Image: ({ source }: any) => {
    const { Image } = require('react-native');
    return <Image source={source} />;
  },
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name }: any) => {
    const { Text } = require('react-native');
    return <Text>{name}</Text>;
  },
}));

import { SearchResultRow } from '@/components/search/SearchResultRow';
import type { SearchUser } from '@/components/search/SearchResultRow';

const USER: SearchUser = {
  id: 'u1',
  username: 'sharpbettor',
  display_name: 'Sharp Bettor',
  avatar_url: null,
  is_verified: false,
};

describe('SearchResultRow', () => {
  it('renders display name and username', () => {
    const { getByText } = render(
      <SearchResultRow user={USER} isFollowing={false} isSelf={false} onFollowToggle={() => {}} />
    );
    expect(getByText('Sharp Bettor')).toBeTruthy();
    expect(getByText('@sharpbettor')).toBeTruthy();
  });

  it('shows "Follow" button when not following', () => {
    const { getByText } = render(
      <SearchResultRow user={USER} isFollowing={false} isSelf={false} onFollowToggle={() => {}} />
    );
    expect(getByText('Follow')).toBeTruthy();
  });

  it('shows "Following" button when already following', () => {
    const { getByText } = render(
      <SearchResultRow user={USER} isFollowing={true} isSelf={false} onFollowToggle={() => {}} />
    );
    expect(getByText('Following')).toBeTruthy();
  });

  it('hides follow button when isSelf=true', () => {
    const { queryByText } = render(
      <SearchResultRow user={USER} isFollowing={false} isSelf={true} onFollowToggle={() => {}} />
    );
    expect(queryByText('Follow')).toBeNull();
    expect(queryByText('Following')).toBeNull();
  });

  it('calls onFollowToggle with correct args when Follow is pressed', () => {
    const onFollowToggle = jest.fn();
    const { getByText } = render(
      <SearchResultRow user={USER} isFollowing={false} isSelf={false} onFollowToggle={onFollowToggle} />
    );
    fireEvent.press(getByText('Follow'));
    expect(onFollowToggle).toHaveBeenCalledWith('u1', false);
  });

  it('calls onFollowToggle with isFollowing=true when unfollowing', () => {
    const onFollowToggle = jest.fn();
    const { getByText } = render(
      <SearchResultRow user={USER} isFollowing={true} isSelf={false} onFollowToggle={onFollowToggle} />
    );
    fireEvent.press(getByText('Following'));
    expect(onFollowToggle).toHaveBeenCalledWith('u1', true);
  });

  it('shows loading spinner and hides button text when isToggling=true', () => {
    const { queryByText } = render(
      <SearchResultRow user={USER} isFollowing={false} isSelf={false} onFollowToggle={() => {}} isToggling={true} />
    );
    expect(queryByText('Follow')).toBeNull();
    expect(queryByText('Following')).toBeNull();
  });

  it('navigates to user profile on row press', () => {
    const { router } = require('expo-router');
    router.push.mockClear();
    const { getByText } = render(
      <SearchResultRow user={USER} isFollowing={false} isSelf={false} onFollowToggle={() => {}} />
    );
    fireEvent.press(getByText('Sharp Bettor'));
    expect(router.push).toHaveBeenCalledWith('/user/u1');
  });

  it('renders verified badge when is_verified=true', () => {
    const { getByText } = render(
      <SearchResultRow
        user={{ ...USER, is_verified: true }}
        isFollowing={false}
        isSelf={false}
        onFollowToggle={() => {}}
      />
    );
    // Avatar showVerified renders Ionicons 'checkmark' via mock
    expect(getByText('checkmark')).toBeTruthy();
  });
});
