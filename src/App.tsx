import React, { Suspense } from 'react';
import { AppProvider } from './context/AppContext';
import { UserList } from './components/UserList';
import { PostList } from './components/PostList';
import { LoadingFallback } from './components/LoadingFallback';

const App: React.FC = () => {
  return (
    <AppProvider>
      <div style={{
        display: 'flex',
        height: '100vh',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div style={{ flex: '1', minWidth: '300px' }}>
          <Suspense fallback={<LoadingFallback message="Loading users..." />}>
            <UserList />
          </Suspense>
        </div>
        
        <div style={{ flex: '2' }}>
          <Suspense fallback={<LoadingFallback message="Loading posts..." />}>
            <PostList />
          </Suspense>
        </div>
      </div>
    </AppProvider>
  );
};

export default App;