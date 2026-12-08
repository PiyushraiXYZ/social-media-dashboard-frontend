import { configureStore } from '@reduxjs/toolkit';
import { rootReducer } from '../store/rootReducer.js';
import { apiClient } from '../lib/apiClient.js';
import { setupListeners } from '@reduxjs/toolkit/query';

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefault) => getDefault().concat(apiClient.middleware),
  devTools: import.meta.env.DEV,
});

setupListeners(store.dispatch);
