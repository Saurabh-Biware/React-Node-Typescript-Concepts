import { User, Post } from '../types';

const cache = new Map<string, any>();
const promises = new Map<string, Promise<any>>();

const createResource = <T>(url: string) => {
  if (cache.has(url)) {
    return cache.get(url);
  }
  
  if (promises.has(url)) {
    throw promises.get(url);
  }
  
  const promise = fetch(url)
    .then(res => res.json())
    .then(data => {
      cache.set(url, data);
      promises.delete(url);
      return data;
    });
  
  promises.set(url, promise);
  throw promise;
};

export const useSuspenseUsers = (): User[] => {
  return createResource<User[]>('https://jsonplaceholder.typicode.com/users');
};

export const useSuspensePosts = (userId?: number): Post[] => {
  const url = userId 
    ? `https://jsonplaceholder.typicode.com/posts?userId=${userId}`
    : 'https://jsonplaceholder.typicode.com/posts';
  return createResource<Post[]>(url);
};