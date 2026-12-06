// src/components/Layout.tsx
// 3-column shell: Sidebar (fixed left) | main content (scrollable) | ChatPanel (fixed right).
// React Router's <Outlet /> renders the matched child route into the center column.
// Sidebar and ChatPanel persist across all page navigations.

import { Outlet } from 'react-router-dom'
import ChatPanel from './ChatPanel'
import Sidebar from './Sidebar'

function Layout() {
    return (
        <div className="flex h-screen bg-[#0f172a] text-white overflow-hidden">

            {/* LEFT — fixed 240px sidebar */}
            <Sidebar />

            {/* CENTER — flex-1, scrolls independently */}
            <main className="flex-1 overflow-y-auto">
                {/* Inner padding wrapper keeps content away from edges */}
                <div className="px-7 py-7 min-h-full">
                    <Outlet />
                </div>
            </main>

            {/* RIGHT — fixed 320px chat panel */}
            <ChatPanel />

        </div>
    )
}

export default Layout
