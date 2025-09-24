import { useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { User, Post } from '../types';

const cache = new Map<string, any>();

const fetchWithCache = async <T>(url: string): Promise<T> => {
  if (cache.has(url)) {
    return cache.get(url);
  }
  
  const response = await fetch(url);
  const data = await response.json();
  cache.set(url, data);
  return data;
};

export const useAsyncData = () => {
  const { state, dispatch } = useAppContext();

  const loadUsers = async () => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const users = await fetchWithCache<User[]>('https://jsonplaceholder.typicode.com/users');
      dispatch({ type: 'SET_USERS', payload: users });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const loadPosts = async (userId?: number) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    try {
      const url = userId 
        ? `https://jsonplaceholder.typicode.com/posts?userId=${userId}`
        : 'https://jsonplaceholder.typicode.com/posts';
      const posts = await fetchWithCache<Post[]>(url);
      dispatch({ type: 'SET_POSTS', payload: posts });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const selectUser = (userId: number | null) => {
    dispatch({ type: 'SELECT_USER', payload: userId });
    if (userId) {
      loadPosts(userId);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  return { loadUsers, loadPosts, selectUser, ...state };
};