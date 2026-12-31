import { render, screen } from '@testing-library/react';
import { App } from './App';

test('앱 이름이 보인다', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: 'POE2 정보 검색' })).toBeInTheDocument();
});
