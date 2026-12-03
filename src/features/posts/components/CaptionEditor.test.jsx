// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CaptionEditor } from './CaptionEditor.jsx';
import { MAX_CAPTION_LENGTH, MIN_AI_CAPTION_LENGTH } from '../captionUtils.js';

afterEach(cleanup);

describe('CaptionEditor', () => {
  it('counts Unicode code points so emoji match the backend character count', () => {
    const caption = `${'a'.repeat(999)}\u{1F680}`;
    const onChange = vi.fn();
    const { rerender } = render(<CaptionEditor value={caption} onChange={onChange} minimumLength={MIN_AI_CAPTION_LENGTH} />);

    expect(screen.getByRole('textbox')).toHaveValue(caption);
    expect(screen.getByText('1000 / 2000 characters (required range: 1001-2000)')).toBeInTheDocument();
    expect(screen.getByText(/AI-generated captions must contain at least 1001 characters/)).toBeInTheDocument();
    expect(screen.getByRole('textbox')).not.toHaveAttribute('maxLength');

    const validCaption = `${'a'.repeat(1000)}\u{1F680}`;
    rerender(<CaptionEditor value={validCaption} onChange={onChange} minimumLength={MIN_AI_CAPTION_LENGTH} />);
    expect(screen.getByText('1001 / 2000 characters (required range: 1001-2000)')).toBeInTheDocument();
    expect(screen.queryByText(/AI-generated captions must contain at least 1001 characters/)).not.toBeInTheDocument();
  });

  it('blocks input beyond 2,000 code points while allowing an over-limit caption to be shortened', () => {
    const generatedCaption = `${'a'.repeat(MAX_CAPTION_LENGTH)}\u{1F680}`;
    const onChange = vi.fn();
    const { rerender } = render(<CaptionEditor value={generatedCaption} onChange={onChange} />);
    const editor = screen.getByRole('textbox');

    expect(editor).toHaveValue(generatedCaption);
    expect(screen.getByText('2001 / 2000 characters')).toBeInTheDocument();

    fireEvent.change(editor, { target: { value: `${generatedCaption}\u{1F680}` } });
    expect(onChange).not.toHaveBeenCalled();

    const shortenedCaption = 'b'.repeat(MAX_CAPTION_LENGTH);
    fireEvent.change(editor, { target: { value: shortenedCaption } });
    expect(onChange).toHaveBeenCalledWith(shortenedCaption);
    rerender(<CaptionEditor value={shortenedCaption} onChange={onChange} />);
    expect(screen.getByText('2000 / 2000 characters')).toBeInTheDocument();
  });
});
