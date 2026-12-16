import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useTheme } from './providers/ThemeProvider'
import { AppRouter } from './router'

function App() {
  // Read theme here so global UI (toasts) matches the active color scheme.
  const { theme } = useTheme()

  return (
    <>
      <Toaster position="top-right" richColors theme={theme} />
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </>
  )
}

export default App
