import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import FloorPlan from './pages/FloorPlan';
import KitchenOrders from './pages/KitchenOrders';
import MenuStock from './pages/MenuStock';
import Staff from './pages/Staff';
import Reports from './pages/Reports';

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<FloorPlan />} />
                <Route path="/kitchen" element={<KitchenOrders />} />
                <Route path="/menu-stock" element={<MenuStock />} />
                <Route path="/staff" element={<Staff />} />
                <Route path="/reports" element={<Reports />} />
            </Routes>
        </Router>
    )
}

export default App