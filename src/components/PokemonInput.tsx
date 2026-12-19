'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { PxBox, PxButton } from '@/components/px';
import { findPokemonByInput, searchPokemon } from '@/lib/pokemon-db';
import type { Pokemon } from '@/types/pokemon';

interface PokemonInputProps {
  onSubmitPokemon: (pokemon: Pokemon) => void;
  disabled?: boolean;
  hardcore?: boolean;
  errorMessage?: string | null;
  placeholder?: string;
  autoFocus?: boolean;
  dropdownDirection?: 'up' | 'down';
}

export function PokemonInput({
  onSubmitPokemon,
  disabled = false,
  hardcore = false,
  errorMessage = null,
  placeholder = 'Type a Pokémon...',
  autoFocus = true,
  dropdownDirection = 'up',
}: PokemonInputProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [localError, setLocalError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRef.current?.focus();
    }
  }, [autoFocus, disabled]);

  const suggestions = useMemo(() => {
    if (hardcore || query.trim().length < 3) return [];
    return searchPokemon(query, 5);
  }, [query, hardcore]);

  const showDropdown = open && !hardcore && suggestions.length > 0;
  const displayError = errorMessage || localError;

  function handleSelect(p: Pokemon) {
    setLocalError(null);
    setQuery('');
    setOpen(false);
    onSubmitPokemon(p);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (disabled) return;

    const exact = findPokemonByInput(query);
    if (exact) {
      handleSelect(exact);
      return;
    }

    if (!hardcore && showDropdown && suggestions[activeIndex]) {
      handleSelect(suggestions[activeIndex]);
      return;
    }

    setLocalError('Not a recognized Pokémon.');
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev === 0 ? suggestions.length - 1 : prev - 1
      );
    } else if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'Tab' && suggestions[activeIndex]) {
      e.preventDefault();
      setQuery(suggestions[activeIndex].name);
      setOpen(false);
    }
  }

  return (
    <div className="relative w-full">
      <form onSubmit={handleSubmit} className="flex items-stretch gap-3">
        <div className="flex-1">
          <input
            ref={inputRef}
            type="text"
            value={query}
            disabled={disabled}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              setOpen(true);
              setLocalError(null);
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (!hardcore && suggestions.length > 0) setOpen(true);
            }}
            placeholder={placeholder}
            aria-label="Pokémon name"
            aria-autocomplete={hardcore ? 'none' : 'list'}
            aria-controls={showDropdown ? listId : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="px-input"
          />
        </div>
        <PxButton go type="submit" disabled={disabled || !query.trim()}>
          Go
        </PxButton>
      </form>

      {displayError && (
        <p role="alert" className="mt-2 text-sm text-[#ee7a7f]">
          {displayError}
        </p>
      )}

      {showDropdown && (
        <div
          className={`absolute z-30 w-full ${
            dropdownDirection === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <PxBox well className="!p-1">
            <ul id={listId} role="listbox">
              {suggestions.map((p, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={p.id} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      aria-selected={isSelected}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelect(p);
                      }}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className="px-option justify-between"
                    >
                      <span>{p.name}</span>
                      <span className="px-label px-dim ml-auto">
                        GEN {p.gen}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </PxBox>
        </div>
      )}
    </div>
  );
}
