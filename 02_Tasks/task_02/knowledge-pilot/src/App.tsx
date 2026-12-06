// src/App.tsx
// Root component — only responsibility is wrapping with BrowserRouter.
// All routes are defined in AppRouter.tsx.

import { BrowserRouter } from 'react-router-dom'
import AppRouter from './AppRouter'

function App() {
    return (
        <BrowserRouter>
            <AppRouter />
        </BrowserRouter>
    )
}

export default App
