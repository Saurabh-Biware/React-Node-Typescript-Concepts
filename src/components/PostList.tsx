import React from 'react';
import { useSuspensePosts } from '../hooks/useSuspenseData';
import { useAppContext } from '../context/AppContext';

export const PostList: React.FC = () => {
  const { state } = useAppContext();
  const posts = useSuspensePosts(state.selectedUserId || undefined);

  if (!state.selectedUserId) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
        Select a user to view their posts
      </div>
    );
  }

  return (
    <div style={{ padding: '20px' }}>
      <h2>Posts</h2>
      {posts.map(post => (
        <div
          key={post.id}
          style={{
            padding: '15px',
            margin: '10px 0',
            backgroundColor: '#f9f9f9',
            borderRadius: '8px',
            border: '1px solid #e0e0e0'
          }}
        >
          <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>{post.title}</h3>
          <p style={{ margin: 0, lineHeight: '1.5', color: '#666' }}>{post.body}</p>
        </div>
      ))}
    </div>
  );
};