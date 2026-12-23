import {Routes,Route,Navigate} from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import Layout from './components/Layout';
import {Login,Register} from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Notices from './pages/Notices';
import Complaints from './pages/Complaints';
import {Leaves,Documents} from './pages/Requests';
import Users from './pages/Users';
import Profile from './pages/Profile';
export default function App(){return <Routes><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route element={<ProtectedRoute/>}><Route element={<Layout/>}><Route path="/dashboard" element={<Dashboard/>}/><Route path="/notices" element={<Notices/>}/><Route path="/complaints" element={<Complaints/>}/><Route path="/leaves" element={<Leaves/>}/><Route path="/documents" element={<Documents/>}/><Route element={<ProtectedRoute roles={['admin']}/> }><Route path="/users" element={<Users/>}/></Route><Route path="/profile" element={<Profile/>}/></Route></Route><Route path="*" element={<Navigate to="/dashboard" replace/>}/></Routes>}
