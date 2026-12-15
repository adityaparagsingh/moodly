import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import React from 'react';

function Smoke() {
  return <div>Moodly smoke test</div>;
}

describe('smoke', () => {
  it('renders', () => {
    render(<BrowserRouter><Smoke /></BrowserRouter>);
    expect(screen.getByText('Moodly smoke test')).toBeInTheDocument();
  });
});
