import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TextEncoder } from 'util';
import ForgetPassword from './ForgetPassword';
global.TextEncoder = TextEncoder;
beforeEach(() => { global.fetch = jest.fn(); });
afterEach(() => { jest.restoreAllMocks(); });

test('explains recovery is unavailable and masks all three password inputs', () => {
  render(<MemoryRouter><ForgetPassword /></MemoryRouter>);
  expect(screen.getByText(/Account recovery is currently unavailable/)).toBeInTheDocument();
  for (const name of ['Current password', 'New password', 'Confirm new password']) {
    expect(screen.getByLabelText(name, {exact: true})).toHaveAttribute('type','password');
  }
  expect(global.fetch).not.toHaveBeenCalled();
});

test('sends current password to the new endpoint and displays generic denial', async () => {
  global.fetch.mockResolvedValue({ok:false,json:async()=>({message:'Invalid credentials'})});
  render(<MemoryRouter><ForgetPassword /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Email'),{target:{value:'fictional@example.invalid'}});
  fireEvent.change(screen.getByLabelText('Current password'),{target:{value:'FictionalCurrent!'}});
  fireEvent.change(screen.getByLabelText('New password',{exact:true}),{target:{value:'FictionalUpdated!'}});
  fireEvent.change(screen.getByLabelText('Confirm new password'),{target:{value:'FictionalUpdated!'}});
  fireEvent.click(screen.getByRole('button',{name:'Change password'}));
  await waitFor(()=>expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials'));
  expect(global.fetch).toHaveBeenCalledTimes(1);
  const [url,options] = global.fetch.mock.calls[0];
  expect(url).toMatch(/\/api\/user\/change-password$/);
  expect(JSON.parse(options.body)).toEqual({email:'fictional@example.invalid',currentPassword:'FictionalCurrent!',newPassword:'FictionalUpdated!'});
});
