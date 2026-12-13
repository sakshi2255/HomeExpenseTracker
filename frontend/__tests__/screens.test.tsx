import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LanguageProvider } from '../src/context/LanguageContext';
import { ProfileSelectionScreen } from '../src/screens/authentication/ProfileSelectionScreen';
import { ExpenseForm } from '../src/components/forms/ExpenseForm';
import { authApi } from '../src/services/api.service';
import { useAuth } from '../src/context/AuthContext';

jest.setTimeout(15000);

jest.mock('../src/services/api.service', () => ({
  authApi: {
    getProfiles: jest.fn(),
  },
}));

jest.mock('../src/context/AuthContext', () => ({
  useAuth: jest.fn(),
}));

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>{ui}</LanguageProvider>
    </QueryClientProvider>,
  );
}

describe('Frontend Screen & Form Tests', () => {
  it('shows Family Name and 4-digit Family PIN gate before unlocking member tiles', () => {
    (useAuth as jest.Mock).mockReturnValue({
      unlockedFamily: null,
      unlockFamily: jest.fn(),
      lockFamily: jest.fn(),
      loginWithFamilyPin: jest.fn(),
      loginWithPassword: jest.fn(),
    });

    const { getByText, getByPlaceholderText } = renderWithProviders(
      <ProfileSelectionScreen navigation={{ navigate: jest.fn() } as never} route={{} as never} />,
    );

    expect(getByText('Enter Family Credentials')).toBeTruthy();
    expect(getByPlaceholderText('e.g. Shah Family')).toBeTruthy();
    expect(getByText('Unlock Family')).toBeTruthy();
  });

  it('renders family member name tiles after family is unlocked and opens Family PIN sign-in prompt', async () => {
    (useAuth as jest.Mock).mockReturnValue({
      unlockedFamily: { id: 1, name: 'Shah Family', currency: 'INR' },
      unlockFamily: jest.fn(),
      lockFamily: jest.fn(),
      loginWithFamilyPin: jest.fn(),
      loginWithPassword: jest.fn(),
    });

    (authApi.getProfiles as jest.Mock).mockResolvedValue([
      {
        id: 1,
        householdId: 1,
        householdName: 'Shah Family',
        fullName: 'Mom Patel',
        displayName: 'Mom',
        profileImageUrl: null,
        avatarColor: '#0D9488',
        status: 'ACTIVE',
        preferredLanguage: 'gu',
        roleCode: 'FAMILY_MEMBER',
        roleName: 'Family Member',
        hasPin: false,
        pinLength: 4,
        pinResetRequired: false,
        lastLoginAt: null,
      },
    ]);

    const navigateMock = jest.fn();
    const { getByText } = renderWithProviders(
      <ProfileSelectionScreen
        navigation={{ navigate: navigateMock } as never}
        route={{} as never}
      />,
    );

    await waitFor(() => {
      expect(getByText('Mom')).toBeTruthy();
    });

    fireEvent.press(getByText('Mom'));
    await waitFor(() => {
      expect(getByText('Sign in as Mom')).toBeTruthy();
      expect(getByText('Sign In with Family PIN')).toBeTruthy();
    });
  });

  it('validates ExpenseForm required amount and description before submit', async () => {
    const onSubmitMock = jest.fn();
    const { getByText } = renderWithProviders(
      <ExpenseForm
        categories={[
          {
            id: 1,
            name: 'Groceries',
            nameGu: 'કરિયાણું',
            scope: 'HOME',
            icon: 'cart',
            color: '#0D9488',
            sortOrder: 1,
            isSystem: true,
            isActive: true,
            isArchived: false,
          },
        ]}
        paymentSources={[]}
        submitLabel="Save Home Expense"
        onSubmit={onSubmitMock}
      />,
    );

    fireEvent.press(getByText('Save Home Expense'));

    await waitFor(() => {
      expect(getByText('Amount is required')).toBeTruthy();
    });
    expect(onSubmitMock).not.toHaveBeenCalled();
  });
});
