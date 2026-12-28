import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

jest.mock('./auth/AuthContext', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => ({
    status: 'unauthenticated',
    user: null,
    signIn: jest.fn(),
    signOut: jest.fn(),
    retrySession: jest.fn(),
  }),
}));

test('redirects unauthenticated users away from the dashboard', () => {
  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <App />
    </MemoryRouter>,
  );

  expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument();
});
