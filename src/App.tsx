import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Formation from './pages/Formation'
import Projects from './pages/Project'
import Blog from './pages/Blog'
import Work from './pages/Work'
import Contact from './pages/Contact'
import Admin from './pages/Admin'

function App() {
    return (
        <>
            <Navbar/>
            <Routes>
                <Route path="/" element={<Home/>}/>
                <Route path="/formations" element={<Formation/>}/>
                <Route path="/projects" element={<Projects/>}/>
                <Route path="/blog" element={<Blog/>}/>
                <Route path="/work" element={<Work/>}/>
                <Route path="/contact" element={<Contact/>}/>
                <Route path="/admin" element={<Admin/>}/>
            </Routes>
        </>
    )
}

export default App
