import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AuthContext } from './context/authprovider';
jest.mock("axios", () => ({ get: jest.fn(), post: jest.fn() }));

test('legacy recovery URL renders the protected change-password screen', () => {
  render(<MemoryRouter initialEntries={['/forgetPassword']}><AuthContext.Provider value={{authUser:null,logout:jest.fn()}}><App /></AuthContext.Provider></MemoryRouter>);
  expect(screen.getByRole('heading',{name:'Change your password'})).toBeInTheDocument();
  expect(screen.getByText(/Account recovery is currently unavailable/)).toBeVisible();
});
