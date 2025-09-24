import React from 'react';
import { useAppContext } from '../context/AppContext';
import { useSuspenseUsers } from '../hooks/useSuspenseData';

export const UserList: React.FC = () => {
  const users = useSuspenseUsers();
  const { state, dispatch } = useAppContext();

  const handleUserSelect = (userId: number) => {
    dispatch({ type: 'SELECT_USER', payload: userId });
  };

  return (
    <div style={{ padding: '20px', borderRight: '1px solid #ccc' }}>
      <h2>Users</h2>
      {users.map(user => (
        <div
          key={user.id}
          onClick={() => handleUserSelect(user.id)}
          style={{
            padding: '10px',
            margin: '5px 0',
            backgroundColor: state.selectedUserId === user.id ? '#e3f2fd' : '#f5f5f5',
            cursor: 'pointer',
            borderRadius: '4px'
          }}
        >
          <strong>{user.name}</strong>
          <div style={{ fontSize: '0.9em', color: '#666' }}>{user.email}</div>
        </div>
      ))}
    </div>
  );
};