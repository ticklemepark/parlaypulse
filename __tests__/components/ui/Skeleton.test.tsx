import React from 'react';
import { render } from '@testing-library/react-native';
import { Skeleton, BetCardSkeleton, LeaderboardRowSkeleton } from '@/components/ui/Skeleton';

describe('Skeleton', () => {
  it('renders without error', () => {
    const { toJSON } = render(<Skeleton />);
    expect(toJSON()).toBeTruthy();
  });

  it('applies custom width and height', () => {
    const { toJSON } = render(<Skeleton width={120} height={24} />);
    const tree = toJSON() as any;
    expect(tree.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ width: 120, height: 24 }),
      ])
    );
  });
});

describe('BetCardSkeleton', () => {
  it('renders without error', () => {
    const { toJSON } = render(<BetCardSkeleton />);
    expect(toJSON()).toBeTruthy();
  });
});

describe('LeaderboardRowSkeleton', () => {
  it('renders without error', () => {
    const { toJSON } = render(<LeaderboardRowSkeleton />);
    expect(toJSON()).toBeTruthy();
  });
});
