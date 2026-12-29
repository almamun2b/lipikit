import type { SuggestionMenuProps, SuggestionMenuRenderer } from '@kolom-editor/core';

export interface SuggestionState {
  props: SuggestionMenuProps;
  /** The element the menu is drawn into, placed by the cursor. */
  element: HTMLElement;
  active: number;
}

/**
 * The lists that open while typing live outside React (core opens it while typing); this hands its state to the
 * component that draws it.
 */
export function createSuggestionStore() {
  let state: SuggestionState | null = null;
  const listeners = new Set<() => void>();
  const set = (next: SuggestionState | null) => {
    state = next;
    for (const listener of listeners) listener();
  };

  const renderer = (): SuggestionMenuRenderer => {
    let release: (() => void) | undefined;
    const close = () => {
      release?.();
      release = undefined;
      state?.element.remove();
      set(null);
    };
    return {
      onStart: (props) => {
        const element = document.createElement('div');
        element.dataset.kolomSuggest = '';
        // Inside the editor, which can lie over the whole page (full screen).
        const root = props.editor.view.dom.closest('[data-kolom]');
        (root ?? document.body).append(element);
        release = props.mount(element);
        set({ props, element, active: 0 });
      },
      onUpdate: (props) => {
        if (state) set({ ...state, props, active: 0 });
      },
      onKeyDown: (event) => {
        if (!state) return false;
        if (!state.props.items.length && !state.props.emptyText) return false;
        if (event.key === 'Escape') {
          close();
          return true;
        }
        const { items, command } = state.props;
        // With nothing to choose, the keys are the text's.
        if (!items.length) return false;
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step) {
          set({ ...state, active: (state.active + step + items.length) % items.length });
          return true;
        }
        if (event.key !== 'Enter') return false;
        const item = items[state.active];
        if (item) command(item);
        return true;
      },
      onExit: close,
    };
  };

  return {
    renderer,
    get: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type SuggestionStore = ReturnType<typeof createSuggestionStore>;
