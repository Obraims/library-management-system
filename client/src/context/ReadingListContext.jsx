import { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';

const ReadingListContext = createContext(null);

const GUEST_KEY = 'readingList_guest';
const LEGACY_KEY = 'readingList';

function readStoredList(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mergeLists(primary, incoming) {
  const seen = new Set(primary.map((item) => item.id));
  const merged = [...primary];
  for (const item of incoming) {
    if (item && item.id && !seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const book = action.payload;
      if (!book || !book.id) return state;
      if (state.some((item) => item.id === book.id)) return state;
      return [...state, book];
    }
    case 'REMOVE_BOOK': {
      const targetId = typeof action.payload === 'object' ? action.payload?.id : action.payload;
      return state.filter((item) => item.id !== targetId);
    }
    case 'CLEAR_LIST':
      return [];
    case 'SET_LIST':
      return Array.isArray(action.payload) ? action.payload : [];
    default:
      return state;
  }
}

function initGuestList() {
  const guest = readStoredList(GUEST_KEY);
  if (guest.length > 0) return guest;
  return readStoredList(LEGACY_KEY);
}

export function ReadingListProvider({ children }) {
  const { user } = useAuth() || {};
  const [items, dispatch] = useReducer(readingListReducer, [], initGuestList);
  const prevUserIdRef = useRef(null);

  // Merge guest localStorage reading list into user's saved list on login
  useEffect(() => {
    const userId = user?.id || null;

    if (userId && prevUserIdRef.current !== userId) {
      const userKey = `readingList_user_${userId}`;
      const accountItems = readStoredList(userKey);
      const guestItems = readStoredList(GUEST_KEY);
      const merged = mergeLists(accountItems, guestItems);

      localStorage.setItem(userKey, JSON.stringify(merged));
      localStorage.removeItem(GUEST_KEY);
      localStorage.setItem(LEGACY_KEY, JSON.stringify(merged));
      dispatch({ type: 'SET_LIST', payload: merged });
    } else if (!userId && prevUserIdRef.current !== null) {
      const guestItems = readStoredList(GUEST_KEY);
      localStorage.setItem(LEGACY_KEY, JSON.stringify(guestItems));
      dispatch({ type: 'SET_LIST', payload: guestItems });
    }

    prevUserIdRef.current = userId;
  }, [user?.id]);

  // Persist current reading list to localStorage
  useEffect(() => {
    const storageKey = user?.id ? `readingList_user_${user.id}` : GUEST_KEY;
    localStorage.setItem(storageKey, JSON.stringify(items));
    localStorage.setItem(LEGACY_KEY, JSON.stringify(items));
  }, [items, user?.id]);

  const addBook = (book) => dispatch({ type: 'ADD_BOOK', payload: book });
  const removeBook = (bookId) => dispatch({ type: 'REMOVE_BOOK', payload: bookId });
  const clearList = () => dispatch({ type: 'CLEAR_LIST' });
  const isInList = (bookId) => items.some((item) => item.id === bookId);

  return (
    <ReadingListContext.Provider
      value={{
        items,
        count: items.length,
        addBook,
        removeBook,
        clearList,
        isInList,
      }}
    >
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  return useContext(ReadingListContext);
}
