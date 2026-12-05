import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Home from './pages/Home'
import Formation from './pages/Formation'
import Projects from './pages/Project'
import ProjectDetail from './pages/ProjectDetail'
import Blog from './pages/Blog'
import Post from './pages/Post'
import Work from './pages/Work'
import Contact from './pages/Contact'
import Admin from './pages/Admin'
import Legal from './pages/Legal'

function App() {
    return (
        <>
            <Navbar/>
            <Routes>
                <Route path="/" element={<Home/>}/>
                <Route path="/formations" element={<Formation/>}/>
                <Route path="/projects" element={<Projects/>}/>
                <Route path="/projects/:slug" element={<ProjectDetail/>}/>
                <Route path="/blog" element={<Blog/>}/>
                <Route path="/blog/:slug" element={<Post/>}/>
                <Route path="/work" element={<Work/>}/>
                <Route path="/contact" element={<Contact/>}/>
                <Route path="/admin" element={<Admin/>}/>
                <Route path="/legal" element={<Legal/>}/>
            </Routes>
            <Footer/>
        </>
    )
}

export default App
