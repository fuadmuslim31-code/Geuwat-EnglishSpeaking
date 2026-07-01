import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LoginForm } from '../LoginForm'
import { signInWithGoogle } from '@/lib/auth'

const pushMock = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}))

jest.mock('@/lib/auth', () => ({
  signInWithGoogle: jest.fn(),
}))

jest.mock('@/lib/supabase', () => ({
  supabaseLoose: {
    rpc: jest.fn(),
  },
}))

jest.mock('@/lib/device', () => ({
  getDeviceId: () => null,
}))

jest.mock('@/lib/haptic/useHaptic', () => ({
  useHaptic: () => ({
    triggerHaptic: jest.fn(),
  }),
}))

jest.mock('../ui/FormBackground', () => ({
  FormBackground: () => null,
}))

jest.mock('../ui/LoginHeader', () => ({
  LoginHeader: () => null,
}))

jest.mock('../form/LoginErrorPopup', () => ({
  LoginErrorPopup: () => null,
}))

jest.mock('../form/GearInputRow', () => ({
  GearInputRow: ({
    name,
    placeholder,
    value,
    onToggle,
    onChange,
  }: {
    name: string
    placeholder: string
    value: string
    onToggle: () => void
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  }) => (
    <div>
      <button type="button" onClick={onToggle}>
        Activate {name}
      </button>
      <input name={name} placeholder={placeholder} value={value} onChange={onChange} />
    </div>
  ),
}))

jest.mock('../form/LoginButton', () => ({
  LoginButton: ({ isLoading, isEnabled }: { isLoading: boolean; isEnabled: boolean }) => (
    <button type="submit" disabled={!isEnabled || isLoading}>
      Sign In
    </button>
  ),
}))

const mockedSignInWithGoogle = signInWithGoogle as jest.Mock

describe('LoginForm', () => {
  beforeEach(() => {
    pushMock.mockClear()
    mockedSignInWithGoogle.mockReset()
    window.localStorage.clear()
  })

  it('redirects to the Google OAuth URL when the login button is clicked', async () => {
    const assignMock = jest.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { assign: assignMock },
    })

    mockedSignInWithGoogle.mockResolvedValue({ url: 'https://example.com/oauth', error: null })

    render(<LoginForm />)

    fireEvent.click(screen.getByRole('button', { name: /masuk dengan google/i }))

    await waitFor(() => {
      expect(assignMock).toHaveBeenCalledWith('https://example.com/oauth')
    })
  })
})
